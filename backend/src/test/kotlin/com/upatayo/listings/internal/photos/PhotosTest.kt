package com.upatayo.listings.internal.photos

import com.upatayo.ApiTest
import com.upatayo.listings.internal.db.tables.references.LISTING_PHOTO
import com.upatayo.listings.internal.homes.ListingNotFoundException
import com.upatayo.listings.internal.homes.Listings
import com.upatayo.platform.FileStorage
import com.upatayo.platform.StorageArea.FULL_SIZE_PHOTOS
import com.upatayo.platform.picture
import com.upatayo.platform.toFile
import org.jooq.DSLContext
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.core.io.ByteArrayResource
import software.amazon.awssdk.services.s3.S3Client
import java.awt.Color
import java.net.URI
import java.util.UUID
import java.util.concurrent.CompletableFuture
import javax.imageio.ImageIO
import kotlin.test.assertEquals

class PhotosTest : ApiTest() {

    @Autowired
    private lateinit var photos: Photos

    @Autowired
    private lateinit var listings: Listings

    @Autowired
    private lateinit var db: DSLContext

    @Autowired
    private lateinit var s3: S3Client

    @Autowired
    private lateinit var storage: FileStorage

    private val file = ByteArrayResource(picture(2400, 1600, Color.RED).toFile("jpg"))

    @Test
    fun `a photo can be opened in every size`() {
        val photo = photos.add(listings.startDraft(UUID.randomUUID()), file)

        assertEquals(1920 to 1280, photo.width to photo.height)
        assertEquals(
            listOf(480, 960, 1920),
            listOf(photo.small, photo.medium, photo.large).map { ImageIO.read(URI(it).toURL()).width },
        )
    }

    @Test
    fun `the full size is kept but never shown`() {
        val photo = photos.add(listings.startDraft(UUID.randomUUID()), file)

        val kept = ImageIO.read(storage.read(FULL_SIZE_PHOTOS, "${photo.id}.jpg")!!.inputStream())

        assertEquals(2400 to 1600, kept.width to kept.height)
        assertEquals(3, savedFiles().count { "${photo.id}" in it && it.startsWith("test-photos/") })
    }

    @Test
    fun `photos keep the order they were added in`() {
        val home = listings.startDraft(UUID.randomUUID())

        val added = List(3) { photos.add(home, file).id }

        assertEquals(added.zip(0..2), positionsOf(home))
    }

    @Test
    fun `two photos at the same time are both kept`() {
        val home = listings.startDraft(UUID.randomUUID())

        List(8) { CompletableFuture.supplyAsync { photos.add(home, file) } }.forEach { it.join() }

        assertEquals((0..7).toList(), positionsOf(home).map { it.second })
    }

    @Test
    fun `a photo that cannot be added leaves no files behind`() {
        val before = savedFiles()

        assertThrows<ListingNotFoundException> { photos.add(UUID.randomUUID(), file) }

        assertEquals(before, savedFiles())
    }

    private fun positionsOf(home: UUID) = db.selectFrom(LISTING_PHOTO)
        .where(LISTING_PHOTO.LISTING_ID.eq(home))
        .orderBy(LISTING_PHOTO.POSITION)
        .fetch { it.id!! to it.position }

    private fun savedFiles() = listOf("test-photos", "test-full-size-photos").flatMap { bucket ->
        s3.listObjectsV2Paginator { it.bucket(bucket) }.contents().map { "$bucket/${it.key()}" }
    }.toSet()
}
