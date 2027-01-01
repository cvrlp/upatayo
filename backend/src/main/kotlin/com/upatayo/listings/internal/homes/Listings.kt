package com.upatayo.listings.internal.homes

import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.LISTING
import org.jooq.DSLContext
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.ErrorResponseException
import java.time.OffsetDateTime
import java.util.UUID

class ListingNotFoundException : ErrorResponseException(HttpStatus.NOT_FOUND) {

    init {
        setTitle("Home not found")
        setDetail("This home does not exist, or you do not have access to it.")
    }
}

@Service
class Listings(private val db: DSLContext) {

    fun startDraft(landlordAccountId: UUID): UUID = db.insertInto(LISTING)
        .set(LISTING.LANDLORD_ACCOUNT_ID, landlordAccountId)
        .returning(LISTING.ID)
        .fetchSingle { it.id!! }

    @Transactional
    fun change(id: UUID, action: ListingAction): ListingStatus {
        val listing = lock(id)
        val status = ListingStatus.valueOf(listing.status!!).after(action)

        listing.status = status.name
        if (status == ListingStatus.PUBLISHED && listing.publishedAt == null) {
            listing.publishedAt = OffsetDateTime.now()
        }
        listing.update()
        return status
    }

    @Transactional
    fun moveTo(id: UUID, position: Position) {
        val listing = lock(id)
        val publicPosition = position.approximate(previous = listing.publicPosition())

        listing.latitude = position.latitude
        listing.longitude = position.longitude
        listing.publicLatitude = publicPosition.latitude
        listing.publicLongitude = publicPosition.longitude
        listing.update()
    }

    @Transactional(propagation = Propagation.MANDATORY)
    fun lock(id: UUID): ListingRecord = db.selectFrom(LISTING)
        .where(LISTING.ID.eq(id))
        .forUpdate()
        .fetchOne()
        ?: throw ListingNotFoundException()

    private fun ListingRecord.publicPosition(): Position? {
        return Position(publicLatitude ?: return null, publicLongitude ?: return null)
    }
}
