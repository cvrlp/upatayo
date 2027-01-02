package com.upatayo.listings.internal.photos

import com.upatayo.listings.internal.db.tables.records.DeletedPhotoRecord
import com.upatayo.listings.internal.db.tables.records.KeptPhotoRecord
import com.upatayo.listings.internal.db.tables.references.LISTING_PHOTO
import com.upatayo.listings.internal.homes.ListingAction.CHANGE_DETAILS
import com.upatayo.listings.internal.homes.Listings
import com.upatayo.platform.PhotoProcessor
import com.upatayo.platform.ProcessedPhoto
import org.jooq.Condition
import org.jooq.DSLContext
import org.jooq.impl.DSL.case_
import org.springframework.core.io.Resource
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.support.TransactionTemplate
import org.springframework.web.ErrorResponseException
import java.util.UUID

class TooManyPhotosException(most: Int) : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("Too many photos")
        setDetail("A home can have up to $most photos. Delete one first.")
    }
}

class PhotoNotFoundException : ErrorResponseException(HttpStatus.NOT_FOUND) {

    init {
        setTitle("Photo not found")
        setDetail("This photo may already be deleted.")
    }
}

class PhotosChangedException : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("The photos changed")
        setDetail("Photos were added or deleted in the meantime. Open the home again to see them.")
    }
}

@Service
class Photos(
    private val processor: PhotoProcessor,
    private val files: PhotoFiles,
    private val listings: Listings,
    private val db: DSLContext,
    private val transaction: TransactionTemplate,
) {

    fun add(listingId: UUID, file: Resource): PhotoResponse {
        val photo = processor.process(file, PhotoFiles.WIDTHS)
        val id = UUID.randomUUID()
        try {
            files.save(id, photo)
            transaction.executeWithoutResult { insert(id, listingId, photo) }
        } catch (e: Exception) {
            runCatching { files.delete(id) }.onFailure(e::addSuppressed)
            throw e
        }
        return files.responseOf(id, photo.width, photo.height)
    }

    @Transactional
    fun reorder(listingId: UUID, photoIds: List<UUID>) {
        val listing = listings.lockFor(CHANGE_DETAILS, listingId)
        val current = idsOf(listingId)
        if (photoIds == current) return
        if (photoIds.sorted() != current.sorted()) throw PhotosChangedException()

        val positions: Map<UUID?, Int> = photoIds.withIndex().associate { (position, id) -> id to position }
        db.update(LISTING_PHOTO)
            .set(LISTING_PHOTO.POSITION, case_(LISTING_PHOTO.ID).mapValues(positions))
            .where(LISTING_PHOTO.LISTING_ID.eq(listingId))
            .execute()
        listings.reopen(listing)
    }

    @Transactional
    fun delete(listingId: UUID, photoId: UUID) {
        val listing = listings.lockFor(CHANGE_DETAILS, listingId)
        val deleted = deleteWhere(LISTING_PHOTO.LISTING_ID.eq(listingId).and(LISTING_PHOTO.ID.eq(photoId)))
        if (deleted == 0) throw PhotoNotFoundException()
        listings.reopen(listing)
    }

    @Transactional
    fun deleteAll(listingId: UUID) {
        deleteWhere(LISTING_PHOTO.LISTING_ID.eq(listingId))
    }

    @Transactional
    fun hideAll(listingId: UUID) {
        db.batchInsert(idsOf(listingId).map { KeptPhotoRecord(id = it, listingId = listingId) }).execute()
        deleteAll(listingId)
    }

    fun countOf(listingId: UUID): Int = db.fetchCount(LISTING_PHOTO, LISTING_PHOTO.LISTING_ID.eq(listingId))

    fun of(listingIds: Collection<UUID>): Map<UUID, List<PhotoResponse>> = db.selectFrom(LISTING_PHOTO)
        .where(LISTING_PHOTO.LISTING_ID.`in`(listingIds))
        .orderBy(LISTING_PHOTO.POSITION)
        .fetchGroups({ it.listingId }, { files.responseOf(it.id!!, it.width, it.height) })

    private fun insert(id: UUID, listingId: UUID, photo: ProcessedPhoto) {
        val listing = listings.lockFor(CHANGE_DETAILS, listingId)
        val positions = db.select(LISTING_PHOTO.POSITION)
            .from(LISTING_PHOTO)
            .where(LISTING_PHOTO.LISTING_ID.eq(listingId))
            .fetch { it.value1()!! }
        if (positions.size >= MOST_PHOTOS) throw TooManyPhotosException(MOST_PHOTOS)

        db.insertInto(LISTING_PHOTO)
            .set(LISTING_PHOTO.ID, id)
            .set(LISTING_PHOTO.LISTING_ID, listingId)
            .set(LISTING_PHOTO.POSITION, (positions.maxOrNull() ?: -1) + 1)
            .set(LISTING_PHOTO.WIDTH, photo.width)
            .set(LISTING_PHOTO.HEIGHT, photo.height)
            .execute()
        listings.reopen(listing)
    }

    private fun idsOf(listingId: UUID): List<UUID> = db.select(LISTING_PHOTO.ID)
        .from(LISTING_PHOTO)
        .where(LISTING_PHOTO.LISTING_ID.eq(listingId))
        .orderBy(LISTING_PHOTO.POSITION)
        .fetch { it.value1()!! }

    private fun deleteWhere(photos: Condition): Int {
        val ids = db.deleteFrom(LISTING_PHOTO).where(photos).returning(LISTING_PHOTO.ID).fetch { it.id!! }
        db.batchInsert(ids.map { DeletedPhotoRecord(id = it) }).execute()
        return ids.size
    }

    private companion object {
        const val MOST_PHOTOS = 20
    }
}
