package com.upatayo.listings.internal.landlord

import com.upatayo.listings.internal.addHome
import com.upatayo.platform.smallPhoto
import org.junit.jupiter.api.Test
import org.springframework.http.HttpMethod.DELETE
import org.springframework.http.HttpMethod.GET
import org.springframework.http.HttpMethod.POST
import org.springframework.http.HttpMethod.PUT
import org.springframework.mock.web.MockHttpServletResponse
import tools.jackson.databind.JsonNode
import tools.jackson.databind.node.ObjectNode
import java.time.LocalDate
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class LandlordHomeControllerTest : LandlordTest() {

    private val makati = mapOf("latitude" to 14.554391, "longitude" to 121.023938)

    private val details = mapOf(
        "title" to "Bright studio near Ayala",
        "description" to "A quiet studio.\nWith a balcony.",
        "houseRules" to "No smoking.",
        "barangayCode" to "1380300020",
        "streetAddress" to "12 Peña Street",
        "position" to makati,
        "bedrooms" to 0,
        "bathrooms" to 1,
        "floorAreaSqm" to 24,
        "furnishing" to "FURNISHED",
    )

    private val terms = mapOf(
        "rentCentavos" to 1_500_000,
        "depositMonths" to 2,
        "advanceMonths" to 1,
        "availableFrom" to "2027-02-01",
        "petsAllowed" to false,
    )

    @Test
    fun `a new home is an empty draft`() {
        val account = newAccount()

        val reply = send(POST, "/api/v1/landlord-accounts/$account/homes")

        assertEquals(201, reply.status)
        val home = reply.body()
        assertEquals("DRAFT", home["status"].asString())
        assertEquals("$account", home["landlordAccountId"].asString())
        assertTrue(home["details"].values().all { it.isNull })
        assertTrue(home["terms"].values().all { it.isNull })
        assertEquals(0, home["photos"].size())
        assertEquals(home, open(home.id()))
    }

    @Test
    fun `a half-finished draft can be saved`() {
        val home = newDraft()

        assertEquals(200, saveDetails(home, mapOf("title" to "Bright studio")).status)
        assertEquals(200, saveTerms(home, mapOf("petsAllowed" to true)).status)

        assertEquals("Bright studio", open(home)["details"]["title"].asString())
        assertEquals(true, open(home)["terms"]["petsAllowed"].asBoolean())
        assertTrue(open(home)["details"]["bedrooms"].isNull)
    }

    @Test
    fun `everything is kept as it was written`() {
        val home = newDraft()

        val reply = saveDetails(home, details).body()
        saveTerms(home, terms)

        assertEquals(json.valueToTree<JsonNode>(details), reply["details"])
        assertEquals(json.valueToTree<JsonNode>(terms), open(home)["terms"])
        assertEquals("Poblacion, Makati", reply["barangay"]["label"].asString())
        assertEquals(320, reply["serviceFeeBasisPoints"].asInt())
    }

    @Test
    fun `the city of the chosen barangay is known`() {
        val home = newDraft()
        assertTrue(open(home)["city"].isNull)

        mapOf(
            "1380300020" to ("1380300000" to "Makati, Metro Manila"),
            "1380606001" to ("1380606000" to "Sampaloc, Manila"),
        ).forEach { (barangay, city) ->
            val reply = saveDetails(home, mapOf("barangayCode" to barangay)).body()
            assertEquals(city, reply["city"]["code"].asString() to reply["city"]["label"].asString())
            assertEquals(barangay, reply["barangay"]["code"].asString())
        }
    }

    @Test
    fun `outer spaces and Windows line breaks are removed`() {
        val home = newDraft()

        saveDetails(home, mapOf("title" to "  Studio ", "description" to "One\r\nTwo\n", "houseRules" to " \n "))

        val saved = open(home)["details"]
        assertEquals("Studio", saved["title"].asString())
        assertEquals("One\nTwo", saved["description"].asString())
        assertTrue(saved["houseRules"].isNull)
    }

    @Test
    fun `details that are not possible are refused`() {
        val home = newDraft()

        mapOf(
            "title" to "a".repeat(81),
            "description" to "a".repeat(4001),
            "houseRules" to "a".repeat(2001),
            "streetAddress" to "12 Example\nStreet",
            "barangayCode" to "1380300000",
            "bedrooms" to 11,
            "bathrooms" to 0,
            "floorAreaSqm" to 4,
        ).forEach { (field, value) ->
            val reply = saveDetails(home, details + (field to value))
            assertEquals(400, reply.status, field)
            assertEquals(setOf(field), reply.errors().keys)
        }
        listOf("1380300999", "\u0000", "").forEach {
            assertEquals(400, saveDetails(home, details + ("barangayCode" to it)).status)
        }
        assertEquals(400, saveDetails(home, details + ("description" to "a\u0000b")).status)
        assertEquals(400, saveDetails(home, details + ("bedrooms" to 1.5)).status)
        assertTrue(open(home)["details"]["title"].isNull)
    }

    @Test
    fun `position must be in the Philippines`() {
        val home = newDraft()

        listOf(35.68 to 139.69, 14.55 to 12.1, "NaN" to 121.02).forEach { (latitude, longitude) ->
            val position = mapOf("latitude" to latitude, "longitude" to longitude)
            val reply = saveDetails(home, details + ("position" to position))
            assertEquals(400, reply.status, "$position")
            assertEquals(setOf("Choose a point in the Philippines."), reply.errors().values.toSet())
        }
        assertEquals(400, saveDetails(home, details + ("position" to mapOf("latitude" to 14.55))).status)
    }

    @Test
    fun `terms that are not possible are refused`() {
        val home = newDraft()

        mapOf(
            "rentCentavos" to 99_999,
            "depositMonths" to 13,
            "advanceMonths" to -1,
            "availableFrom" to LocalDate.now().plusYears(2),
        ).forEach { (field, value) ->
            val reply = saveTerms(home, terms + (field to value))
            assertEquals(400, reply.status, field)
            assertEquals(setOf(field), reply.errors().keys)
        }
        assertEquals(400, saveTerms(home, terms + ("rentCentavos" to 100_000_001)).status)
        assertEquals(400, saveTerms(home, terms + ("rentCentavos" to 1_500_000.5)).status)
        assertEquals(400, saveTerms(home, terms + ("availableFrom" to "1990-01-01")).status)
        assertTrue(open(home)["terms"]["rentCentavos"].isNull)
    }

    @Test
    fun `submit lists everything that is missing`() {
        val home = newDraft()

        val reply = act(home, "submit")

        assertEquals(400, reply.status)
        assertEquals("This home is not finished", reply.body()["title"].asString())
        assertEquals(
            mapOf(
                "title" to "Enter a title.",
                "description" to "Describe the home.",
                "barangayCode" to "Choose a barangay.",
                "streetAddress" to "Enter the street address.",
                "position" to "Place the pin on the map.",
                "bedrooms" to "Choose the number of bedrooms.",
                "bathrooms" to "Choose the number of bathrooms.",
                "floorAreaSqm" to "Enter the floor area.",
                "furnishing" to "Choose what furniture is included.",
                "rentCentavos" to "Enter the monthly rent.",
                "depositMonths" to "Choose the security deposit.",
                "advanceMonths" to "Choose the advance rent.",
                "availableFrom" to "Choose a move-in date.",
                "petsAllowed" to "Choose if pets are allowed.",
                "photos" to "Add at least 3 photos.",
                "proof" to "Add proof that you may rent this home out.",
                "identity" to "We need your ID first.",
            ),
            reply.errors(),
        )
        assertEquals("DRAFT", statusOf(home))
    }

    @Test
    fun `a finished home goes to review and back`() {
        val home = newDraft()
        saveDetails(home, details - "houseRules")
        saveTerms(home, terms)
        setIdentity(read(home).landlordAccountId, "WAITING")
        addProof(home)
        addPhotos(home, count = 2)
        assertEquals(setOf("photos"), act(home, "submit").errors().keys)
        assertEquals(201, upload(home, smallPhoto).status)

        assertEquals("IN_REVIEW", act(home, "submit").body()["status"].asString())
        assertEquals(409, act(home, "submit").status)
        assertFalse(isPublic(home))

        assertEquals("DRAFT", act(home, "withdraw").body()["status"].asString())
    }

    @Test
    fun `a home is sent only while we have the ID of its landlord`() {
        listOf("NOT_SENT" to 400, "WAITING" to 200, "VERIFIED" to 200, "RETURNED" to 400).forEach { (state, status) ->
            val home = liveHome { this.status = "DRAFT" }
            addProof(home)
            setIdentity(read(home).landlordAccountId, state)

            val reply = act(home, "submit")

            assertEquals(status, reply.status, state)
            if (status == 400) assertEquals(mapOf("identity" to "We need your ID first."), reply.errors())
        }
    }

    @Test
    fun `an address needs proof until it is approved`() {
        val home = liveHome { status = "DRAFT" }
        assertEquals(setOf("proof"), act(home, "submit").errors().keys)
        addProof(home)
        assertEquals(200, act(home, "submit").status)
        asAdmin(POST, "/api/v1/admin/homes/$home/approve", mapOf("revision" to 1))
        db.execute("update documents.document set delete_after = now() where owner_id = ?", home)

        saveDetails(home, detailsOf(home).put("title", "Sunny corner flat"))
        assertEquals(200, act(home, "submit").status)
        act(home, "withdraw")

        saveDetails(home, detailsOf(home).put("streetAddress", "14 Example Street"))
        assertEquals(setOf("proof"), act(home, "submit").errors().keys)

        saveDetails(home, detailsOf(home).put("streetAddress", "12 secret-street").put("barangayCode", "1380300023"))
        assertEquals(setOf("proof"), act(home, "submit").errors().keys)
        addProof(home)
        assertEquals(200, act(home, "submit").status)
    }

    @Test
    fun `a home in review is locked`() {
        val home = liveHome { status = "IN_REVIEW" }
        val before = open(home)

        assertEquals(409, saveDetails(home, details).status)
        assertEquals(409, saveDetails(home, before["details"]).status)
        assertEquals(409, saveTerms(home, terms).status)
        assertEquals(before, open(home))
    }

    @Test
    fun `new rent shows at once`() {
        val home = liveHome()

        assertEquals(200, saveTerms(home, terms + ("rentCentavos" to 2_000_000)).status)

        assertEquals("PUBLISHED", statusOf(home))
        val shown = send(GET, "/api/v1/homes/$home", person = null).body()
        assertEquals(2_000_000, shown["rentCentavos"].asLong())
        assertEquals(1, read(home).revision)
    }

    @Test
    fun `a live home cannot lose its terms`() {
        listOf("PUBLISHED", "PAUSED", "RENTED").forEach { state ->
            val home = liveHome { status = state }

            val reply = saveTerms(home, mapOf("petsAllowed" to true))

            assertEquals(400, reply.status, state)
            assertEquals(
                setOf("rentCentavos", "depositMonths", "advanceMonths", "availableFrom"),
                reply.errors().keys,
            )
            assertEquals(1_500_000, read(home).rentCentavos)
        }
    }

    @Test
    fun `new text hides a live home`() {
        listOf("PUBLISHED", "PAUSED", "RENTED").forEach { state ->
            val home = liveHome { status = state }

            val reply = saveDetails(home, detailsOf(home).put("title", "Sunny corner flat"))

            assertEquals("DRAFT", reply.body()["status"].asString(), state)
            assertEquals(2, read(home).revision)
            assertFalse(isPublic(home))
        }
    }

    @Test
    fun `saving the same text changes nothing`() {
        val home = liveHome()

        assertEquals(200, saveDetails(home, detailsOf(home)).status)
        assertEquals(200, saveDetails(home, detailsOf(home).put("title", " Corner flat ")).status)

        assertEquals("PUBLISHED", statusOf(home))
        assertEquals(1, read(home).revision)
        assertTrue(isPublic(home))
    }

    @Test
    fun `a moved pin moves the area that renters see`() {
        val home = liveHome()
        val before = read(home).publicLatitude

        saveDetails(home, detailsOf(home).put("streetAddress", "14 Example Street"))
        assertEquals(before, read(home).publicLatitude)

        saveDetails(home, details + ("position" to mapOf("latitude" to 10.293, "longitude" to 123.902)))
        assertEquals(10.293, read(home).latitude)
        assertNotEquals(before, read(home).publicLatitude)

        saveDetails(home, details - "position")
        assertEquals(null, read(home).latitude)
        assertEquals(null, read(home).publicLatitude)
    }

    @Test
    fun `a live home can be paused, rented and opened again`() {
        val home = liveHome()

        listOf("pause" to "PAUSED", "mark-rented" to "RENTED", "resume" to "PUBLISHED").forEach { (action, status) ->
            val reply = act(home, action)
            assertEquals(200, reply.status, action)
            assertEquals(status, reply.body()["status"].asString())
            assertEquals(status == "PUBLISHED", isPublic(home))
        }
        assertEquals(409, act(home, "resume").status)
        assertEquals(409, act(home, "submit").status)
        assertEquals(1, read(home).revision)
    }

    @Test
    fun `the reason for a return is shown until the next submit`() {
        val home = liveHome {
            status = "DRAFT"
            adminNote = "Add a photo of the kitchen."
        }
        addProof(home)
        assertEquals("Add a photo of the kitchen.", open(home)["adminNote"].asString())

        act(home, "submit")

        assertTrue(open(home)["adminNote"].isNull)
    }

    @Test
    fun `a removed home is gone`() {
        val home = liveHome()
        val account = read(home).landlordAccountId

        assertEquals(204, send(DELETE, "$HOMES/$home").status)

        assertEquals("REMOVED", read(home).status)
        assertFalse(isPublic(home))
        assertEquals(404, send(GET, "$HOMES/$home").status)
        assertEquals(404, send(DELETE, "$HOMES/$home").status)
        assertEquals(404, act(home, "submit").status)
        assertEquals(0, send(GET, "/api/v1/landlord-accounts/$account/homes").body()["homes"].size())
    }

    @Test
    fun `an account lists its homes page by page`() {
        val account = newAccount()
        val homes = (1..50).map { number -> db.addHome("Home $number") { landlordAccountId = account } }
        db.addHome("Removed") {
            landlordAccountId = account
            status = "REMOVED"
        }
        db.addHome("Somebody else's")
        val photo = addPhotos(homes.first(), count = 2).first()

        val pages = generateSequence(pageOf(account)) { page ->
            page["next"].takeUnless { it.isNull }?.let { pageOf(account, after = it.asString()) }
        }.toList()

        assertEquals(listOf(24, 24, 2), pages.map { it["homes"].size() })
        val cards = pages.flatMap { it["homes"].values() }
        assertEquals(homes.sortedByDescending { "$it" }, cards.map { it.id() })
        val card = cards.single { it.id() == homes.first() }
        assertEquals("Home 1", card["title"].asString())
        assertEquals("PUBLISHED", card["status"].asString())
        assertEquals("Poblacion, Makati", card["spot"].asString())
        assertEquals(1_500_000, card["rentCentavos"].asLong())
        assertEquals("$photo", card["photo"]["id"].asString())
    }

    @Test
    fun `an unfinished home can be listed`() {
        val account = newAccount()
        send(POST, "/api/v1/landlord-accounts/$account/homes")

        val card = pageOf(account)["homes"].values().single()

        assertEquals("DRAFT", card["status"].asString())
        assertTrue(listOf("title", "spot", "rentCentavos", "photo").all { card[it].isNull })
    }

    private fun pageOf(account: UUID, after: String? = null): JsonNode =
        send(GET, "/api/v1/landlord-accounts/$account/homes" + after?.let { "?after=$it" }.orEmpty()).body()

    private fun detailsOf(home: UUID) = open(home)["details"] as ObjectNode

    private fun saveDetails(home: UUID, details: Any) = save(home, "details", details)

    private fun saveTerms(home: UUID, terms: Any) = save(home, "terms", terms)

    private fun save(home: UUID, part: String, body: Any): MockHttpServletResponse =
        send(PUT, "$HOMES/$home/$part", body)
}
