package com.upatayo.listings.internal.landlord

import com.upatayo.billing.RentFees
import com.upatayo.documents.Documents
import com.upatayo.identity.LandlordVerification
import com.upatayo.identity.VerificationStatus.VERIFIED
import com.upatayo.identity.VerificationStatus.WAITING
import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.db.tables.references.PLACE
import com.upatayo.listings.internal.homes.Furnishing
import com.upatayo.listings.internal.homes.ListingAction
import com.upatayo.listings.internal.homes.ListingNotFoundException
import com.upatayo.listings.internal.homes.ListingStatus
import com.upatayo.listings.internal.homes.Listings
import com.upatayo.listings.internal.homes.moveTo
import com.upatayo.listings.internal.homes.positionOf
import com.upatayo.listings.internal.photos.Photos
import com.upatayo.listings.internal.places.Places
import com.upatayo.listings.internal.places.toResponse
import com.upatayo.platform.InvalidFieldsException
import jakarta.validation.Validator
import org.jooq.Condition
import org.jooq.DSLContext
import org.jooq.impl.DSL.noCondition
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDate
import java.util.UUID

val isOnLandlordList: Condition = LISTING.STATUS.ne(ListingStatus.REMOVED.name).or(LISTING.ADMIN_NOTE.isNotNull)

@Service
class LandlordHomes(
    private val db: DSLContext,
    private val listings: Listings,
    private val places: Places,
    private val photos: Photos,
    private val documents: Documents,
    private val proof: HomeProof,
    private val verification: LandlordVerification,
    private val fees: RentFees,
    private val validator: Validator,
) {

    fun of(accountId: UUID, after: UUID?): LandlordHomePageResponse {
        val found = db.select(LISTING, PLACE.LABEL)
            .from(LISTING)
            .leftJoin(PLACE).on(PLACE.CODE.eq(LISTING.BARANGAY_CODE))
            .where(LISTING.LANDLORD_ACCOUNT_ID.eq(accountId))
            .and(isOnLandlordList)
            .and(after?.let(LISTING.ID::lt) ?: noCondition())
            .orderBy(LISTING.ID.desc())
            .limit(HOMES_ON_PAGE + 1)
            .fetch()
        val page = found.take(HOMES_ON_PAGE)
        val photosOf = photos.of(page.map { it.value1().id!! })

        return LandlordHomePageResponse(
            homes = page.map { (home, spot) ->
                LandlordHomeCard(
                    id = home.id!!,
                    status = ListingStatus.valueOf(home.status!!),
                    title = home.title,
                    spot = spot,
                    rentCentavos = home.rentCentavos,
                    photo = photosOf[home.id]?.first(),
                )
            },
            next = page.lastOrNull()?.value1()?.id.takeIf { found.size > HOMES_ON_PAGE },
        )
    }

    fun open(id: UUID): LandlordHomeResponse {
        val home = db.fetchOne(LISTING, LISTING.ID.eq(id)) ?: throw ListingNotFoundException()

        return LandlordHomeResponse(
            id = id,
            landlordAccountId = home.landlordAccountId,
            status = ListingStatus.valueOf(home.status!!),
            adminNote = home.adminNote,
            city = home.barangayCode?.let(places::cityOf)?.toResponse(),
            barangay = home.barangayCode?.let(places::withCode)?.toResponse(),
            details = home.details(),
            terms = home.terms(),
            serviceFeeBasisPoints = fees.serviceFeeBasisPoints,
            photos = photos.of(listOf(id))[id].orEmpty(),
            proof = documents.of(id),
        )
    }

    @Transactional
    fun changeDetails(id: UUID, details: HomeDetails) {
        if (details.barangayCode?.let(places::isBarangay) == false) {
            throw InvalidFieldsException(mapOf("barangayCode" to NO_BARANGAY))
        }

        val home = listings.lockFor(ListingAction.CHANGE_DETAILS, id)
        home.title = details.title
        home.description = details.description
        home.houseRules = details.houseRules
        home.barangayCode = details.barangayCode
        home.streetAddress = details.streetAddress
        home.moveTo(details.position)
        home.bedrooms = details.bedrooms
        home.bathrooms = details.bathrooms
        home.floorAreaSqm = details.floorAreaSqm
        home.furnishing = details.furnishing?.name
        if (home.modified()) listings.reopen(home)
    }

    @Transactional
    fun changeTerms(id: UUID, terms: HomeTerms) {
        val lastDate = LocalDate.now().plusYears(1)
        if (terms.availableFrom?.let { it in FIRST_DATE..lastDate } == false) {
            throw InvalidFieldsException(mapOf("availableFrom" to "Choose a date within the next year."))
        }

        val home = listings.lockFor(ListingAction.CHANGE_TERMS, id)
        if (home.status != ListingStatus.DRAFT.name) checkFinished(missingIn(terms))
        home.rentCentavos = terms.rentCentavos
        home.depositMonths = terms.depositMonths
        home.advanceMonths = terms.advanceMonths
        home.availableFrom = terms.availableFrom
        home.petsAllowed = terms.petsAllowed
        home.update()
    }

    @Transactional
    fun submit(id: UUID) {
        val home = listings.lockFor(ListingAction.SUBMIT, id)
        val missing = missingIn(home.details()) + missingIn(home.terms()) + buildMap {
            if (photos.countOf(id) < FEWEST_PHOTOS) put("photos", "Add at least $FEWEST_PHOTOS photos.")
            if (proof.isMissing(home)) put("proof", "Add proof that you may rent this home out.")
            if (verification.statusOf(home.landlordAccountId) !in setOf(WAITING, VERIFIED)) {
                put("identity", "We need your ID first.")
            }
        }
        checkFinished(missing)
        listings.change(id, ListingAction.SUBMIT)
    }

    @Transactional
    fun remove(id: UUID) {
        listings.change(id, ListingAction.REMOVE)
        photos.deleteAll(id)
        documents.deleteAll(id)
    }

    private fun checkFinished(missing: Map<String, String>) {
        if (missing.isNotEmpty()) throw InvalidFieldsException(missing, title = "This home is not finished")
    }

    private fun missingIn(part: Any): Map<String, String> = validator.validate(part, Finished::class.java)
        .associate { it.propertyPath.toString() to it.message }

    private fun ListingRecord.details() = HomeDetails(
        title = title,
        description = description,
        houseRules = houseRules,
        barangayCode = barangayCode,
        streetAddress = streetAddress,
        position = positionOf(latitude, longitude),
        bedrooms = bedrooms,
        bathrooms = bathrooms,
        floorAreaSqm = floorAreaSqm,
        furnishing = furnishing?.let(Furnishing::valueOf),
    )

    private fun ListingRecord.terms() =
        HomeTerms(rentCentavos, depositMonths, advanceMonths, availableFrom, petsAllowed)

    private companion object {
        const val HOMES_ON_PAGE = 24
        const val FEWEST_PHOTOS = 3
        val FIRST_DATE: LocalDate = LocalDate.of(2000, 1, 1)
    }
}
