package com.upatayo.listings.internal.landlord

import com.upatayo.listings.internal.homes.Furnishing
import com.upatayo.listings.internal.homes.Position
import com.upatayo.platform.ONE_LINE
import com.upatayo.platform.SEVERAL_LINES
import com.upatayo.platform.cleaned
import jakarta.validation.Valid
import jakarta.validation.constraints.Max
import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import java.time.LocalDate

const val NO_BARANGAY = "Choose a barangay."

interface Finished

class HomeDetails(
    title: String?,
    description: String?,
    houseRules: String?,

    @field:NotNull(message = NO_BARANGAY, groups = [Finished::class])
    @field:Pattern(regexp = "[0-9]{10}", message = NO_BARANGAY)
    val barangayCode: String?,

    streetAddress: String?,

    @field:NotNull(message = "Place the pin on the map.", groups = [Finished::class])
    @field:Valid
    val position: Position?,

    @field:NotNull(message = "Choose the number of bedrooms.", groups = [Finished::class])
    @field:Min(0, message = "Choose 0 to 10 bedrooms.")
    @field:Max(10, message = "Choose 0 to 10 bedrooms.")
    val bedrooms: Int?,

    @field:NotNull(message = "Choose the number of bathrooms.", groups = [Finished::class])
    @field:Min(1, message = "Choose 1 to 10 bathrooms.")
    @field:Max(10, message = "Choose 1 to 10 bathrooms.")
    val bathrooms: Int?,

    @field:NotNull(message = "Enter the floor area.", groups = [Finished::class])
    @field:Min(5, message = "Enter 5 to 1,000 square meters.")
    @field:Max(1000, message = "Enter 5 to 1,000 square meters.")
    val floorAreaSqm: Int?,

    @field:NotNull(message = "Choose what furniture is included.", groups = [Finished::class])
    val furnishing: Furnishing?,
) {

    @field:NotNull(message = "Enter a title.", groups = [Finished::class])
    @field:Size(max = 80, message = "Use 80 characters or fewer.")
    @field:Pattern(regexp = ONE_LINE, message = "Remove line breaks and hidden characters.")
    val title: String? = title.cleanedOrNull()

    @field:NotNull(message = "Describe the home.", groups = [Finished::class])
    @field:Size(max = 4000, message = "Use 4,000 characters or fewer.")
    @field:Pattern(regexp = SEVERAL_LINES, message = "Remove hidden characters.")
    val description: String? = description.cleanedOrNull()

    @field:Size(max = 2000, message = "Use 2,000 characters or fewer.")
    @field:Pattern(regexp = SEVERAL_LINES, message = "Remove hidden characters.")
    val houseRules: String? = houseRules.cleanedOrNull()

    @field:NotNull(message = "Enter the street address.", groups = [Finished::class])
    @field:Size(max = 200, message = "Use 200 characters or fewer.")
    @field:Pattern(regexp = ONE_LINE, message = "Remove line breaks and hidden characters.")
    val streetAddress: String? = streetAddress.cleanedOrNull()

    private fun String?.cleanedOrNull() = this?.cleaned()?.ifEmpty { null }
}

data class HomeTerms(
    @field:NotNull(message = "Enter the monthly rent.", groups = [Finished::class])
    @field:Min(100_000, message = "Enter a rent from ₱1,000 to ₱1,000,000.")
    @field:Max(100_000_000, message = "Enter a rent from ₱1,000 to ₱1,000,000.")
    val rentCentavos: Long?,

    @field:NotNull(message = "Choose the security deposit.", groups = [Finished::class])
    @field:Min(0, message = "Choose 0 to 12 months.")
    @field:Max(12, message = "Choose 0 to 12 months.")
    val depositMonths: Int?,

    @field:NotNull(message = "Choose the advance rent.", groups = [Finished::class])
    @field:Min(0, message = "Choose 0 to 12 months.")
    @field:Max(12, message = "Choose 0 to 12 months.")
    val advanceMonths: Int?,

    @field:NotNull(message = "Choose a move-in date.", groups = [Finished::class])
    val availableFrom: LocalDate?,

    @field:NotNull(message = "Choose if pets are allowed.", groups = [Finished::class])
    val petsAllowed: Boolean?,
)
