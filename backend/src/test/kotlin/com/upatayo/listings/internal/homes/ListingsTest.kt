package com.upatayo.listings.internal.homes

import com.upatayo.ApiTest
import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.homes.ListingAction.APPROVE
import com.upatayo.listings.internal.homes.ListingAction.CHANGE_DETAILS
import com.upatayo.listings.internal.homes.ListingAction.PAUSE
import com.upatayo.listings.internal.homes.ListingAction.REMOVE
import com.upatayo.listings.internal.homes.ListingAction.RESUME
import com.upatayo.listings.internal.homes.ListingAction.SUBMIT
import org.jooq.DSLContext
import org.jooq.TableField
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.dao.DataIntegrityViolationException
import java.time.LocalDate
import java.util.UUID
import java.util.concurrent.CompletableFuture
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

class ListingsTest : ApiTest() {

    @Autowired
    private lateinit var listings: Listings

    @Autowired
    private lateinit var db: DSLContext

    private val makati = Position(14.554391, 121.023938)

    @Test
    fun `a new home is an empty draft`() {
        val home = read(listings.startDraft(UUID.randomUUID()))

        assertEquals("DRAFT", home.status)
        assertEquals(1, home.revision)
        assertNull(home.title)
        assertNull(home.publishedAt)
    }

    @Test
    fun `a home goes live`() {
        val id = finishedDraft()

        assertEquals(ListingStatus.IN_REVIEW, listings.change(id, SUBMIT))
        assertNull(read(id).publishedAt)
        assertEquals(ListingStatus.PUBLISHED, listings.change(id, APPROVE))
        assertEquals("PUBLISHED", read(id).status)
        assertNotNull(read(id).publishedAt)
    }

    @Test
    fun `an empty home cannot leave the draft`() {
        val id = listings.startDraft(UUID.randomUUID())

        assertThrows<DataIntegrityViolationException> { listings.change(id, SUBMIT) }
        assertEquals("DRAFT", read(id).status)
        assertEquals(ListingStatus.REMOVED, listings.change(id, REMOVE))
    }

    @Test
    fun `a live home cannot lose what renters need`() {
        val id = liveHome()

        listOf(
            LISTING.TITLE, LISTING.DESCRIPTION, LISTING.BARANGAY_CODE, LISTING.STREET_ADDRESS,
            LISTING.RENT_CENTAVOS, LISTING.DEPOSIT_MONTHS, LISTING.ADVANCE_MONTHS, LISTING.BEDROOMS,
            LISTING.BATHROOMS, LISTING.FLOOR_AREA_SQM, LISTING.FURNISHING, LISTING.PETS_ALLOWED,
            LISTING.AVAILABLE_FROM, LISTING.LATITUDE, LISTING.PUBLIC_LATITUDE, LISTING.PUBLISHED_AT,
        ).forEach { field ->
            assertThrows<DataIntegrityViolationException>(field.name) { write(id, field, null) }
        }
        write(id, LISTING.HOUSE_RULES, null)
    }

    @Test
    fun `a home needs a barangay`() {
        val id = listings.startDraft(UUID.randomUUID())

        assertThrows<DataIntegrityViolationException> { write(id, LISTING.BARANGAY_CODE, "1380300000") }
        assertThrows<DataIntegrityViolationException> { write(id, LISTING.BARANGAY_CODE, "1380300999") }
        write(id, LISTING.BARANGAY_CODE, "1380300020")
    }

    @Test
    fun `rent has limits`() {
        val id = listings.startDraft(UUID.randomUUID())

        assertThrows<DataIntegrityViolationException> { write(id, LISTING.RENT_CENTAVOS, 99_999) }
        assertThrows<DataIntegrityViolationException> { write(id, LISTING.RENT_CENTAVOS, 100_000_001) }
        write(id, LISTING.RENT_CENTAVOS, 100_000)
        write(id, LISTING.RENT_CENTAVOS, 100_000_000)
    }

    @Test
    fun `an approval after a change keeps the first publishing date`() {
        val id = liveHome()
        val first = read(id).publishedAt

        listOf(PAUSE, RESUME, CHANGE_DETAILS, SUBMIT, APPROVE).forEach { listings.change(id, it) }

        assertEquals("PUBLISHED", read(id).status)
        assertEquals(first, read(id).publishedAt)
    }

    @Test
    fun `public point stays the same`() {
        val id = listings.startDraft(UUID.randomUUID())
        listings.moveTo(id, makati)
        val first = read(id)

        listings.moveTo(id, makati)

        assertEquals(makati, Position(first.latitude!!, first.longitude!!))
        assertNotEquals(makati, first.publicPosition())
        assertEquals(first.publicPosition(), read(id).publicPosition())
    }

    @Test
    fun `public point follows a move`() {
        val id = listings.startDraft(UUID.randomUUID())
        listings.moveTo(id, makati)
        val first = read(id)

        listings.moveTo(id, Position(10.293, 123.902))

        assertEquals(10.293, read(id).latitude)
        assertNotEquals(first.publicPosition(), read(id).publicPosition())
    }

    @Test
    fun `only one of two actions at the same time works`() {
        repeat(20) {
            val id = finishedDraft()
            val attempts = List(2) { CompletableFuture.supplyAsync { runCatching { listings.change(id, SUBMIT) } } }
                .map { it.join() }

            assertEquals(1, attempts.count { it.isSuccess })
            assertEquals(1, attempts.count { it.exceptionOrNull() is ListingActionNotAllowedException })
        }
    }

    @Test
    fun `a home that does not exist`() {
        assertThrows<ListingNotFoundException> { listings.change(UUID.randomUUID(), SUBMIT) }
        assertThrows<ListingNotFoundException> { listings.moveTo(UUID.randomUUID(), makati) }
    }

    private fun liveHome() = finishedDraft().also {
        listings.change(it, SUBMIT)
        listings.change(it, APPROVE)
    }

    private fun finishedDraft(): UUID {
        val id = listings.startDraft(UUID.randomUUID())
        listings.moveTo(id, makati)
        db.update(LISTING)
            .set(LISTING.TITLE, "Bright studio near Ayala")
            .set(LISTING.DESCRIPTION, "A quiet studio with a balcony.")
            .set(LISTING.HOUSE_RULES, "No smoking.")
            .set(LISTING.BARANGAY_CODE, "1380300020")
            .set(LISTING.STREET_ADDRESS, "12 Example Street")
            .set(LISTING.RENT_CENTAVOS, 1_500_000)
            .set(LISTING.DEPOSIT_MONTHS, 2)
            .set(LISTING.ADVANCE_MONTHS, 1)
            .set(LISTING.BEDROOMS, 0)
            .set(LISTING.BATHROOMS, 1)
            .set(LISTING.FLOOR_AREA_SQM, 24)
            .set(LISTING.FURNISHING, "FURNISHED")
            .set(LISTING.PETS_ALLOWED, true)
            .set(LISTING.AVAILABLE_FROM, LocalDate.of(2027, 2, 1))
            .where(LISTING.ID.eq(id))
            .execute()
        return id
    }

    private fun read(id: UUID) = db.selectFrom(LISTING).where(LISTING.ID.eq(id)).fetchSingle()

    private fun <T> write(id: UUID, field: TableField<ListingRecord, T>, value: T?) =
        db.update(LISTING).set(field, value).where(LISTING.ID.eq(id)).execute()

    private fun ListingRecord.publicPosition() = Position(publicLatitude!!, publicLongitude!!)
}
