package com.upatayo.listings.internal.saved

import com.upatayo.ApiTest
import com.upatayo.listings.internal.addHome
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.db.tables.references.LISTING_PHOTO
import com.upatayo.listings.internal.homes.ListingStatus
import org.jooq.DSLContext
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.HttpMethod
import org.springframework.test.web.servlet.request
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class SavedHomeControllerTest : ApiTest() {

    @Autowired
    private lateinit var db: DSLContext

    @Autowired
    private lateinit var json: JsonMapper

    @BeforeEach
    fun startWithoutHomes() {
        db.deleteFrom(LISTING_PHOTO).execute()
        db.deleteFrom(LISTING).execute()
        listOf(ANA, BEN).forEach { customers.addPerson(it, "$it@upatayo.test") }
    }

    @Test
    fun `saving twice keeps one`() {
        val home = db.addHome("Corner flat")

        repeat(2) { assertEquals(204, save(home)) }

        assertEquals(listOf(home), idsOf(ANA))
        assertEquals(listOf("Corner flat"), titlesOf(ANA))
    }

    @Test
    fun `the last home saved comes first`() {
        val homes = listOf("First", "Second", "Third").map { db.addHome(it) }
        homes.forEach { save(it) }

        assertEquals(listOf("Third", "Second", "First"), titlesOf(ANA))
        assertEquals(homes.reversed(), idsOf(ANA))
    }

    @Test
    fun `a saved home looks the same as in the search`() {
        save(db.addHome("Corner flat"))

        val searched = json.readTree(send(HttpMethod.GET, "/api/v1/homes", person = null).contentAsByteArray)

        assertEquals(searched["homes"].values().single(), savedBy(ANA).single()["home"])
    }

    @Test
    fun `removing works more than once`() {
        val home = db.addHome("Corner flat")
        save(home)

        repeat(2) { assertEquals(204, remove(home)) }

        assertEquals(emptyList(), idsOf(ANA))
    }

    @Test
    fun `people only see and remove their own homes`() {
        val home = db.addHome("Corner flat")
        save(home, person = ANA)

        remove(home, person = BEN)

        assertEquals(emptyList(), savedBy(BEN))
        assertEquals(listOf(home), idsOf(ANA))
    }

    @Test
    fun `a saved home that is not live shows nothing about itself`() {
        ListingStatus.entries.filter { it != ListingStatus.PUBLISHED }.forEach { status ->
            val home = db.addHome("Corner flat")
            save(home)
            db.update(LISTING)
                .set(LISTING.STATUS, status.name)
                .set(LISTING.TITLE, "secret-title")
                .where(LISTING.ID.eq(home))
                .execute()

            val newest = savedBy(ANA).first()
            assertEquals("$home", newest["id"].asString())
            assertTrue(newest["home"].isNull, "$status")
            assertEquals(204, save(home), "$status")
        }
        assertFalse("secret" in send(HttpMethod.GET, SAVED).contentAsString)
    }

    @Test
    fun `only live homes can be saved`() {
        val draft = db.addHome("Draft") { status = "DRAFT" }

        assertEquals(404, save(draft))
        assertEquals(404, save(UUID.randomUUID()))
        assertEquals(emptyList(), idsOf(ANA))
    }

    @Test
    fun `a person can save two hundred homes`() {
        val homes = (1..201).map { db.addHome("Home $it") }
        homes.take(200).forEach { assertEquals(204, save(it)) }

        assertEquals(409, save(homes.last()))
        assertEquals(204, save(homes.first()))
        assertEquals(204, save(homes.last(), person = BEN))

        remove(homes.first())
        assertEquals(204, save(homes.last()))
        assertEquals(200, savedBy(ANA).size)
    }

    @Test
    fun `visitors cannot save homes`() {
        val home = db.addHome("Corner flat")

        assertEquals(401, send(HttpMethod.PUT, "$SAVED/$home", person = null).status)
        assertEquals(401, send(HttpMethod.DELETE, "$SAVED/$home", person = null).status)
        assertEquals(401, send(HttpMethod.GET, SAVED, person = null).status)
        assertEquals(401, send(HttpMethod.GET, "$SAVED/ids", person = null).status)
    }

    private fun save(home: UUID, person: String = ANA) = send(HttpMethod.PUT, "$SAVED/$home", person).status

    private fun remove(home: UUID, person: String = ANA) = send(HttpMethod.DELETE, "$SAVED/$home", person).status

    private fun savedBy(person: String): List<JsonNode> =
        json.readTree(send(HttpMethod.GET, SAVED, person).contentAsByteArray).values().toList()

    private fun titlesOf(person: String) = savedBy(person).map { it["home"]["title"].asString() }

    private fun idsOf(person: String) = json
        .readTree(send(HttpMethod.GET, "$SAVED/ids", person).contentAsByteArray)
        .values()
        .map { UUID.fromString(it.asString()) }

    private fun send(method: HttpMethod, address: String, person: String? = ANA) =
        mockMvc.request(method, address) { person?.let { signedInAs(it) } }.andReturn().response

    private companion object {
        const val SAVED = "/api/v1/me/saved-homes"
        const val ANA = "ana-saves"
        const val BEN = "ben-saves"
    }
}
