package com.upatayo.listings.internal.search

import com.upatayo.billing.RentFees
import com.upatayo.identity.LandlordDirectory
import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.db.tables.references.PLACE
import com.upatayo.listings.internal.homes.Furnishing
import com.upatayo.listings.internal.homes.ListingStatus
import com.upatayo.listings.internal.photos.PhotoResponse
import com.upatayo.listings.internal.photos.Photos
import com.upatayo.listings.internal.places.PlaceLevel
import org.jooq.Condition
import org.jooq.DSLContext
import org.jooq.Field
import org.jooq.Record
import org.jooq.Record2
import org.jooq.impl.DSL.and
import org.jooq.impl.DSL.anyValue
import org.jooq.impl.DSL.avg
import org.jooq.impl.DSL.count
import org.jooq.impl.DSL.field
import org.jooq.impl.DSL.floor
import org.jooq.impl.DSL.inline
import org.jooq.impl.DSL.max
import org.jooq.impl.DSL.min
import org.jooq.impl.DSL.noCondition
import org.jooq.impl.DSL.row
import org.jooq.impl.DSL.select
import org.jooq.impl.DSL.value
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.web.ErrorResponseException
import java.time.LocalDate
import java.util.UUID

data class MapArea(val west: Double, val south: Double, val east: Double, val north: Double) {

    init {
        val fitsOnEarth = west >= -180 && east <= 180 && south >= -90 && north <= 90
        if (!(fitsOnEarth && west <= east && south <= north)) throw MapAreaNotPossibleException()
    }
}

class MapAreaNotPossibleException : ErrorResponseException(HttpStatus.BAD_REQUEST) {

    init {
        setTitle("Map area not possible")
        setDetail("Give all four sides, with west before east and south before north.")
    }
}

class HomeNotAvailableException : ErrorResponseException(HttpStatus.NOT_FOUND) {

    init {
        setTitle("This home is no longer available")
        setDetail("It may be rented, or the landlord may have taken it down.")
    }
}

@Service
class HomeSearch(
    private val db: DSLContext,
    private val fees: RentFees,
    private val photos: Photos,
    private val landlords: LandlordDirectory,
) {

    private val isLive = LISTING.STATUS.eq(inline(ListingStatus.PUBLISHED.name))
    private val newestFirst = listOf(LISTING.PUBLISHED_AT.desc(), LISTING.ID.desc())

    private val west = min(LISTING.PUBLIC_LONGITUDE)
    private val south = min(LISTING.PUBLIC_LATITUDE)
    private val east = max(LISTING.PUBLIC_LONGITUDE)
    private val north = max(LISTING.PUBLIC_LATITUDE)
    private val areaOfHomes = listOf(west, south, east, north)

    fun find(filters: HomeFilters, budget: Long?, after: UUID?): HomePageResponse {
        val matches = matching(filters, budget)
        val found = selectHomes()
            .where(matches)
            .and(after?.let(::olderThan) ?: noCondition())
            .orderBy(newestFirst)
            .limit(HOMES_ON_PAGE + 1)
            .fetch()

        val page = found.take(HOMES_ON_PAGE)
        return HomePageResponse(
            homes = toCards(page),
            total = db.fetchCount(LISTING, matches),
            next = if (found.size > HOMES_ON_PAGE) page.last().value1().id else null,
        )
    }

    fun cardsOf(ids: List<UUID>): Map<UUID, HomeCard> {
        val found = selectHomes()
            .where(LISTING.ID.`in`(ids))
            .and(isLive)
            .fetch()
        return toCards(found).associateBy { it.id }
    }

    fun pricesOf(filters: HomeFilters): PriceStepsResponse {
        val budgets = LOWEST_BUDGET..HIGHEST_BUDGET step BUDGET_STEP
        val firstRentAbove = budgets.map { fees.highestRentWithin(it) + 1 }.toTypedArray()
        val step = field("width_bucket({0}, {1})", Int::class.java, LISTING.RENT_CENTAVOS, value(firstRentAbove))
            .`as`("step")

        val homesByStep = db.select(step, count(), min(LISTING.RENT_CENTAVOS))
            .from(LISTING)
            .where(matching(filters))
            .groupBy(step)
            .orderBy(step)
            .fetch()

        val (within, above) = homesByStep.partition { it.value1() < firstRentAbove.size }
        return PriceStepsResponse(
            steps = within.map { (step, homes) -> PriceStep(budgets.elementAt(step), homes) },
            above = above.sumOf { it.value2() },
            cheapestMonthlyTotalCentavos = homesByStep.firstOrNull()?.value3()?.let(::totalOf),
        )
    }

    fun onMap(filters: HomeFilters, budget: Long?): HomeMapResponse {
        val matches = matching(filters, budget)
        val visibleArea = filters.area()
        val area = visibleArea
            ?: areaAround(matches)
            ?: return HomeMapResponse(area = null, homes = emptyList(), groups = emptyList(), total = 0)

        val cells = if (visibleArea == null) CELLS_ACROSS_HOMES else CELLS_ACROSS_MAP
        val cell = maxOf(area.east - area.west, area.north - area.south, SMALLEST_AREA) / cells
        val row = cellOf(LISTING.PUBLIC_LATITUDE, from = area.south, cell)
        val column = cellOf(LISTING.PUBLIC_LONGITUDE, from = area.west, cell)
        val homes = count()
        val latitude = avg(LISTING.PUBLIC_LATITUDE)
        val longitude = avg(LISTING.PUBLIC_LONGITUDE)
        val id = anyValue(LISTING.ID)
        val rent = min(LISTING.RENT_CENTAVOS)

        val (single, several) = db.select(areaOfHomes + listOf(homes, latitude, longitude, id, rent))
            .from(LISTING)
            .where(matches)
            .groupBy(row, column)
            .orderBy(row.desc(), column)
            .fetch()
            .partition { it[homes] == 1 }

        return HomeMapResponse(
            area = area,
            homes = single.map { HomePoint(it[id]!!, it[south]!!, it[west]!!, totalOf(it[rent]!!)) },
            groups = several.map {
                HomeGroup(it[latitude].toDouble(), it[longitude].toDouble(), it[homes], it.toArea())
            },
            total = single.size + several.sumOf { it[homes] },
        )
    }

    private fun cellOf(position: Field<Double?>, from: Double, size: Double) =
        floor(position.minus(inline(from)).div(inline(size)))

    fun directory() = HomeDirectoryResponse(
        homes = db.select(LISTING.ID)
            .from(LISTING)
            .where(isLive)
            .orderBy(newestFirst)
            .limit(HOMES_IN_DIRECTORY)
            .fetch { it.value1()!! },
        cities = db.selectDistinct(PLACE.CITY_CODE)
            .from(LISTING)
            .join(PLACE).on(PLACE.CODE.eq(LISTING.BARANGAY_CODE))
            .where(isLive)
            .orderBy(PLACE.CITY_CODE)
            .fetch { it.value1()!! },
    )

    fun open(id: UUID): HomeResponse {
        val (home, spot) = selectHomes()
            .where(LISTING.ID.eq(id))
            .and(isLive)
            .fetchOne()
            ?: throw HomeNotAvailableException()

        val price = fees.priceOf(home.rentCentavos!!)
        return HomeResponse(
            id = id,
            spot = spot!!,
            title = home.title!!,
            description = home.description!!,
            houseRules = home.houseRules,
            bedrooms = home.bedrooms!!,
            bathrooms = home.bathrooms!!,
            floorAreaSqm = home.floorAreaSqm!!,
            furnishing = Furnishing.valueOf(home.furnishing!!),
            petsAllowed = home.petsAllowed!!,
            availableFrom = home.availableFrom!!,
            rentCentavos = price.rentCentavos,
            serviceFeeCentavos = price.serviceFeeCentavos,
            monthlyTotalCentavos = price.monthlyTotalCentavos,
            depositMonths = home.depositMonths!!,
            advanceMonths = home.advanceMonths!!,
            landlordName = landlords.nameOf(home.landlordAccountId),
            approximateLatitude = home.publicLatitude!!,
            approximateLongitude = home.publicLongitude!!,
            photos = photos.of(listOf(id))[id].orEmpty(),
        )
    }

    private fun matching(filters: HomeFilters, budget: Long? = null): Condition = and(
        listOfNotNull(
            isLive,
            filters.place?.let(::inside),
            filters.bedrooms?.let { if (it < TWO_OR_MORE) LISTING.BEDROOMS.eq(it) else LISTING.BEDROOMS.ge(it) },
            LISTING.PETS_ALLOWED.isTrue.takeIf { filters.pets == true },
            LISTING.FURNISHING.eq(Furnishing.FURNISHED.name).takeIf { filters.furnished == true },
            filters.minFloorArea?.let { LISTING.FLOOR_AREA_SQM.ge(it) },
            filters.availableBy?.let { LISTING.AVAILABLE_FROM.le(it.coerceIn(possibleDates)) },
            budget?.let { LISTING.RENT_CENTAVOS.le(fees.highestRentWithin(it)) },
            filters.area()?.let(::within),
        ),
    )

    private fun HomeFilters.area(): MapArea? {
        val sides = listOfNotNull(west, south, east, north)
        if (sides.isEmpty()) return null
        if (sides.size < SIDES) throw MapAreaNotPossibleException()
        return MapArea(sides[0], sides[1], sides[2], sides[3])
    }

    private fun within(area: MapArea): Condition = LISTING.PUBLIC_LATITUDE.between(area.south, area.north)
        .and(LISTING.PUBLIC_LONGITUDE.between(area.west, area.east))

    private fun areaAround(matches: Condition): MapArea? = db.select(areaOfHomes)
        .from(LISTING)
        .where(matches)
        .fetchSingle()
        .takeIf { it[west] != null }
        ?.toArea()

    private fun Record.toArea() = MapArea(this[west]!!, this[south]!!, this[east]!!, this[north]!!)

    private fun inside(place: String): Condition = LISTING.BARANGAY_CODE.`in`(
        select(PLACE.CODE)
            .from(PLACE)
            .where(PLACE.LEVEL.eq(PlaceLevel.BARANGAY.name))
            .and(
                PLACE.CODE.eq(place)
                    .or(PLACE.DISTRICT_CODE.eq(place))
                    .or(PLACE.CITY_CODE.eq(place))
                    .or(PLACE.PROVINCE_CODE.eq(place))
                    .or(PLACE.REGION_CODE.eq(place)),
            ),
    )

    private fun olderThan(lastHome: UUID): Condition = row(LISTING.PUBLISHED_AT, LISTING.ID).lessThan(
        select(LISTING.PUBLISHED_AT, LISTING.ID).from(LISTING).where(LISTING.ID.eq(lastHome)),
    )

    private fun selectHomes() = db.select(LISTING, PLACE.LABEL)
        .from(LISTING)
        .join(PLACE).on(PLACE.CODE.eq(LISTING.BARANGAY_CODE))

    private fun toCards(found: List<Record2<ListingRecord, String?>>): List<HomeCard> {
        val photosOf = photos.of(found.map { it.value1().id!! })
        return found.map { (home, spot) -> home.toCard(spot!!, photosOf[home.id].orEmpty()) }
    }

    private fun ListingRecord.toCard(spot: String, photos: List<PhotoResponse>) = HomeCard(
        id = id!!,
        spot = spot,
        title = title!!,
        bedrooms = bedrooms!!,
        floorAreaSqm = floorAreaSqm!!,
        furnishing = Furnishing.valueOf(furnishing!!),
        petsAllowed = petsAllowed!!,
        monthlyTotalCentavos = totalOf(rentCentavos!!),
        photos = photos.take(PHOTOS_ON_CARD),
    )

    private fun totalOf(rentCentavos: Long) = fees.priceOf(rentCentavos).monthlyTotalCentavos

    private companion object {
        const val HOMES_ON_PAGE = 24
        const val CELLS_ACROSS_MAP = 8
        const val CELLS_ACROSS_HOMES = 5
        const val SMALLEST_AREA = 0.001
        const val SIDES = 4
        const val HOMES_IN_DIRECTORY = 45_000
        const val PHOTOS_ON_CARD = 5
        const val TWO_OR_MORE = 2
        const val LOWEST_BUDGET = 500_000L
        const val HIGHEST_BUDGET = 5_000_000L
        const val BUDGET_STEP = 50_000L
        val possibleDates = LocalDate.of(2000, 1, 1)..LocalDate.of(2200, 1, 1)
    }
}
