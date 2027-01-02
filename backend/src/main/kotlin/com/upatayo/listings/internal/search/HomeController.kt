package com.upatayo.listings.internal.search

import com.upatayo.listings.internal.homes.Furnishing
import com.upatayo.listings.internal.photos.PhotoResponse
import io.swagger.v3.oas.annotations.security.SecurityRequirements
import jakarta.validation.Valid
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.PositiveOrZero
import org.springdoc.core.annotations.ParameterObject
import org.springframework.format.annotation.DateTimeFormat
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.time.LocalDate
import java.util.UUID

data class HomeFilters(
    @field:Pattern(regexp = "[0-9]{10}")
    val place: String? = null,

    @field:Min(0)
    @field:Max(2)
    val bedrooms: Int? = null,

    val pets: Boolean? = null,

    val furnished: Boolean? = null,

    @field:PositiveOrZero
    val minFloorArea: Int? = null,

    @field:DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
    val availableBy: LocalDate? = null,

    val west: Double? = null,

    val south: Double? = null,

    val east: Double? = null,

    val north: Double? = null,
)

data class HomeCard(
    val id: UUID,
    val spot: String,
    val title: String,
    val bedrooms: Int,
    val floorAreaSqm: Int,
    val furnishing: Furnishing,
    val petsAllowed: Boolean,
    val monthlyTotalCentavos: Long,
    val photos: List<PhotoResponse>,
)

data class HomePageResponse(val homes: List<HomeCard>, val total: Int, val next: UUID?)

data class PriceStep(val monthlyTotalCentavos: Long, val homes: Int)

data class PriceStepsResponse(val steps: List<PriceStep>, val above: Int, val cheapestMonthlyTotalCentavos: Long?)

data class HomePoint(val id: UUID, val latitude: Double, val longitude: Double, val monthlyTotalCentavos: Long)

data class HomeGroup(val latitude: Double, val longitude: Double, val homes: Int, val area: MapArea)

data class HomeMapResponse(val area: MapArea?, val homes: List<HomePoint>, val groups: List<HomeGroup>, val total: Int)

data class HomeDirectoryResponse(val homes: List<UUID>, val cities: List<String>)

data class HomeResponse(
    val id: UUID,
    val spot: String,
    val title: String,
    val description: String,
    val houseRules: String?,
    val bedrooms: Int,
    val bathrooms: Int,
    val floorAreaSqm: Int,
    val furnishing: Furnishing,
    val petsAllowed: Boolean,
    val availableFrom: LocalDate,
    val rentCentavos: Long,
    val serviceFeeCentavos: Long,
    val monthlyTotalCentavos: Long,
    val depositMonths: Int,
    val advanceMonths: Int,
    val landlordName: String,
    val approximateLatitude: Double,
    val approximateLongitude: Double,
    val photos: List<PhotoResponse>,
)

@RestController
@SecurityRequirements
class HomeController(private val search: HomeSearch) {

    @GetMapping("/api/v1/homes")
    fun findHomes(
        @Valid @ParameterObject filters: HomeFilters,
        @RequestParam @PositiveOrZero @Max(HIGHEST_BUDGET) maxMonthlyTotalCentavos: Long?,
        @RequestParam after: UUID?,
    ): HomePageResponse = search.find(filters, maxMonthlyTotalCentavos, after)

    @GetMapping("/api/v1/homes/prices")
    fun getHomePrices(@Valid @ParameterObject filters: HomeFilters): PriceStepsResponse = search.pricesOf(filters)

    @GetMapping("/api/v1/homes/map")
    fun getHomesOnMap(
        @Valid @ParameterObject filters: HomeFilters,
        @RequestParam @PositiveOrZero @Max(HIGHEST_BUDGET) maxMonthlyTotalCentavos: Long?,
    ): HomeMapResponse = search.onMap(filters, maxMonthlyTotalCentavos)

    @GetMapping("/api/v1/homes/directory")
    fun getHomeDirectory(): HomeDirectoryResponse = search.directory()

    @GetMapping("/api/v1/homes/{id}")
    fun getHome(@PathVariable id: UUID): HomeResponse = search.open(id)

    private companion object {
        const val HIGHEST_BUDGET = 1_000_000_000L
    }
}
