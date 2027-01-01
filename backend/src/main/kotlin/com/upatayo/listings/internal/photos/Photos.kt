package com.upatayo.listings.internal.photos

import com.upatayo.listings.internal.db.tables.references.LISTING_PHOTO
import com.upatayo.listings.internal.homes.Listings
import com.upatayo.platform.FileStorage
import com.upatayo.platform.StorageArea.FULL_SIZE_PHOTOS
import com.upatayo.platform.StorageArea.PHOTOS
import org.jooq.DSLContext
import org.jooq.impl.DSL.max
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.stereotype.Service
import org.springframework.transaction.support.TransactionTemplate
import java.util.UUID

@ConfigurationProperties("upatayo.photos")
data class PhotoProperties(val publicUrl: String)

data class PhotoResponse(
    val id: UUID,
    val width: Int,
    val height: Int,
    val small: String,
    val medium: String,
    val large: String,
)

@Service
@EnableConfigurationProperties(PhotoProperties::class)
class Photos(
    private val processor: PhotoProcessor,
    private val storage: FileStorage,
    private val listings: Listings,
    private val db: DSLContext,
    private val transaction: TransactionTemplate,
    private val properties: PhotoProperties,
) {

    fun add(listingId: UUID, file: ByteArray): PhotoResponse {
        val photo = processor.process(file)
        val id = UUID.randomUUID()
        try {
            storage.save(FULL_SIZE_PHOTOS, "$id.jpg", "image/jpeg", photo.fullSize)
            photo.files.forEach { (size, bytes) -> storage.save(PHOTOS, keyOf(id, size), "image/jpeg", bytes) }
            transaction.executeWithoutResult { insert(id, listingId, photo) }
        } catch (e: Exception) {
            runCatching {
                photo.files.keys.forEach { storage.delete(PHOTOS, keyOf(id, it)) }
                storage.delete(FULL_SIZE_PHOTOS, "$id.jpg")
            }.onFailure(e::addSuppressed)
            throw e
        }
        return responseOf(id, photo.width, photo.height)
    }

    fun of(listingIds: Collection<UUID>): Map<UUID, List<PhotoResponse>> = db.selectFrom(LISTING_PHOTO)
        .where(LISTING_PHOTO.LISTING_ID.`in`(listingIds))
        .orderBy(LISTING_PHOTO.POSITION)
        .fetchGroups({ it.listingId }, { responseOf(it.id!!, it.width, it.height) })

    private fun insert(id: UUID, listingId: UUID, photo: ProcessedPhoto) {
        listings.lock(listingId)
        val last = db.select(max(LISTING_PHOTO.POSITION))
            .from(LISTING_PHOTO)
            .where(LISTING_PHOTO.LISTING_ID.eq(listingId))
            .fetchSingle()
            .value1()

        db.insertInto(LISTING_PHOTO)
            .set(LISTING_PHOTO.ID, id)
            .set(LISTING_PHOTO.LISTING_ID, listingId)
            .set(LISTING_PHOTO.POSITION, if (last == null) 0 else last + 1)
            .set(LISTING_PHOTO.WIDTH, photo.width)
            .set(LISTING_PHOTO.HEIGHT, photo.height)
            .execute()
    }

    private fun responseOf(id: UUID, width: Int, height: Int) =
        PhotoResponse(id, width, height, urlOf(id, 480), urlOf(id, 960), urlOf(id, 1920))

    private fun keyOf(id: UUID, size: Int) = "$id/$size.jpg"

    private fun urlOf(id: UUID, size: Int) = "${properties.publicUrl}/${keyOf(id, size)}"
}
