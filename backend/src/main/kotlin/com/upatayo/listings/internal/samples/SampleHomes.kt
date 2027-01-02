package com.upatayo.listings.internal.samples

import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.homes.ListingAction
import com.upatayo.listings.internal.homes.Listings
import com.upatayo.listings.internal.homes.Position
import com.upatayo.listings.internal.photos.Photos
import org.jooq.DSLContext
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Profile
import org.springframework.core.io.FileSystemResource
import org.springframework.stereotype.Component
import org.springframework.transaction.support.TransactionTemplate
import tools.jackson.databind.json.JsonMapper
import tools.jackson.module.kotlin.readValue
import java.nio.file.Path
import java.time.LocalDate
import java.util.UUID
import kotlin.io.path.readBytes

@ConfigurationProperties("upatayo.samples")
data class SampleProperties(val folder: String)

data class SampleHome(
    val id: UUID,
    val landlordAccountId: UUID,
    val title: String,
    val description: String,
    val houseRules: String?,
    val barangayCode: String,
    val streetAddress: String,
    val latitude: Double,
    val longitude: Double,
    val rentPesos: Long,
    val depositMonths: Int,
    val advanceMonths: Int,
    val bedrooms: Int,
    val bathrooms: Int,
    val floorAreaSqm: Int,
    val furnishing: String,
    val petsAllowed: Boolean,
    val availableInDays: Long,
    val photos: List<String>,
)

@Component
@Profile("local")
@EnableConfigurationProperties(SampleProperties::class)
class SampleHomes(
    private val listings: Listings,
    private val photos: Photos,
    private val db: DSLContext,
    private val transaction: TransactionTemplate,
    private val json: JsonMapper,
    properties: SampleProperties,
) : ApplicationRunner {

    private val folder = Path.of(properties.folder)

    override fun run(args: ApplicationArguments) {
        val homes = json.readValue<List<SampleHome>>(folder.resolve("homes.json").readBytes())
        val saved = db.select(LISTING.ID).from(LISTING).where(LISTING.ID.`in`(homes.map { it.id })).fetchSet(LISTING.ID)

        homes.filter { it.id !in saved }.forEach { home ->
            transaction.executeWithoutResult { add(home) }
        }
    }

    private fun add(home: SampleHome) {
        db.insertInto(LISTING)
            .set(LISTING.ID, home.id)
            .set(LISTING.LANDLORD_ACCOUNT_ID, home.landlordAccountId)
            .set(LISTING.TITLE, home.title)
            .set(LISTING.DESCRIPTION, home.description)
            .set(LISTING.HOUSE_RULES, home.houseRules)
            .set(LISTING.BARANGAY_CODE, home.barangayCode)
            .set(LISTING.STREET_ADDRESS, home.streetAddress)
            .set(LISTING.RENT_CENTAVOS, home.rentPesos * 100)
            .set(LISTING.DEPOSIT_MONTHS, home.depositMonths)
            .set(LISTING.ADVANCE_MONTHS, home.advanceMonths)
            .set(LISTING.BEDROOMS, home.bedrooms)
            .set(LISTING.BATHROOMS, home.bathrooms)
            .set(LISTING.FLOOR_AREA_SQM, home.floorAreaSqm)
            .set(LISTING.FURNISHING, home.furnishing)
            .set(LISTING.PETS_ALLOWED, home.petsAllowed)
            .set(LISTING.AVAILABLE_FROM, LocalDate.now().plusDays(home.availableInDays))
            .execute()

        home.photos.forEach { photos.add(home.id, FileSystemResource(folder.resolve("photos").resolve(it))) }
        listings.moveTo(home.id, Position(home.latitude, home.longitude))
        listings.change(home.id, ListingAction.SUBMIT)
        listings.change(home.id, ListingAction.APPROVE)
    }
}
