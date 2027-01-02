package com.upatayo.listings.internal.homes

import com.upatayo.documents.Documents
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
class Listings(private val db: DSLContext, private val documents: Documents) {

    fun startDraft(landlordAccountId: UUID): UUID = db.insertInto(LISTING)
        .set(LISTING.LANDLORD_ACCOUNT_ID, landlordAccountId)
        .returning(LISTING.ID)
        .fetchSingle { it.id!! }

    @Transactional
    fun change(id: UUID, action: ListingAction, adminNote: String? = null): ListingStatus {
        val listing = lock(id)
        val status = listing.statusAfter(action)
        val wasWaiting = listing.status == ListingStatus.IN_REVIEW.name

        listing.status = status.name
        listing.adminNote = adminNote
        if (action == ListingAction.SUBMIT) listing.submittedAt = OffsetDateTime.now()
        if (status == ListingStatus.PUBLISHED && listing.publishedAt == null) {
            listing.publishedAt = OffsetDateTime.now()
        }
        listing.update()
        when {
            status == ListingStatus.IN_REVIEW -> documents.hold(id)
            wasWaiting -> documents.release(id)
        }
        return status
    }

    @Transactional
    fun moveTo(id: UUID, position: Position) {
        lock(id).apply { moveTo(position) }.update()
    }

    @Transactional(propagation = Propagation.MANDATORY)
    fun lockFor(action: ListingAction, id: UUID): ListingRecord = lock(id).also { it.statusAfter(action) }

    @Transactional(propagation = Propagation.MANDATORY)
    fun reopen(listing: ListingRecord) {
        listing.status = listing.statusAfter(ListingAction.CHANGE_DETAILS).name
        listing.revision = listing.revision!! + 1
        listing.update()
    }

    private fun lock(id: UUID): ListingRecord = db.selectFrom(LISTING)
        .where(LISTING.ID.eq(id))
        .forUpdate()
        .fetchOne()
        ?: throw ListingNotFoundException()
}

fun ListingRecord.statusAfter(action: ListingAction): ListingStatus = ListingStatus.valueOf(status!!).after(action)

fun ListingRecord.moveTo(position: Position?) {
    val publicPosition = position?.approximate(previous = positionOf(publicLatitude, publicLongitude))

    latitude = position?.latitude
    longitude = position?.longitude
    publicLatitude = publicPosition?.latitude
    publicLongitude = publicPosition?.longitude
}
