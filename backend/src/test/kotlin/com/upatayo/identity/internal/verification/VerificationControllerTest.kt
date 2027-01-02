package com.upatayo.identity.internal.verification

import com.upatayo.JsonApiTest
import com.upatayo.platform.CAMERA
import com.upatayo.platform.smallPhoto
import com.upatayo.platform.withCameraDetails
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.http.HttpMethod.DELETE
import org.springframework.http.HttpMethod.GET
import org.springframework.http.HttpMethod.POST
import org.springframework.mock.web.MockHttpServletResponse
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping
import tools.jackson.databind.JsonNode
import java.time.OffsetDateTime
import java.util.UUID
import java.util.concurrent.CompletableFuture
import javax.imageio.ImageIO
import kotlin.test.assertContains
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class VerificationControllerTest : JsonApiTest() {

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private lateinit var mappings: RequestMappingHandlerMapping

    @BeforeEach
    fun startWithoutVerifications() {
        db.execute("delete from identity.verification")
    }

    @Test
    fun `a landlord sends an ID and an admin approves it`() {
        val account = newAccount()
        assertEquals("NOT_SENT", verificationOf(account)["status"].asString())

        val front = add(account).also { assertEquals(201, it.status) }.body()
        val back = add(account, pdf).body()
        assertEquals(listOf("PHOTO", "PDF"), listOf(front, back).map { it["type"].asString() })
        assertEquals(listOf(front, back), verificationOf(account)["documents"].values().toList())
        assertEquals("NOT_SENT", verificationOf(account)["status"].asString())

        val sent = submit(account)
        assertEquals(200, sent.status)
        assertEquals("WAITING", sent.body()["status"].asString())

        val approved = approve(account)
        assertEquals(200, approved.status)
        assertEquals("VERIFIED", approved.body()["verification"]["status"].asString())
        assertEquals("VERIFIED", verificationOf(account)["status"].asString())
    }

    @Test
    fun `only the owner can send an ID`() {
        val account = newAccount()
        val document = add(account).body().id()
        val changes = listOf<(String?) -> Int>(
            { add(account, person = it).status },
            { send(DELETE, "${address(account)}/documents/$document", person = it).status },
            { submit(account, person = it).status },
        )

        assertEquals(listOf(404, 404, 404), changes.map { it(BEN) })
        assertEquals(listOf(401, 401, 401), changes.map { it(null) })
        assertEquals(404, send(GET, address(account), person = BEN).status)

        addToTeam(BEN, account)
        assertEquals(listOf(403, 403, 403), changes.map { it(BEN) })
        assertEquals(200, send(GET, address(account), person = BEN).status)
        assertEquals("NOT_SENT", verificationOf(account)["status"].asString())
        assertEquals(1, verificationOf(account)["documents"].size())
    }

    @Test
    fun `an ID needs a file`() {
        val account = newAccount()

        val reply = submit(account)

        assertEquals(400, reply.status)
        assertEquals(mapOf("documents" to "Add a photo of your ID."), reply.errors())
    }

    @Test
    fun `an ID has at most two files`() {
        val account = newAccount()
        add(account)

        val replies = List(3) { CompletableFuture.supplyAsync { add(account) } }.map { it.join() }

        assertEquals(listOf(201, 409, 409), replies.map { it.status }.sorted())
        assertEquals(2, verificationOf(account)["documents"].size())
        val detail = replies.first { it.status == 409 }.body()["detail"].asString()
        assertEquals("You can add up to 2 files. Delete one first.", detail)
    }

    @Test
    fun `a file can be deleted before it is sent`() {
        val account = newAccount()
        val document = add(account).body().id()
        val other = add(newAccount()).body().id()

        assertEquals(404, send(DELETE, "${address(account)}/documents/$other").status)
        assertEquals(204, send(DELETE, "${address(account)}/documents/$document").status)
        assertEquals(404, send(DELETE, "${address(account)}/documents/$document").status)

        assertEquals(0, verificationOf(account)["documents"].size())
        assertEquals(400, submit(account).status)
    }

    @Test
    fun `files are locked after they are sent`() {
        val account = waitingLandlord()
        val document = verificationOf(account)["documents"][0].id()
        val changes = listOf(
            { add(account).status },
            { send(DELETE, "${address(account)}/documents/$document").status },
            { submit(account).status },
        )

        assertEquals(listOf(409, 409, 409), changes.map { it() })
        approve(account)
        assertEquals(listOf(409, 409, 409), changes.map { it() })
        assertEquals(1, verificationOf(account)["documents"].size())
    }

    @Test
    fun `a returned ID can be replaced and sent again`() {
        val account = waitingLandlord()
        val blurred = verificationOf(account)["documents"][0].id()

        val reply = giveBack(account, "  The photo is not sharp.\r\nPlease take it again. ")

        assertEquals(200, reply.status)
        val returned = verificationOf(account)
        assertEquals("RETURNED", returned["status"].asString())
        assertEquals("The photo is not sharp.\nPlease take it again.", returned["reason"].asString())

        send(DELETE, "${address(account)}/documents/$blurred")
        val sharp = add(account).body().id()
        val sentAgain = submit(account).body()
        assertEquals("WAITING", sentAgain["status"].asString())
        assertTrue(sentAgain["reason"].isNull)
        assertEquals(listOf(sharp), sentAgain["documents"].values().map { it.id() })
        assertEquals(200, approve(account, revision = 2).status)
    }

    @Test
    fun `an ID that was replaced meanwhile cannot be decided`() {
        val account = waitingLandlord()
        giveBack(account, admin = LEO)
        submit(account)

        listOf(approve(account, revision = 1), giveBack(account, revision = 1)).forEach { reply ->
            assertEquals(409, reply.status)
            assertEquals(
                "This landlord sent another ID while you were looking. Open the page again.",
                reply.body()["detail"].asString(),
            )
        }
        assertEquals("WAITING", verificationOf(account)["status"].asString())
    }

    @Test
    fun `two admins at the same time`() {
        repeat(10) {
            val account = waitingLandlord()

            val replies = listOf(MIA, LEO)
                .map { admin -> CompletableFuture.supplyAsync { approve(account, admin = admin) } }
                .map { it.join().status }

            assertEquals(listOf(200, 409), replies.sorted())
            assertEquals(1, entriesOf("LANDLORD", account).size)
        }
    }

    @Test
    fun `an approval can be taken back`() {
        val account = waitingLandlord()
        approve(account)

        assertEquals(409, approve(account).status)
        assertEquals(200, giveBack(account).status)
        assertEquals(409, giveBack(account).status)
        assertEquals(409, approve(account).status)

        assertEquals("RETURNED", verificationOf(account)["status"].asString())
    }

    @Test
    fun `an ID that was never sent cannot be decided`() {
        val account = newAccount()
        add(account)

        assertEquals(409, approve(account).status)
        assertEquals(409, giveBack(account).status)
        assertEquals(404, approve(UUID.randomUUID()).status)
        assertEquals(404, asAdmin(GET, "$LANDLORDS/${UUID.randomUUID()}").status)
    }

    @Test
    fun `waiting landlords are listed from the oldest to the newest`() {
        val first = OffsetDateTime.parse("2027-01-01T08:00:00+08:00")
        val accounts = (1..50).map { number ->
            newAccount().also { wait(it, since = first.plusMinutes(number / 2L)) }
        }
        newAccount()
        approve(waitingLandlord())

        val pages = generateSequence(waiting()) { page ->
            page["next"].takeUnless { it.isNull }?.let { waiting(after = it.asString()) }
        }.toList()

        assertEquals(listOf(24, 24, 2), pages.map { it["landlords"].size() })
        assertEquals(listOf(50, 50, 50), pages.map { it["total"].asInt() })
        val cards = pages.flatMap { it["landlords"].values() }
        assertEquals(accounts.toSet(), cards.map { it.id() }.toSet())
        assertEquals(cards.map { it.sentAt() }.sorted(), cards.map { it.sentAt() })
        assertEquals("Cruz Rentals", cards.first()["name"].asString())
        assertEquals("INDIVIDUAL", cards.first()["kind"].asString())
        assertEquals(first.toInstant(), cards.first().sentAt())
    }

    @Test
    fun `an admin sees who the landlord is`() {
        val account = waitingLandlord()
        addToTeam(BEN, account)

        val landlord = asAdmin(GET, "$LANDLORDS/$account").body()

        assertEquals(account, landlord.id())
        assertEquals("Cruz Rentals", landlord["name"].asString())
        assertEquals("INDIVIDUAL", landlord["kind"].asString())
        assertEquals(listOf("$ANA@upatayo.test"), landlord["ownerEmails"].values().map { it.asString() })
        assertEquals(verificationOf(account), landlord["verification"])
        assertEquals(1, landlord["verification"]["revision"].asInt())
    }

    @Test
    fun `an admin opens a photo without its position`() {
        val account = newAccount()
        val photo = add(account, smallPhoto.withCameraDetails(orientation = 6)).body().id()

        val opened = openDocument(account, photo)

        assertEquals(200, opened.status)
        assertEquals("image/jpeg", opened.contentType)
        assertEquals("nosniff", opened.getHeader("X-Content-Type-Options"))
        assertContains(opened.getHeader("Cache-Control")!!, "no-store")
        assertFalse(CAMERA in opened.contentAsByteArray.toString(Charsets.ISO_8859_1))
        val picture = ImageIO.read(opened.contentAsByteArray.inputStream())
        assertEquals(640 to 900, picture.width to picture.height)
    }

    @Test
    fun `a PDF is downloaded and never shown in the page`() {
        val account = newAccount()
        val document = add(account, pdf).body().id()

        val opened = openDocument(account, document)

        assertEquals("application/pdf", opened.contentType)
        assertEquals("attachment; filename=\"$document.pdf\"", opened.getHeader("Content-Disposition"))
        assertEquals("sandbox", opened.getHeader("Content-Security-Policy"))
        assertContentEquals(pdf, opened.contentAsByteArray)
    }

    @Test
    fun `other kinds of files are refused`() {
        val account = newAccount()
        val page = "<html>%PDF-1.7<script>alert(1)</script></html>".toByteArray()

        listOf(page, ByteArray(0), "%PD".toByteArray()).forEach { file ->
            val reply = add(account, file)
            assertEquals(400, reply.status)
            assertEquals("Use a JPEG or PNG photo, or a PDF.", reply.body()["detail"].asString())
        }
        assertEquals(0, verificationOf(account)["documents"].size())
    }

    @Test
    fun `every opening and every decision is recorded`() {
        val account = waitingLandlord()
        val document = verificationOf(account)["documents"][0].id()
        val other = waitingLandlord()

        repeat(2) { openDocument(account, document, admin = LEO) }
        assertEquals(404, openDocument(other, document).status)
        giveBack(account, "The photo is not sharp.")
        submit(account)
        approve(account, revision = 2)

        val opened = Triple(idOf(LEO), "DOCUMENT_OPENED", """{"document": "$document"}""")
        assertEquals(
            listOf(
                opened,
                opened,
                Triple(
                    idOf(MIA),
                    "LANDLORD_RETURNED",
                    """{"reason": "The photo is not sharp.", "revision": "1"}""",
                ),
                Triple(idOf(MIA), "LANDLORD_APPROVED", """{"revision": "2"}"""),
            ),
            entriesOf("LANDLORD", account),
        )
        assertEquals(emptyList(), entriesOf("LANDLORD", other))
    }

    @Test
    fun `a reason has 10 to 1,000 characters`() {
        val account = waitingLandlord()

        listOf("", "Too short", "  short   ", "a".repeat(1_001)).forEach { reason ->
            val reply = giveBack(account, reason)
            assertEquals(400, reply.status, reason)
            assertEquals(mapOf("reason" to "Write 10 to 1,000 characters."), reply.errors())
        }
        assertEquals(400, giveBack(account, "Hidden \u0000 characters").status)

        assertEquals(200, giveBack(account, "a".repeat(1_000)).status)
    }

    @Test
    fun `nobody outside the team can see or decide`() {
        val account = waitingLandlord()
        val document = verificationOf(account)["documents"][0].id()
        val addresses = mappings.handlerMethods.keys.flatMap { mapping ->
            mapping.patternValues
                .filter { it.startsWith("/api/v1/admin/landlord") }
                .map { mapping.methodsCondition.methods.single().asHttpMethod() to it }
        }
        assertEquals(5, addresses.size)

        addresses.forEach { (method, pattern) ->
            val address = pattern.replace("{id}", "$account").replace("{documentId}", "$document")
            val decision = mapOf("revision" to 1, "reason" to REASON)
            assertEquals(403, send(method, address, decision).status, address)
            assertEquals(401, send(method, address, decision, person = null).status, address)
        }
        assertEquals("WAITING", verificationOf(account)["status"].asString())
    }

    @Test
    fun `a landlord cannot open the files again`() {
        val account = waitingLandlord()
        val document = verificationOf(account)["documents"][0].id()

        assertEquals(405, send(GET, "${address(account)}/documents/$document").status)
    }

    private fun waitingLandlord(): UUID = newAccount().also {
        add(it)
        submit(it)
    }

    private fun wait(account: UUID, since: OffsetDateTime) {
        db.execute(
            "insert into identity.verification (landlord_account_id, status, sent_at) values (?, 'WAITING', ?::timestamptz)",
            account,
            "$since",
        )
    }

    private fun addToTeam(person: String, account: UUID) {
        val id = send(GET, "/api/v1/me", person = person).body().id()
        db.execute(
            "insert into identity.landlord_member (landlord_account_id, user_id, role) values (?, ?, 'MEMBER')",
            account,
            id,
        )
    }

    private fun address(account: UUID) = "/api/v1/landlord-accounts/$account/verification"

    private fun verificationOf(account: UUID): JsonNode = send(GET, address(account)).body()

    private fun add(account: UUID, file: ByteArray = smallPhoto, person: String? = ANA) =
        sendFile("${address(account)}/documents", file, person)

    private fun submit(account: UUID, person: String? = ANA) = send(POST, "${address(account)}/submit", person = person)

    private fun waiting(after: String? = null) =
        asAdmin(GET, "/api/v1/admin/landlord-reviews" + after?.let { "?after=$it" }.orEmpty()).body()

    private fun approve(account: UUID, revision: Int = 1, admin: String = MIA) =
        asAdmin(POST, "$LANDLORDS/$account/approve", mapOf("revision" to revision), admin)

    private fun giveBack(
        account: UUID,
        reason: String = REASON,
        revision: Int = 1,
        admin: String = MIA,
    ): MockHttpServletResponse =
        asAdmin(POST, "$LANDLORDS/$account/return", mapOf("revision" to revision, "reason" to reason), admin)

    private fun openDocument(account: UUID, document: UUID, admin: String = MIA) =
        asAdmin(GET, "$LANDLORDS/$account/documents/$document", admin = admin)

    private fun JsonNode.sentAt() = OffsetDateTime.parse(this["sentAt"].asString()).toInstant()

    private companion object {
        const val LANDLORDS = "/api/v1/admin/landlords"
        const val REASON = "Please take a sharper photo."
        val pdf = "%PDF-1.7\nA made-up file.".toByteArray()
    }
}
