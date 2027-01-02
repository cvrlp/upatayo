package com.upatayo.listings.internal.landlord

import com.upatayo.RealServerTest
import com.upatayo.listings.internal.photos.smallPhoto
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper
import java.net.http.HttpRequest.BodyPublishers
import java.net.http.HttpResponse
import java.util.UUID
import kotlin.test.assertEquals

class PhotoUploadTest : RealServerTest() {

    @Autowired
    private lateinit var json: JsonMapper

    @Test
    fun `large photos arrive whole and too large ones are refused`() {
        customers.addPerson(CARLA, "carla@upatayo.test")
        val account = post("/api/v1/landlord-accounts", """{"name": "Carla", "kind": "INDIVIDUAL"}""").content()["id"]
        val home = post("/api/v1/landlord-accounts/${account.asString()}/homes", "{}").content()["id"].asString()

        val largest = upload(home, smallPhoto.copyOf(15 * MEGABYTE))
        assertEquals(201, largest.statusCode())
        assertEquals(900, largest.content()["width"].asInt())

        listOf(15 * MEGABYTE + 1, 30 * MEGABYTE).forEach { size ->
            val tooLarge = upload(home, smallPhoto.copyOf(size))
            assertEquals(413, tooLarge.statusCode(), "$size")
            assertEquals("This file is too large.", tooLarge.content()["detail"].asString())
        }
    }

    private fun upload(home: String, photo: ByteArray): HttpResponse<ByteArray> {
        val line = "photo-${UUID.randomUUID()}"
        val start = "--$line\r\nContent-Disposition: form-data; name=\"file\"; filename=\"photo.jpg\"\r\n" +
            "Content-Type: image/jpeg\r\n\r\n"
        return send("/api/v1/landlord-homes/$home/photos") {
            header("Authorization", "Bearer ${customers.token(CARLA)}")
            header("Content-Type", "multipart/form-data; boundary=$line")
            POST(BodyPublishers.ofByteArray(start.toByteArray() + photo + "\r\n--$line--\r\n".toByteArray()))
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
    }
}
