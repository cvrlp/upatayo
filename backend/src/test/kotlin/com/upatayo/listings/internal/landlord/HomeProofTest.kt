package com.upatayo.listings.internal.landlord

import com.upatayo.platform.smallPhoto
import org.junit.jupiter.api.Test
import org.springframework.http.HttpMethod.DELETE
import org.springframework.http.HttpMethod.GET
import org.springframework.http.HttpMethod.POST
import java.util.UUID
import java.util.concurrent.CompletableFuture
import kotlin.test.assertEquals

class HomeProofTest : LandlordTest() {

    @Test
    fun `proof can be added and deleted until the home is sent`() {
        val home = newDraft()

        val added = listOf(smallPhoto, pdf).map {
            add(home, it).also { reply -> assertEquals(201, reply.status) }.body()
        }
        assertEquals(listOf("PHOTO", "PDF"), added.map { it["type"].asString() })
        assertEquals(added, open(home)["proof"].values().toList())

        assertEquals(204, delete(home, added.first().id()))
        assertEquals(404, delete(home, added.first().id()))
        assertEquals(listOf(added.last().id()), proofOf(home))
    }

    @Test
    fun `proof is locked while a home waits or is live`() {
        listOf("IN_REVIEW", "PUBLISHED", "PAUSED", "RENTED").forEach { state ->
            val home = draftWithPhotos()
            val document = add(home).body().id()
            setState(home, state)

            assertEquals(409, add(home).status, state)
            assertEquals(409, delete(home, document), state)
            assertEquals(listOf(document), proofOf(home))
            assertEquals(state, statusOf(home))
        }
    }

    @Test
    fun `an admin cannot approve proof that was replaced meanwhile`() {
        val home = draftWithPhotos()
        val document = add(home).body().id()
        act(home, "submit")
        val seen = asAdmin(GET, "$ADMIN_HOMES/$home").body()["revision"].asInt()

        act(home, "withdraw")
        delete(home, document)
        add(home)
        act(home, "submit")

        val decision = mapOf("revision" to seen)
        assertEquals(409, asAdmin(POST, "$ADMIN_HOMES/$home/approve", decision).status)
    }

    @Test
    fun `a home has at most ten files as proof`() {
        val home = newDraft()
        repeat(9) { add(home, pdf) }

        val replies = List(2) { CompletableFuture.supplyAsync { add(home, pdf) } }.map { it.join().status }

        assertEquals(listOf(201, 409), replies.sorted())
        assertEquals(10, proofOf(home).size)
    }

    @Test
    fun `a document of another home cannot be deleted or opened`() {
        val home = newDraft()
        val other = newDraft()
        val document = add(other).body().id()

        assertEquals(404, delete(home, document))
        assertEquals(404, asAdmin(GET, "$ADMIN_HOMES/$home/proof/$document").status)

        assertEquals(listOf(document), proofOf(other))
    }

    @Test
    fun `every opening by an admin is recorded`() {
        val home = newDraft()
        val document = add(home).body().id()

        val opened = asAdmin(GET, "$ADMIN_HOMES/$home/proof/$document", admin = LEO)

        assertEquals(200, opened.status)
        assertEquals("image/jpeg", opened.contentType)
        assertEquals(
            listOf<Triple<Any?, Any?, Any?>>(Triple(idOf(LEO), "DOCUMENT_OPENED", """{"document": "$document"}""")),
            entriesOf("HOME", home),
        )
    }

    @Test
    fun `files stay while the home waits and get an end date after that`() {
        val reason = mapOf("revision" to 2, "reason" to "Please add a photo of the kitchen.")
        val endings = listOf<(UUID) -> Int>(
            { act(it, "withdraw").status },
            { asAdmin(POST, "$ADMIN_HOMES/$it/return", reason).status },
            { asAdmin(POST, "$ADMIN_HOMES/$it/approve", reason).status },
            { asAdmin(POST, "$ADMIN_HOMES/$it/remove", reason).status },
        )
        endings.forEach { end ->
            val home = draftWithPhotos()
            add(home)
            assertEquals(90, daysLeft(home))

            act(home, "submit")
            assertEquals(null, daysLeft(home))

            assertEquals(200, end(home))
            assertEquals(90, daysLeft(home))
        }
    }

    @Test
    fun `proof is deleted with the home`() {
        val home = draftWithPhotos()
        add(home)
        act(home, "submit")

        send(DELETE, "$HOMES/$home")

        assertEquals(0, daysLeft(home))
    }

    private fun draftWithPhotos(): UUID = liveHome { status = "DRAFT" }

    private fun setState(home: UUID, state: String) {
        db.execute("update listings.listing set status = ? where id = ?", state, home)
    }

    private fun daysLeft(home: UUID): Int? = db.fetchSingle(
        """
        select ceil(extract(epoch from delete_after - now()) / 86400)::int
        from documents.document
        where owner_id = ?
        """,
        home,
    ).get(0, Int::class.javaObjectType)

    private fun add(home: UUID, file: ByteArray = smallPhoto) = sendFile("$HOMES/$home/proof", file)

    private fun delete(home: UUID, document: UUID) = send(DELETE, "$HOMES/$home/proof/$document").status

    private fun proofOf(home: UUID) = open(home)["proof"].values().map { it.id() }

    private companion object {
        const val ADMIN_HOMES = "/api/v1/admin/homes"
        val pdf = "%PDF-1.7\nA made-up file.".toByteArray()
    }
}
