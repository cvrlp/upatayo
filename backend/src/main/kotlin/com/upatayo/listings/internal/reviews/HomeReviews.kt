package com.upatayo.listings.internal.reviews

import com.upatayo.audit.AuditLog
import com.upatayo.identity.LandlordDirectory
import com.upatayo.identity.LandlordVerification
import com.upatayo.identity.VerificationStatus
import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.APPROVED_VERSION
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.db.tables.references.PLACE
import com.upatayo.listings.internal.homes.ListingAction
import com.upatayo.listings.internal.homes.ListingNotFoundException
import com.upatayo.listings.internal.homes.ListingStatus
import com.upatayo.listings.internal.homes.Listings
import com.upatayo.listings.internal.landlord.HomeDetails
import com.upatayo.listings.internal.landlord.LandlordHomes
import com.upatayo.listings.internal.photos.Photos
import com.upatayo.listings.internal.places.Places
import com.upatayo.listings.internal.places.toResponse
import org.jooq.Condition
import org.jooq.DSLContext
import org.jooq.JSONB
import org.jooq.impl.DSL.noCondition
import org.jooq.impl.DSL.row
import org.jooq.impl.DSL.select
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Isolation
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.ErrorResponseException
import tools.jackson.databind.json.JsonMapper
import tools.jackson.module.kotlin.readValue
import java.util.UUID

class HomeChangedException : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("This home changed")
        setDetail("This home changed while you were looking at it. Open it again.")
    }
}

class LandlordNotVerifiedException : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("This landlord is not approved yet")
        setDetail("Approve the ID of this landlord first.")
    }
}

@Service
class HomeReviews(
    private val db: DSLContext,
    private val listings: Listings,
    private val homes: LandlordHomes,
    private val photos: Photos,
    private val places: Places,
    private val landlords: LandlordDirectory,
    private val verification: LandlordVerification,
    private val auditLog: AuditLog,
    private val json: JsonMapper,
) {

    private val isWaiting = LISTING.STATUS.eq(ListingStatus.IN_REVIEW.name)

    fun waiting(after: UUID?): HomeReviewPageResponse {
        val found = db.select(LISTING, PLACE.LABEL)
            .from(LISTING)
            .join(PLACE).on(PLACE.CODE.eq(LISTING.BARANGAY_CODE))
            .where(isWaiting)
            .and(after?.let(::sentAfter) ?: noCondition())
            .orderBy(LISTING.SUBMITTED_AT, LISTING.ID)
            .limit(HOMES_ON_PAGE + 1)
            .fetch()
        val page = found.take(HOMES_ON_PAGE)
        val photosOf = photos.of(page.map { it.value1().id!! })

        return HomeReviewPageResponse(
            homes = page.map { (home, spot) ->
                HomeReviewCard(
                    id = home.id!!,
                    title = home.title!!,
                    spot = spot!!,
                    photo = photosOf[home.id]?.first(),
                    submittedAt = home.submittedAt!!,
                    isNew = home.publishedAt == null,
                )
            },
            total = db.fetchCount(LISTING, isWaiting),
            next = page.lastOrNull()?.value1()?.id.takeIf { found.size > HOMES_ON_PAGE },
        )
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    fun open(id: UUID): AdminHomeResponse {
        val home = db.fetchOne(LISTING, LISTING.ID.eq(id)) ?: throw ListingNotFoundException()

        return AdminHomeResponse(
            home = homes.open(id),
            revision = home.revision!!,
            landlordName = landlords.nameOf(home.landlordAccountId),
            landlordVerification = verification.statusOf(home.landlordAccountId),
            submittedAt = home.submittedAt,
            lastApproved = lastApproved(id),
        )
    }

    @Transactional
    fun approve(id: UUID, revision: Int, adminId: UUID) {
        val home = lockVersion(id, revision, ListingAction.APPROVE)
        if (verification.statusOf(home.landlordAccountId) != VerificationStatus.VERIFIED) {
            throw LandlordNotVerifiedException()
        }
        listings.change(id, ListingAction.APPROVE)
        keepVersion(id)
        record("HOME_APPROVED", id, adminId, revision)
    }

    @Transactional
    fun giveBack(id: UUID, revision: Int, reason: String, adminId: UUID) {
        lockVersion(id, revision, ListingAction.RETURN)
        listings.change(id, ListingAction.RETURN, adminNote = reason)
        record("HOME_RETURNED", id, adminId, revision, reason)
    }

    @Transactional
    fun remove(id: UUID, reason: String, adminId: UUID) {
        val home = listings.lockFor(ListingAction.REMOVE, id)
        listings.change(id, ListingAction.REMOVE, adminNote = reason)
        photos.hideAll(id)
        record("HOME_REMOVED", id, adminId, home.revision!!, reason)
    }

    private fun lockVersion(id: UUID, revision: Int, action: ListingAction): ListingRecord =
        listings.lockFor(action, id).also { if (it.revision != revision) throw HomeChangedException() }

    private fun keepVersion(id: UUID) {
        val home = homes.open(id)
        val version = db.newRecord(APPROVED_VERSION)
        version.listingId = id
        version.details = JSONB.jsonb(json.writeValueAsString(home.details))
        version.photoIds = home.photos.map { it.id }.toTypedArray()
        version.merge()
    }

    private fun lastApproved(id: UUID): ApprovedVersion? =
        db.fetchOne(APPROVED_VERSION, APPROVED_VERSION.LISTING_ID.eq(id))
            ?.let { version ->
                val details = json.readValue<HomeDetails>(version.details.data())
                ApprovedVersion(
                    approvedAt = version.approvedAt!!,
                    barangay = places.withCode(details.barangayCode!!).toResponse(),
                    details = details,
                    photoIds = version.photoIds.filterNotNull(),
                )
            }

    private fun record(action: String, id: UUID, adminId: UUID, revision: Int, reason: String? = null) {
        val details = mapOf("revision" to "$revision") + listOfNotNull(reason?.let { "reason" to it })
        auditLog.record(adminId, action, "HOME", id, details)
    }

    private fun sentAfter(lastHome: UUID): Condition = row(LISTING.SUBMITTED_AT, LISTING.ID).greaterThan(
        select(LISTING.SUBMITTED_AT, LISTING.ID).from(LISTING).where(LISTING.ID.eq(lastHome)),
    )

    private companion object {
        const val HOMES_ON_PAGE = 24
    }
}
