package com.upatayo.platform.internal

import com.upatayo.ApiTest
import com.upatayo.platform.FileStorage
import com.upatayo.platform.StorageArea
import com.upatayo.platform.StorageArea.DOCUMENTS
import com.upatayo.platform.StorageArea.FULL_SIZE_PHOTOS
import com.upatayo.platform.StorageArea.PHOTOS
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import software.amazon.awssdk.services.s3.S3Client
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.net.http.HttpResponse.BodyHandlers
import java.util.UUID
import kotlin.test.assertContains
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertNull

class S3FileStorageTest : ApiTest() {

    @Autowired
    private lateinit var storage: FileStorage

    @Autowired
    private lateinit var s3: S3Client

    @Autowired
    private lateinit var properties: StorageProperties

    private val key = "${UUID.randomUUID()}/480.jpg"
    private val content = "made-up file".toByteArray()

    @Test
    fun `a saved file can be read and deleted`() {
        StorageArea.entries.forEach { area ->
            storage.save(area, key, "image/jpeg", content)
            assertContentEquals(content, storage.read(area, key))

            storage.delete(area, key)
            assertNull(storage.read(area, key))
            storage.delete(area, key)
        }
    }

    @Test
    fun `anyone can open a photo`() {
        storage.save(PHOTOS, key, "image/jpeg", content)

        val reply = openWithoutKey("test-photos/$key")

        assertEquals(200, reply.statusCode())
        assertContentEquals(content, reply.body())
        assertEquals("image/jpeg", reply.header("content-type"))
        assertEquals("public, max-age=31536000, immutable", reply.header("cache-control"))
    }

    @Test
    fun `nobody can open a document or a full size photo`() {
        mapOf(DOCUMENTS to "test-documents", FULL_SIZE_PHOTOS to "test-full-size-photos").forEach { (area, bucket) ->
            storage.save(area, key, "image/jpeg", content)
            assertEquals(403, openWithoutKey("$bucket/$key").statusCode(), bucket)
        }
    }

    @Test
    fun `nobody can list or change files`() {
        listOf("test-photos", "test-full-size-photos", "test-documents").forEach { bucket ->
            assertEquals(403, openWithoutKey("$bucket?list-type=2").statusCode())
            assertEquals(403, sendWithoutKey("$bucket/$key").statusCode())
        }
    }

    @Test
    fun `a second start keeps the files`() {
        storage.save(PHOTOS, key, "image/jpeg", content)

        LocalBuckets(s3, properties).afterSingletonsInstantiated()

        assertContentEquals(content, storage.read(PHOTOS, key))
    }

    @Test
    fun `nothing is set up on AWS`() {
        val onAws = properties.copy(photosBucket = "not-created", localServer = null)

        LocalBuckets(s3, onAws).afterSingletonsInstantiated()

        assertFalse(s3.listBuckets().buckets().any { it.name() == "not-created" })
    }

    @Test
    fun `a stopped storage is named in the error`() {
        val stopped = properties.copy(
            localServer = properties.localServer!!.copy(url = URI("http://127.0.0.1:1")),
        )

        val error = assertThrows<IllegalStateException> {
            StorageConfig().s3Client(stopped).use { LocalBuckets(it, stopped).afterSingletonsInstantiated() }
        }

        assertContains(error.message!!, "http://127.0.0.1:1")
        assertContains(error.message!!, "docker compose up --detach --wait")
    }

    private fun openWithoutKey(path: String) = send(HttpRequest.newBuilder(addressOf(path)))

    private fun sendWithoutKey(path: String) =
        send(HttpRequest.newBuilder(addressOf(path)).PUT(HttpRequest.BodyPublishers.ofString("changed")))

    private fun addressOf(path: String) = URI("${properties.localServer!!.url}/$path")

    private fun send(request: HttpRequest.Builder): HttpResponse<ByteArray> =
        HttpClient.newHttpClient().use { it.send(request.build(), BodyHandlers.ofByteArray()) }

    private fun HttpResponse<*>.header(name: String) = headers().firstValue(name).orElse(null)
}
