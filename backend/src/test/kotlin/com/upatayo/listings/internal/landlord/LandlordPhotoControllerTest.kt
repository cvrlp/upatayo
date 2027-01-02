package com.upatayo.listings.internal.landlord

import com.upatayo.listings.internal.db.tables.references.DELETED_PHOTO
import com.upatayo.listings.internal.db.tables.references.LISTING_PHOTO
import com.upatayo.listings.internal.photos.PhotoCleanup
import com.upatayo.listings.internal.photos.PhotoFiles
import com.upatayo.listings.internal.photos.PhotoProperties
import com.upatayo.listings.internal.photos.smallPhoto
import com.upatayo.platform.FileStorage
import com.upatayo.platform.StorageArea
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.HttpMethod.DELETE
import org.springframework.http.HttpMethod.PUT
import org.springframework.transaction.support.TransactionTemplate
import software.amazon.awssdk.services.s3.S3Client
import java.util.UUID
import java.util.concurrent.CompletableFuture
import kotlin.test.assertEquals
import kotlin.test.assertFalse

class LandlordPhotoControllerTest : LandlordTest() {

    @Autowired
    private lateinit var cleanup: PhotoCleanup

    @Autowired
    private lateinit var storage: FileStorage

    @Autowired
    private lateinit var properties: PhotoProperties

    @Autowired
    private lateinit var transaction: TransactionTemplate

    @Autowired
    private lateinit var s3: S3Client

    @Test
    fun `photos are shown in the order they were added`() {
        val home = newDraft()

        val added = List(3) { upload(home, smallPhoto).also { assertEquals(201, it.status) }.body() }

        assertEquals(added, open(home)["photos"].values().toList())
        assertEquals(900, added.first()["width"].asInt())
    }

    @Test
    fun `a new photo hides a live home`() {
        listOf<(UUID) -> Int>(
            { upload(it, smallPhoto).status },
            { send(DELETE, "$HOMES/$it/photos/${photosOf(it).first()}").status },
            { reorder(it, photosOf(it).reversed()).status },
        ).forEach { change ->
            val home = liveHome()

            val status = change(home)

            assertEquals(2, status / 100)
            assertEquals("DRAFT", statusOf(home))
            assertEquals(2, read(home).revision)
            assertFalse(isPublic(home))
        }
    }

    @Test
    fun `photos can be put in another order`() {
        val home = newDraft()
        val (first, second, third) = addPhotos(home, count = 3)

        assertEquals(204, reorder(home, listOf(third, first, second)).status)

        assertEquals(listOf(third, first, second), photosOf(home))
    }

    @Test
    fun `saving the same order changes nothing`() {
        val home = liveHome()

        assertEquals(204, reorder(home, photosOf(home)).status)

        assertEquals("PUBLISHED", statusOf(home))
        assertEquals(1, read(home).revision)
    }

    @Test
    fun `an order must name every photo once`() {
        val home = liveHome()
        val photos = photosOf(home)
        val other = addPhotos(newDraft(), count = 1).single()

        listOf(
            emptyList(),
            photos.drop(1),
            photos + photos.first(),
            photos.drop(1) + other,
            photos + other,
        ).forEach { assertEquals(409, reorder(home, it).status, "$it") }

        assertEquals(photos, photosOf(home))
        assertEquals("PUBLISHED", statusOf(home))
    }

    @Test
    fun `two photos at the same time`() {
        val home = newDraft()

        val replies = List(4) { CompletableFuture.supplyAsync { upload(home, smallPhoto) } }.map { it.join() }

        assertEquals(List(4) { 201 }, replies.map { it.status })
        assertEquals(replies.map { it.body().id() }.toSet(), photosOf(home).toSet())
        assertEquals(5, read(home).revision)
    }

    @Test
    fun `a home has at most twenty photos`() {
        val home = newDraft()
        addPhotos(home, count = 19)
        val before = savedFiles()

        val replies = List(2) { CompletableFuture.supplyAsync { upload(home, smallPhoto) } }.map { it.join() }

        assertEquals(listOf(201, 409), replies.map { it.status }.sorted())
        assertEquals(20, photosOf(home).size)
        assertEquals(4, savedFiles().size - before.size)
    }

    @Test
    fun `photos of a home in review are locked`() {
        val home = liveHome { status = "IN_REVIEW" }
        val photos = photosOf(home)
        val before = savedFiles()

        assertEquals(409, upload(home, smallPhoto).status)
        assertEquals(409, reorder(home, photos.reversed()).status)
        assertEquals(409, send(DELETE, "$HOMES/$home/photos/${photos.first()}").status)

        assertEquals(photos, photosOf(home))
        assertEquals(before, savedFiles())
    }

    @Test
    fun `a photo of another home cannot be deleted`() {
        val home = liveHome()
        val other = newDraft()
        val photo = addPhotos(other, count = 1).single()

        assertEquals(404, send(DELETE, "$HOMES/$home/photos/$photo").status)

        assertEquals(listOf(photo), photosOf(other))
        assertEquals("PUBLISHED", statusOf(home))
    }

    @Test
    fun `deleted photos leave storage`() {
        val before = savedFiles()
        val home = newDraft()
        val (first, second, third) = List(3) { upload(home, smallPhoto).body().id() }

        assertEquals(204, send(DELETE, "$HOMES/$home/photos/$first").status)
        cleanup.run()
        assertEquals(listOf(second, third), photosOf(home))
        assertEquals(setOf(second, third), photosWithFiles(since = before))

        send(DELETE, "$HOMES/$home")
        cleanup.run()
        assertEquals(before, savedFiles())
        assertEquals(0, db.fetchCount(LISTING_PHOTO) + db.fetchCount(DELETED_PHOTO))
    }

    @Test
    fun `files are deleted later when the storage does not answer`() {
        val before = savedFiles()
        val home = newDraft()
        val photo = upload(home, smallPhoto).body().id()
        send(DELETE, "$HOMES/$home/photos/$photo")

        val broken = object : FileStorage by storage {
            override fun delete(area: StorageArea, key: String) = error("No answer")
        }
        assertThrows<IllegalStateException> { PhotoCleanup(db, PhotoFiles(broken, properties), transaction).run() }
        assertEquals(1, db.fetchCount(DELETED_PHOTO))

        cleanup.run()
        assertEquals(before, savedFiles())
    }

    @Test
    fun `a file that is not a photo is refused`() {
        val home = newDraft()

        assertEquals("Use a JPEG or PNG photo.", upload(home, "hello".toByteArray()).body()["detail"].asString())
        assertEquals(400, upload(home, ByteArray(0)).status)
        assertEquals(0, photosOf(home).size)
    }

    private fun reorder(home: UUID, photos: List<UUID>) =
        send(PUT, "$HOMES/$home/photos/order", mapOf("photoIds" to photos))

    private fun photosOf(home: UUID) = open(home)["photos"].values().map { it.id() }

    private fun photosWithFiles(since: Set<String>) = (savedFiles() - since)
        .groupBy { UUID.fromString(it.substringAfter('/').take(36)) }
        .onEach { (_, files) -> assertEquals(4, files.size) }
        .keys

    private fun savedFiles() = listOf("test-photos", "test-full-size-photos").flatMap { bucket ->
        s3.listObjectsV2Paginator { it.bucket(bucket) }.contents().map { "$bucket/${it.key()}" }
    }.toSet()
}
