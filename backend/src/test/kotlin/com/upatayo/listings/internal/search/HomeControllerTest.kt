package com.upatayo.listings.internal.search

import com.upatayo.ApiTest
import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.db.tables.references.LISTING_PHOTO
import com.upatayo.listings.internal.homes.ListingStatus
import org.jooq.DSLContext
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper
import java.time.LocalDate
import java.time.OffsetDateTime
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class HomeControllerTest : ApiTest() {

    @Autowired
    private lateinit var db: DSLContext

    @Autowired
    private lateinit var json: JsonMapper

    private lateinit var landlord: UUID

    private val now = OffsetDateTime.parse("2027-01-01T08:00:00+08:00")
    private val wholeCountry = arrayOf("west" to 114, "south" to 4, "east" to 127, "north" to 21.5)

    @BeforeEach
    fun startWithoutHomes() {
        db.deleteFrom(LISTING_PHOTO).execute()
        db.deleteFrom(LISTING).execute()
        landlord = landlordAccountOf("landlord-search", "secret-landlord@upatayo.test", "Peña Residences")
    }

    @Test
    fun `only live homes are found`() {
        ListingStatus.entries.forEach { home(it.name) { status = it.name } }

        assertEquals(listOf("PUBLISHED"), titles())
        assertEquals(1, open("/api/v1/homes")["total"].asInt())
        assertEquals(1, open("/api/v1/homes/prices")["steps"].values().sumOf { it["homes"].asInt() })
        assertEquals(1, open("/api/v1/homes/map", *wholeCountry)["total"].asInt())
    }

    @Test
    fun `a card shows what renters compare`() {
        val id = home("Corner flat") {
            bedrooms = 2
            floorAreaSqm = 64
            furnishing = "SEMI_FURNISHED"
            rentCentavos = 3_800_000
        }

        val card = open("/api/v1/homes")["homes"].values().single()

        assertEquals(
            json.readTree(
                """
                {
                  "id": "$id",
                  "spot": "Poblacion, Makati",
                  "title": "Corner flat",
                  "bedrooms": 2,
                  "floorAreaSqm": 64,
                  "furnishing": "SEMI_FURNISHED",
                  "petsAllowed": true,
                  "monthlyTotalCentavos": 3921600,
                  "photos": []
                }
                """,
            ),
            card,
        )
    }

    @Test
    fun `a card has the first five photos in order`() {
        val id = home("With photos")
        val photos = List(7) { UUID.randomUUID() }
        photos.withIndex().reversed().forEach { (position, photo) -> photo(photo, id, position) }
        photo(UUID.randomUUID(), home("Another home"), 0)

        val cards = open("/api/v1/homes")["homes"].values()
        val onCard = cards.single { it["id"].asString() == "$id" }
        val onPage = open("/api/v1/homes/$id")

        assertEquals(photos.take(5).map { "$it" }, onCard["photos"].values().map { it["id"].asString() })
        assertEquals(photos.map { "$it" }, onPage["photos"].values().map { it["id"].asString() })
        assertTrue(onCard["photos"][0]["small"].asString().endsWith("/test-photos/${photos[0]}/480.jpg"))
    }

    @Test
    fun `budget includes the fee`() {
        home("Just within") { rentCentavos = 2_422_481 }
        home("Just above") { rentCentavos = 2_422_482 }

        assertEquals(listOf("Just within"), titles("maxMonthlyTotalCentavos" to 2_500_000))
        assertEquals(1, map("maxMonthlyTotalCentavos" to 2_500_000)["total"].asInt())
    }

    @Test
    fun `every level of place finds its homes`() {
        home("Cebu City") { barangayCode = LAHUG }
        home("Mandaue") { barangayCode = "0731300001" }
        home("Malate") { barangayCode = "1380610035" }
        home("Makati")

        mapOf(
            LAHUG to setOf("Cebu City"),
            "0730600000" to setOf("Cebu City"),
            "0702200000" to setOf("Cebu City", "Mandaue"),
            "0700000000" to setOf("Cebu City", "Mandaue"),
            "1380610000" to setOf("Malate"),
            "1380600000" to setOf("Malate"),
            "1300000000" to setOf("Malate", "Makati"),
            "9999999999" to emptySet(),
        ).forEach { (place, expected) -> assertEquals(expected, titles("place" to place).toSet(), place) }
    }

    @Test
    fun `filters work together`() {
        home("All three")
        home("One bedroom") { bedrooms = 1 }
        home("No pets") { petsAllowed = false }
        home("Partly furnished") { furnishing = "SEMI_FURNISHED" }

        val filters = arrayOf("bedrooms" to 0, "pets" to true, "furnished" to true)

        assertEquals(listOf("All three"), titles(*filters))
        assertEquals(1, map(*filters)["total"].asInt())
        assertEquals(1, open("/api/v1/homes/prices", *filters)["steps"].values().sumOf { it["homes"].asInt() })
    }

    @Test
    fun `a filter that is switched off hides nothing`() {
        home("No pets, no furniture") {
            petsAllowed = false
            furnishing = "UNFURNISHED"
        }
        home("Both")

        assertEquals(2, titles("pets" to false, "furnished" to false).size)
    }

    @Test
    fun `two bedrooms means two or more`() {
        listOf(0, 1, 2, 3).forEach { home("$it") { bedrooms = it } }

        assertEquals(listOf("0"), titles("bedrooms" to 0))
        assertEquals(listOf("1"), titles("bedrooms" to 1))
        assertEquals(setOf("2", "3"), titles("bedrooms" to 2).toSet())
    }

    @Test
    fun `size and move-in date include the exact value`() {
        home("Small and early") {
            floorAreaSqm = 29
            availableFrom = LocalDate.of(2027, 2, 1)
        }
        home("Large and late") {
            floorAreaSqm = 30
            availableFrom = LocalDate.of(2027, 2, 2)
        }

        assertEquals(listOf("Large and late"), titles("minFloorArea" to 30))
        assertEquals(listOf("Small and early"), titles("availableBy" to "2027-02-01"))
        assertEquals(2, titles("availableBy" to "2027-02-02").size)
        assertEquals(2, titles("availableBy" to "+999999999-12-31").size)
    }

    @Test
    fun `newest homes come first`() {
        home("Older") { publishedAt = now.minusDays(1) }
        home("Newest") { publishedAt = now.plusDays(1) }
        home("Middle")

        assertEquals(listOf("Newest", "Middle", "Older"), titles())
    }

    @Test
    fun `new homes do not cause repeats`() {
        val first = List(30) { home("Home $it") }.map { "$it" }.toSet()

        val page1 = open("/api/v1/homes")
        home("New") { publishedAt = now.plusDays(1) }
        val page2 = open("/api/v1/homes", "after" to page1["next"].asString())

        assertEquals(24 to 6, page1["homes"].size() to page2["homes"].size())
        assertEquals(first, (page1["homes"].values() + page2["homes"].values()).map { it["id"].asString() }.toSet())
        assertEquals(30 to 31, page1["total"].asInt() to page2["total"].asInt())
        assertTrue(page2["next"].isNull)
    }

    @Test
    fun `a home that is taken down does not break the next page`() {
        repeat(30) { home("Home $it") }

        val next = open("/api/v1/homes")["next"].asString()
        db.update(LISTING)
            .set(LISTING.STATUS, "REMOVED")
            .where(LISTING.ID.eq(UUID.fromString(next)))
            .execute()

        assertEquals(6, open("/api/v1/homes", "after" to next)["homes"].size())
    }

    @Test
    fun `a full last page has no next page`() {
        repeat(24) { home("Home $it") }

        assertTrue(open("/api/v1/homes")["next"].isNull)
    }

    @Test
    fun `prices follow the other filters`() {
        listOf(300_000L, 484_496L, 484_497L, 1_000_000L, 1_000_000L, 4_844_961L, 4_844_962L, 6_500_000L)
            .forEach { home("$it") { rentCentavos = it } }
        home("Two bedrooms") { bedrooms = 2 }

        val prices = open("/api/v1/homes/prices", "bedrooms" to 0)

        assertEquals(
            listOf(500_000L to 2, 550_000L to 1, 1_050_000L to 2, 5_000_000L to 1),
            prices["steps"].values().map { it["monthlyTotalCentavos"].asLong() to it["homes"].asInt() },
        )
        assertEquals(2, prices["above"].asInt())
        assertEquals(309_600, prices["cheapestMonthlyTotalCentavos"].asLong())
        assertEquals(8, open("/api/v1/homes", "bedrooms" to 0)["total"].asInt())
    }

    @Test
    fun `no homes means no prices`() {
        val prices = open("/api/v1/homes/prices")

        assertEquals(0 to 0, prices["steps"].size() to prices["above"].asInt())
        assertTrue(prices["cheapestMonthlyTotalCentavos"].isNull)
    }

    @Test
    fun `the map shows homes inside the area`() {
        val inside = home("Inside")
        home("Outside") { publicLongitude = 123.9 }

        val found = map("west" to 121.0, "south" to 14.5, "east" to 121.1, "north" to 14.6)

        assertEquals(
            json.readTree(
                """
                {
                  "area": {"west": 121.0, "south": 14.5, "east": 121.1, "north": 14.6},
                  "homes": [
                    {"id": "$inside", "latitude": 14.556, "longitude": 121.026, "monthlyTotalCentavos": 1548000}
                  ],
                  "groups": [],
                  "total": 1
                }
                """,
            ),
            found,
        )
    }

    @Test
    fun `homes close together become one group`() {
        home("Left") { publicLongitude = 121.020 }
        home("Right") { publicLongitude = 121.022 }
        home("Alone") { publicLongitude = 121.090 }

        val found = map("west" to 121.0, "south" to 14.5, "east" to 121.1, "north" to 14.6)

        assertEquals(listOf(121.090), found["homes"].values().map { it["longitude"].asDouble() })
        val group = found["groups"].values().single()
        assertEquals(2, group["homes"].asInt())
        assertEquals(121.021, group["longitude"].asDouble(), 0.000_001)
        assertEquals(
            json.readTree("""{"west": 121.02, "south": 14.556, "east": 121.022, "north": 14.556}"""),
            group["area"],
        )
        assertEquals(3, found["total"].asInt())
    }

    @Test
    fun `the map without an area starts around the homes found`() {
        home("Makati")
        home("Cebu") {
            barangayCode = LAHUG
            publicLatitude = 10.33
            publicLongitude = 123.9
        }
        home("Too expensive") {
            publicLatitude = 18.0
            rentCentavos = 9_000_000
        }

        val found = open("/api/v1/homes/map", "maxMonthlyTotalCentavos" to 2_500_000)

        assertEquals(
            json.readTree("""{"west": 121.026, "south": 10.33, "east": 123.9, "north": 14.556}"""),
            found["area"],
        )
        assertEquals(2 to 0, found["homes"].size() to found["groups"].size())
    }

    @Test
    fun `the map without an area makes larger groups`() {
        listOf(121.0, 121.045, 121.055, 121.1).forEach { home("Home $it") { publicLongitude = it } }

        val whole = open("/api/v1/homes/map")
        val sameArea = map("west" to 121.0, "south" to 14.5, "east" to 121.1, "north" to 14.6)

        assertEquals(2 to 1, whole["homes"].size() to whole["groups"].size())
        assertEquals(4 to 0, sameArea["homes"].size() to sameArea["groups"].size())
    }

    @Test
    fun `a map without homes has no area`() {
        val found = open("/api/v1/homes/map")

        assertTrue(found["area"].isNull)
        assertEquals(0, found["total"].asInt())
    }

    @Test
    fun `homes at the same spot fit on the map`() {
        repeat(2) { home("Home $it") }

        assertEquals(2, open("/api/v1/homes/map")["groups"].values().single()["homes"].asInt())
    }

    @Test
    fun `the map reply stays small with many homes`() {
        repeat(400) {
            home("Home $it") {
                publicLatitude = 14.5 + it % 20 * 0.005
                publicLongitude = 121.0 + it / 20 * 0.005
            }
        }

        val found = map("west" to 121.0, "south" to 14.5, "east" to 121.1, "north" to 14.6)

        assertEquals(400, found["total"].asInt())
        assertTrue(found["homes"].size() + found["groups"].size() <= 81)
    }

    @Test
    fun `an area narrows the list and the prices`() {
        home("Inside")
        home("Outside") { publicLongitude = 123.9 }
        val area = arrayOf("west" to 121.0, "south" to 14.5, "east" to 121.1, "north" to 14.6)

        assertEquals(listOf("Inside"), titles(*area))
        assertEquals(1, open("/api/v1/homes", *area)["total"].asInt())
        assertEquals(1, open("/api/v1/homes/prices", *area)["steps"].values().sumOf { it["homes"].asInt() })
    }

    @Test
    fun `an impossible map area is refused`() {
        listOf(
            arrayOf("west" to 121, "south" to 15, "east" to 122, "north" to 14),
            arrayOf("west" to 122, "south" to 14, "east" to 121, "north" to 15),
            arrayOf("west" to 121, "south" to "NaN", "east" to 122, "north" to 15),
            arrayOf("west" to 121, "south" to 14, "east" to "Infinity", "north" to 15),
            arrayOf("west" to 121, "south" to 14, "east" to 181, "north" to 15),
            arrayOf("west" to 121, "south" to 14, "east" to 122),
        ).forEach { area ->
            listOf("/api/v1/homes", "/api/v1/homes/prices", "/api/v1/homes/map").forEach { refused(it, *area) }
        }
    }

    @Test
    fun `the directory has live homes and the cities they are in`() {
        ListingStatus.entries.filter { it != ListingStatus.PUBLISHED }
            .forEach {
                home(it.name) {
                    status = it.name
                    barangayCode = LAHUG
                }
            }
        val older = home("Makati") { publishedAt = now.minusDays(1) }
        val newer = home("Makati too")
        val manila = home("Malate") {
            publishedAt = now.minusDays(2)
            barangayCode = "1380610035"
        }

        val directory = open("/api/v1/homes/directory")

        assertEquals(listOf(newer, older, manila).map { "$it" }, directory["homes"].values().map { it.asString() })
        assertEquals(listOf("1380300000", "1380600000"), directory["cities"].values().map { it.asString() })
    }

    @Test
    fun `a home has everything a renter needs`() {
        val id = home("Corner flat")

        assertEquals(
            json.readTree(
                """
                {
                  "id": "$id",
                  "spot": "Poblacion, Makati",
                  "title": "Corner flat",
                  "description": "A quiet home.",
                  "houseRules": null,
                  "bedrooms": 0,
                  "bathrooms": 1,
                  "floorAreaSqm": 24,
                  "furnishing": "FURNISHED",
                  "petsAllowed": true,
                  "availableFrom": "2027-02-01",
                  "rentCentavos": 1500000,
                  "serviceFeeCentavos": 48000,
                  "monthlyTotalCentavos": 1548000,
                  "depositMonths": 2,
                  "advanceMonths": 1,
                  "landlordName": "Peña Residences",
                  "approximateLatitude": 14.556,
                  "approximateLongitude": 121.026,
                  "photos": []
                }
                """,
            ),
            open("/api/v1/homes/$id"),
        )
    }

    @Test
    fun `a paused home is gone`() {
        val homes = ListingStatus.entries.filter { it != ListingStatus.PUBLISHED }.map {
            home(it.name) {
                status =
                    it.name
            }
        }

        (homes + UUID.randomUUID()).forEach { id ->
            mockMvc.get("/api/v1/homes/$id").andExpect {
                status { isNotFound() }
                jsonPath("$.title") { value("This home is no longer available") }
            }
        }
    }

    @Test
    fun `exact address never leaves`() {
        val id = home("Corner flat") { adminNote = "secret-note" }

        val replies = listOf(
            text("/api/v1/homes"),
            text("/api/v1/homes/prices"),
            text("/api/v1/homes/directory"),
            text("/api/v1/homes/map", *wholeCountry),
            text("/api/v1/homes/$id"),
        )

        listOf("secret", "14.5543", "121.0239", "$landlord").forEach { secret ->
            replies.forEach { assertFalse(secret in it, "$secret is in $it") }
        }
    }

    @Test
    fun `wrong filters are refused`() {
        listOf(
            "bedrooms" to 3,
            "bedrooms" to -1,
            "bedrooms" to "many",
            "pets" to "maybe",
            "place" to "makati",
            "place" to "138030000\u0000",
            "minFloorArea" to -1,
            "availableBy" to "tomorrow",
            "maxMonthlyTotalCentavos" to -1,
            "maxMonthlyTotalCentavos" to Long.MAX_VALUE,
            "after" to "the-start",
        ).forEach { refused("/api/v1/homes", it) }
        refused("/api/v1/homes/the-first-one")
    }

    @Test
    fun `only reading is public`() {
        listOf("/api/v1/homes", "/api/v1/homes/${UUID.randomUUID()}").forEach {
            mockMvc.post(it).andExpect { status { isUnauthorized() } }
        }
    }

    private fun home(title: String, change: ListingRecord.() -> Unit = {}): UUID {
        val home = db.newRecord(LISTING).apply {
            id = UUID.randomUUID()
            landlordAccountId = landlord
            status = "PUBLISHED"
            this.title = title
            description = "A quiet home."
            barangayCode = "1380300020"
            streetAddress = "12 secret-street"
            latitude = 14.554391
            longitude = 121.023938
            publicLatitude = 14.556
            publicLongitude = 121.026
            rentCentavos = 1_500_000
            depositMonths = 2
            advanceMonths = 1
            bedrooms = 0
            bathrooms = 1
            floorAreaSqm = 24
            furnishing = "FURNISHED"
            petsAllowed = true
            availableFrom = LocalDate.of(2027, 2, 1)
            publishedAt = now
            change()
        }
        home.insert()
        return home.id!!
    }

    private fun photo(id: UUID, home: UUID, position: Int) {
        db.insertInto(LISTING_PHOTO)
            .set(LISTING_PHOTO.ID, id)
            .set(LISTING_PHOTO.LISTING_ID, home)
            .set(LISTING_PHOTO.POSITION, position)
            .set(LISTING_PHOTO.WIDTH, 1920)
            .set(LISTING_PHOTO.HEIGHT, 1280)
            .execute()
    }

    private fun landlordAccountOf(subject: String, email: String, name: String): UUID {
        customers.addPerson(subject, email)
        val reply = mockMvc.post("/api/v1/landlord-accounts") {
            signedInAs(subject)
            contentType = MediaType.APPLICATION_JSON
            content = """{"name": "$name", "kind": "PROPERTY_MANAGER"}"""
        }.andExpect { status { isCreated() } }.andReturn().response.contentAsByteArray
        return UUID.fromString(json.readTree(reply)["id"].asString())
    }

    private fun titles(vararg filters: Pair<String, Any>) =
        open("/api/v1/homes", *filters)["homes"].values().map { it["title"].asString() }

    private fun map(vararg filters: Pair<String, Any>) =
        open("/api/v1/homes/map", *(wholeCountry.toMap() + filters).toList().toTypedArray())

    private fun open(address: String, vararg params: Pair<String, Any>): JsonNode =
        json.readTree(text(address, *params))

    private fun text(address: String, vararg params: Pair<String, Any>): String = request(address, *params).andExpect {
        status { isOk() }
    }.andReturn().response.getContentAsString(Charsets.UTF_8)

    private fun refused(address: String, vararg params: Pair<String, Any>) {
        val reply = request(address, *params).andReturn().response
        assertEquals(400, reply.status, "$address ${params.toList()}")
        assertFalse("java" in reply.contentAsString || "kotlin" in reply.contentAsString, reply.contentAsString)
    }

    private fun request(address: String, vararg params: Pair<String, Any>) =
        mockMvc.get(address) { params.forEach { (name, value) -> param(name, "$value") } }

    private companion object {
        const val LAHUG = "0730600041"
    }
}
