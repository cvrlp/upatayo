package com.upatayo.listings.internal.landlord

import com.upatayo.RealServerTest
import com.upatayo.platform.smallPhoto
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper
import java.net.http.HttpRequest.BodyPublishers
import java.net.http.HttpResponse
import java.util.UUID
import kotlin.random.Random
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals

class PhotoUploadTest : RealServerTest() {

    @Autowired
    private lateinit var json: JsonMapper

    @Test
    fun `large photos arrive whole and too large ones are refused`() {
        val home = newHome()

        val largest = upload(home, smallPhoto.copyOf(15 * MEGABYTE))
        assertEquals(201, largest.statusCode())
        assertEquals(900, largest.content()["width"].asInt())

        listOf(15 * MEGABYTE + 1, 30 * MEGABYTE).forEach { size ->
            val tooLarge = upload(home, smallPhoto.copyOf(size))
            assertEquals(413, tooLarge.statusCode(), "$size")
            assertEquals("This file is too large.", tooLarge.content()["detail"].asString())
        }
    }

    @Test
    fun `a large PDF arrives whole and an admin gets the same file`() {
        staff.addPerson(MIA, "mia@upatayo.test")
        val home = newHome()
        val pdf = "%PDF-1.7".toByteArray() + Random(1).nextBytes(15 * MEGABYTE - 8)

        val added = upload(home, pdf, to = "proof")
        assertEquals(201, added.statusCode())

        val opened = send("/api/v1/admin/homes/$home/proof/${added.content()["id"].asString()}") {
            header("Authorization", "Bearer ${staff.token(MIA)}")
        }
        assertEquals(200, opened.statusCode())
        assertContentEquals(pdf, opened.body())
    }

    private fun newHome(): String {
        customers.addPerson(CARLA, "carla@upatayo.test")
        val account = post("/api/v1/landlord-accounts", """{"name": "Carla", "kind": "INDIVIDUAL"}""").content()["id"]
        return post("/api/v1/landlord-accounts/${account.asString()}/homes", "{}").content()["id"].asString()
    }

    private fun upload(home: String, file: ByteArray, to: String = "photos"): HttpResponse<ByteArray> {
        val line = "photo-${UUID.randomUUID()}"
        val start = "--$line\r\nContent-Disposition: form-data; name=\"file\"; filename=\"photo.jpg\"\r\n" +
            "Content-Type: image/jpeg\r\n\r\n"
        return send("/api/v1/landlord-homes/$home/$to") {
            header("Authorization", "Bearer ${customers.token(CARLA)}")
            header("Content-Type", "multipart/form-data; boundary=$line")
            POST(BodyPublishers.ofByteArray(start.toByteArray() + file + "\r\n--$line--\r\n".toByteArray()))
        }
    }

    private fun post(address: String, body: String) = send(address) {
        header("Authorization", "Bearer ${customers.token(CARLA)}")
        header("Content-Type", "application/json")
        POST(BodyPublishers.ofString(body))
    }

    private fun HttpResponse<ByteArray>.content(): JsonNode = json.readTree(body())

    private companion object {
        const val MEGABYTE = 1024 * 1024
        const val CARLA = "carla-uploads"
        const val MIA = "mia-opens-files"
    }
}
