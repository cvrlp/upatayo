package com.upatayo.listings.internal.reviews

import com.upatayo.listings.internal.addHome
import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.KEPT_PHOTO
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.landlord.LandlordTest
import com.upatayo.listings.internal.photos.PhotoCleanup
import com.upatayo.listings.internal.photos.smallPhoto
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.http.HttpMethod
import org.springframework.http.HttpMethod.DELETE
import org.springframework.http.HttpMethod.GET
import org.springframework.http.HttpMethod.POST
import org.springframework.http.HttpMethod.PUT
import org.springframework.http.MediaType
import org.springframework.mock.web.MockHttpServletResponse
import org.springframework.test.web.servlet.request
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping
import software.amazon.awssdk.services.s3.S3Client
import tools.jackson.databind.JsonNode
import tools.jackson.databind.node.ObjectNode
import java.time.OffsetDateTime
import java.util.UUID
import java.util.concurrent.CompletableFuture
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class HomeReviewControllerTest : LandlordTest() {

    @Autowired
    private lateinit var cleanup: PhotoCleanup

    @Autowired
    private lateinit var s3: S3Client

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private lateinit var mappings: RequestMappingHandlerMapping

    @BeforeEach
    fun addAdmins() {
        listOf(MIA, LEO).forEach { staff.addPerson(it, "$it@upatayo.test") }
    }

    @AfterEach
    fun forgetKeptPhotos() {
        db.deleteFrom(KEPT_PHOTO).execute()
    }

    @Test
    fun `waiting homes are listed from the oldest to the newest`() {
        val first = OffsetDateTime.parse("2027-01-01T08:00:00+08:00")
        val homes = (1..50).map { number ->
            db.addHome("Home $number") {
                status = "IN_REVIEW"
                submittedAt = first.plusMinutes(number / 2L)
                publishedAt = null
            }
        }
        db.addHome("Live")
        db.addHome("Draft") { status = "DRAFT" }
        val photo = addPhotos(homes.first(), count = 2).first()

        val pages = generateSequence(waiting()) { page ->
            page["next"].takeUnless { it.isNull }?.let { waiting(after = it.asString()) }
        }.toList()

        assertEquals(listOf(24, 24, 2), pages.map { it["homes"].size() })
        assertEquals(listOf(50, 50, 50), pages.map { it["total"].asInt() })
        val cards = pages.flatMap { it["homes"].values() }
        assertEquals(homes.toSet(), cards.map { it.id() }.toSet())
        assertEquals(cards.map { it.sentAt() }.sorted(), cards.map { it.sentAt() })
        val card = cards.first()
        assertEquals(homes.first(), card.id())
        assertEquals("Home 1", card["title"].asString())
        assertEquals("Poblacion, Makati", card["spot"].asString())
        assertEquals("$photo", card["photo"]["id"].asString())
        assertEquals(first.toInstant(), card.sentAt())
        assertTrue(card["isNew"].asBoolean())
    }

    @Test
    fun `a home waits again after a change`() {
        val home = waitingHome()
        val firstSent = waiting().cards().single().sentAt()

        act(home, "withdraw")
        assertEquals(0, waiting()["total"].asInt())

        act(home, "submit")
        val card = waiting().cards().single()
        assertTrue(card.sentAt() > firstSent)
        assertFalse(card["isNew"].asBoolean())
    }

    @Test
    fun `an admin sees everything about a home`() {
        val home = waitingHome()

        val opened = review(home)

        assertEquals(open(home), opened["home"])
        assertEquals("12 secret-street", opened["home"]["details"]["streetAddress"].asString())
        assertEquals(14.554391, opened["home"]["details"]["position"]["latitude"].asDouble())
        assertEquals(1, opened["revision"].asInt())
        assertEquals("Cruz Rentals", opened["landlordName"].asString())
        assertEquals(read(home).submittedAt!!.toInstant(), opened.sentAt())
        assertTrue(opened["lastApproved"].isNull)
        assertEquals(404, asAdmin(GET, "$ADMIN_HOMES/${UUID.randomUUID()}").status)
    }

    @Test
    fun `an approved home is found by renters`() {
        val home = waitingHome { publishedAt = null }
        assertFalse(isPublic(home))

        val reply = approve(home)

        assertEquals(200, reply.status)
        assertEquals("PUBLISHED", reply.body()["home"]["status"].asString())
        assertTrue(isPublic(home))
        assertNotNull(read(home).publishedAt)
        val found = send(GET, "/api/v1/homes", person = null).body()
        assertEquals(listOf(home), found.cards().map { it.id() })
        assertEquals(0, waiting()["total"].asInt())
    }

    @Test
    fun `a returned home shows the reason to its landlord`() {
        val home = waitingHome()

        val reply = giveBack(home, "  The kitchen is missing.\r\nPlease add a photo. ")

        assertEquals(200, reply.status)
        assertEquals("DRAFT", statusOf(home))
        assertEquals("The kitchen is missing.\nPlease add a photo.", open(home)["adminNote"].asString())

        act(home, "submit")
        assertTrue(open(home)["adminNote"].isNull)
    }

    @Test
    fun `an old version cannot be approved or returned`() {
        val home = waitingHome()
        act(home, "withdraw")
        rename(home, "Another title")
        act(home, "submit")

        listOf(approve(home, revision = 1), giveBack(home, revision = 1)).forEach { reply ->
            assertEquals(409, reply.status)
            assertEquals(
                "This home changed while you were looking at it. Open it again.",
                reply.body()["detail"].asString(),
            )
        }

        assertEquals("IN_REVIEW", statusOf(home))
        assertEquals(emptyList(), entriesOf(home))
        assertEquals(200, approve(home, revision = 2).status)
    }

    @Test
    fun `a review never mixes two versions`() {
        val home = waitingHome()
        val changes = CompletableFuture.runAsync {
            repeat(300) { number ->
                db.update(LISTING)
                    .set(LISTING.REVISION, number + 2)
                    .set(LISTING.TITLE, "Version ${number + 2}")
                    .where(LISTING.ID.eq(home))
                    .execute()
            }
        }

        while (!changes.isDone) {
            val opened = review(home)
            val revision = opened["revision"].asInt()
            if (revision > 1) assertEquals("Version $revision", opened["home"]["details"]["title"].asString())
        }
        changes.join()
    }

    @Test
    fun `only homes that wait can be decided`() {
        val home = liveHome()

        assertEquals(409, approve(home).status)
        assertEquals(409, giveBack(home).status)

        assertEquals("PUBLISHED", statusOf(home))
        assertEquals(emptyList(), entriesOf(home))
    }

    @Test
    fun `two admins at the same time`() {
        repeat(10) {
            val home = waitingHome()

            val replies = listOf(MIA, LEO)
                .map { admin -> CompletableFuture.supplyAsync { approve(home, admin = admin) } }
                .map { it.join().status }

            assertEquals(listOf(200, 409), replies.sorted())
            assertEquals(1, entriesOf(home).size)
        }
    }

    @Test
    fun `a removed home is hidden and its landlord learns why`() {
        val home = liveHome()
        val account = read(home).landlordAccountId

        val reply = remove(home, "These photos are from another website.")

        assertEquals(200, reply.status)
        assertEquals("REMOVED", reply.body()["home"]["status"].asString())
        assertFalse(isPublic(home))
        val opened = open(home)
        assertEquals("REMOVED", opened["status"].asString())
        assertEquals("These photos are from another website.", opened["adminNote"].asString())
        assertEquals(0, opened["photos"].size())
        val card = send(GET, "/api/v1/landlord-accounts/$account/homes").body().cards().single()
        assertEquals("REMOVED", card["status"].asString())
        assertTrue(card["photo"].isNull)
    }

    @Test
    fun `a landlord cannot bring back a home that an admin removed`() {
        val home = liveHome()
        val photo = open(home)["photos"][0].id()
        remove(home)

        listOf("submit", "withdraw", "pause", "resume", "mark-rented").forEach {
            assertEquals(409, act(home, it).status, it)
        }
        assertEquals(409, rename(home, "Another title").status)
        assertEquals(409, upload(home, smallPhoto).status)
        assertEquals(409, send(DELETE, "$HOMES/$home/photos/$photo").status)
        assertEquals(409, send(DELETE, "$HOMES/$home").status)
        assertEquals(409, remove(home).status)
        assertEquals("REMOVED", statusOf(home))
    }

    @Test
    fun `a home that its landlord removed stays gone after a return`() {
        val home = waitingHome()
        giveBack(home)

        assertEquals(204, send(DELETE, "$HOMES/$home").status)

        assertEquals(404, send(GET, "$HOMES/$home").status)
    }

    @Test
    fun `photos of a home that an admin removed are kept in private`() {
        val home = newDraft()
        val photo = upload(home, smallPhoto).body().id()
        val deleted = upload(home, smallPhoto).body().id()
        send(DELETE, "$HOMES/$home/photos/$deleted")

        remove(home)
        cleanup.run()

        assertEquals(listOf("$photo.jpg"), filesOf(photo))
        assertEquals(emptyList(), filesOf(deleted))
        assertEquals(mapOf(photo to home), db.selectFrom(KEPT_PHOTO).fetchMap({ it.id }, { it.listingId }))
    }

    @Test
    fun `the last approved version is kept to compare`() {
        val home = waitingHome()
        val approvedDetails = open(home)["details"]
        val photos = open(home)["photos"].values().map { it.id() }
        approve(home)
        assertEquals(approvedDetails, review(home)["lastApproved"]["details"])

        rename(home, "Another title")
        send(DELETE, "$HOMES/$home/photos/${photos.last()}")

        val opened = review(home)
        assertEquals("Another title", opened["home"]["details"]["title"].asString())
        assertEquals(2, opened["home"]["photos"].size())
        val approved = opened["lastApproved"]
        assertEquals(approvedDetails, approved["details"])
        assertEquals("Poblacion, Makati", approved["barangay"]["label"].asString())
        assertEquals(photos, approved["photoIds"].values().map { UUID.fromString(it.asString()) })

        addPhotos(home, count = 3, from = 2)
        act(home, "submit")
        approve(home, revision = 3)
        assertEquals("Another title", review(home)["lastApproved"]["details"]["title"].asString())
        assertEquals(5, review(home)["lastApproved"]["photoIds"].size())
    }

    @Test
    fun `every decision is recorded`() {
        val home = waitingHome()

        giveBack(home, "Please add a photo of the kitchen.")
        act(home, "submit")
        approve(home, admin = LEO)
        remove(home, "These photos are copied.")

        assertEquals(
            listOf(
                Triple(
                    idOf(MIA),
                    "HOME_RETURNED",
                    """{"reason": "Please add a photo of the kitchen.", "revision": "1"}""",
                ),
                Triple(idOf(LEO), "HOME_APPROVED", """{"revision": "1"}"""),
                Triple(idOf(MIA), "HOME_REMOVED", """{"reason": "These photos are copied.", "revision": "1"}"""),
            ),
            entriesOf(home),
        )
    }

    @Test
    fun `a reason has 10 to 1,000 characters`() {
        val home = waitingHome()

        listOf("", "Too short", "  short   ", "a".repeat(1_001)).forEach { reason ->
            listOf(giveBack(home, reason), remove(home, reason)).forEach { reply ->
                assertEquals(400, reply.status, reason)
                assertEquals(mapOf("reason" to "Write 10 to 1,000 characters."), reply.errors())
            }
        }
        assertEquals(400, giveBack(home, "Hidden \u0000 characters").status)
        assertEquals(400, asAdmin(POST, "$ADMIN_HOMES/$home/return", mapOf("revision" to 1)).status)
        assertEquals("IN_REVIEW", statusOf(home))

        assertEquals(200, giveBack(home, "a".repeat(1_000)).status)
    }

    @Test
    fun `a customer cannot review`() {
        val home = waitingHome()
        val addresses = mappings.handlerMethods.keys.flatMap { mapping ->
            mapping.patternValues
                .filter { it.startsWith("/api/v1/admin/home") }
                .map { mapping.methodsCondition.methods.single().asHttpMethod() to it.replace("{id}", "$home") }
        }
        assertEquals(5, addresses.size)

        addresses.forEach { (method, address) ->
            val decision = mapOf("revision" to 1, "reason" to REASON)
            assertEquals(403, send(method, address, decision).status, address)
            assertEquals(401, send(method, address, decision, person = null).status, address)
        }
        assertEquals("IN_REVIEW", statusOf(home))
    }

    private fun waitingHome(change: ListingRecord.() -> Unit = {}) = liveHome {
        status = "IN_REVIEW"
        change()
    }

    private fun waiting(after: String? = null) =
        asAdmin(GET, "/api/v1/admin/home-reviews" + after?.let { "?after=$it" }.orEmpty()).body()

    private fun review(home: UUID) = asAdmin(GET, "$ADMIN_HOMES/$home").body()

    private fun approve(home: UUID, revision: Int = 1, admin: String = MIA) =
        asAdmin(POST, "$ADMIN_HOMES/$home/approve", mapOf("revision" to revision), admin)

    private fun giveBack(home: UUID, reason: String = REASON, revision: Int = 1) =
        asAdmin(POST, "$ADMIN_HOMES/$home/return", mapOf("revision" to revision, "reason" to reason))

    private fun remove(home: UUID, reason: String = REASON) =
        asAdmin(POST, "$ADMIN_HOMES/$home/remove", mapOf("reason" to reason))

    private fun rename(home: UUID, title: String): MockHttpServletResponse {
        val details = open(home)["details"] as ObjectNode
        return send(PUT, "$HOMES/$home/details", details.put("title", title))
    }

    private fun asAdmin(
        method: HttpMethod,
        address: String,
        body: Any? = null,
        admin: String = MIA,
    ): MockHttpServletResponse = mockMvc.request(method, address) {
        signedInAsStaff(admin)
        body?.let {
            contentType = MediaType.APPLICATION_JSON
            content = json.writeValueAsString(it)
        }
    }.andReturn().response

    private fun idOf(admin: String) = asAdmin(GET, "/api/v1/admin/me", admin = admin).body().id()

    private fun entriesOf(home: UUID) = db.fetch(
        """
        select staff_id, action, details::text
        from audit.entry
        where subject_type = 'HOME' and subject_id = ?
        order by id
        """,
        home,
    ).map { Triple(it[0], it[1], it[2]) }

    private fun filesOf(photo: UUID) = listOf("test-photos", "test-full-size-photos").flatMap { bucket ->
        s3.listObjectsV2 { it.bucket(bucket).prefix("$photo") }.contents().map { it.key() }
    }

    private fun JsonNode.cards() = this["homes"].values().toList()

    private fun JsonNode.sentAt() = OffsetDateTime.parse(this["submittedAt"].asString()).toInstant()

    private companion object {
        const val ADMIN_HOMES = "/api/v1/admin/homes"
        const val MIA = "mia-checks-homes"
        const val LEO = "leo-checks-homes"
        const val REASON = "Please add a photo of the kitchen."
    }
}
