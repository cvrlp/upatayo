package com.upatayo.identity.internal.verification

import com.upatayo.audit.AuditLog
import com.upatayo.documents.DocumentOwner
import com.upatayo.documents.DocumentResponse
import com.upatayo.documents.Documents
import com.upatayo.identity.LandlordAccountNotFoundException
import com.upatayo.identity.LandlordKind
import com.upatayo.identity.LandlordRole
import com.upatayo.identity.LandlordVerification
import com.upatayo.identity.VerificationStatus
import com.upatayo.identity.VerificationStatus.NOT_SENT
import com.upatayo.identity.VerificationStatus.RETURNED
import com.upatayo.identity.VerificationStatus.VERIFIED
import com.upatayo.identity.VerificationStatus.WAITING
import com.upatayo.identity.internal.db.tables.records.VerificationRecord
import com.upatayo.identity.internal.db.tables.references.LANDLORD_ACCOUNT
import com.upatayo.identity.internal.db.tables.references.LANDLORD_MEMBER
import com.upatayo.identity.internal.db.tables.references.USER_ACCOUNT
import com.upatayo.identity.internal.db.tables.references.VERIFICATION
import com.upatayo.platform.InvalidFieldsException
import org.jooq.Condition
import org.jooq.DSLContext
import org.jooq.impl.DSL.noCondition
import org.jooq.impl.DSL.row
import org.jooq.impl.DSL.select
import org.springframework.core.io.Resource
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Isolation
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.support.TransactionTemplate
import org.springframework.web.ErrorResponseException
import java.time.OffsetDateTime
import java.util.UUID

class VerificationLockedException : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("Your ID was already sent")
        setDetail("The files cannot be changed now. Open the page again to see the current state.")
    }
}

class VerificationDecidedException : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("This is not possible right now")
        setDetail("Another admin may have decided already. Open the page again.")
    }
}

class VerificationChangedException : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("This landlord sent another ID")
        setDetail("This landlord sent another ID while you were looking. Open the page again.")
    }
}

@Service
class Verifications(
    private val db: DSLContext,
    private val documents: Documents,
    private val auditLog: AuditLog,
    private val transaction: TransactionTemplate,
) : LandlordVerification {

    private val isWaiting = VERIFICATION.STATUS.eq(WAITING.name)

    override fun statusOf(landlordAccountId: UUID): VerificationStatus = find(landlordAccountId).state()

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    fun of(accountId: UUID): VerificationResponse {
        val verification = find(accountId)

        return VerificationResponse(
            status = verification.state(),
            revision = verification?.revision ?: 0,
            sentAt = verification?.sentAt,
            reason = verification?.reason,
            documents = documents.of(accountId),
        )
    }

    fun addDocument(accountId: UUID, file: Resource): DocumentResponse {
        val id = documents.upload(file)
        return transaction.execute {
            lockToChange(accountId)
            documents.attach(id, DocumentOwner.LANDLORD, accountId, MOST_FILES)
        }
    }

    @Transactional
    fun deleteDocument(accountId: UUID, documentId: UUID) {
        lockToChange(accountId)
        documents.delete(documentId, accountId)
    }

    @Transactional
    fun submit(accountId: UUID) {
        val last = lockToChange(accountId)
        if (documents.hold(accountId) == 0) {
            throw InvalidFieldsException(mapOf("documents" to "Add a photo of your ID."), title = "Your ID is missing")
        }

        val verification = last ?: db.newRecord(VERIFICATION)
        verification.landlordAccountId = accountId
        verification.status = WAITING.name
        verification.revision = (last?.revision ?: 0) + 1
        verification.sentAt = OffsetDateTime.now()
        verification.decidedAt = null
        verification.reason = null
        verification.store()
    }

    fun waiting(after: UUID?): LandlordReviewPageResponse {
        val found = db.select(LANDLORD_ACCOUNT, VERIFICATION.SENT_AT)
            .from(VERIFICATION)
            .join(LANDLORD_ACCOUNT).on(LANDLORD_ACCOUNT.ID.eq(VERIFICATION.LANDLORD_ACCOUNT_ID))
            .where(isWaiting)
            .and(after?.let(::sentAfter) ?: noCondition())
            .orderBy(VERIFICATION.SENT_AT, VERIFICATION.LANDLORD_ACCOUNT_ID)
            .limit(LANDLORDS_ON_PAGE + 1)
            .fetch { (account, sentAt) ->
                LandlordReviewCard(account.id!!, account.name, LandlordKind.valueOf(account.kind), sentAt!!)
            }
        val page = found.take(LANDLORDS_ON_PAGE)

        return LandlordReviewPageResponse(
            landlords = page,
            total = db.fetchCount(VERIFICATION, isWaiting),
            next = page.lastOrNull()?.id.takeIf { found.size > LANDLORDS_ON_PAGE },
        )
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    fun open(accountId: UUID): AdminLandlordResponse {
        val account = db.fetchOne(LANDLORD_ACCOUNT, LANDLORD_ACCOUNT.ID.eq(accountId))
            ?: throw LandlordAccountNotFoundException()

        return AdminLandlordResponse(
            id = accountId,
            name = account.name,
            kind = LandlordKind.valueOf(account.kind),
            ownerEmails = ownerEmailsOf(accountId),
            createdAt = account.createdAt!!,
            verification = of(accountId),
        )
    }

    @Transactional
    fun approve(accountId: UUID, revision: Int, adminId: UUID) {
        decide(accountId, revision, from = setOf(WAITING), to = VERIFIED)
        record("LANDLORD_APPROVED", accountId, adminId, mapOf("revision" to "$revision"))
    }

    @Transactional
    fun giveBack(accountId: UUID, revision: Int, reason: String, adminId: UUID) {
        decide(accountId, revision, from = setOf(WAITING, VERIFIED), to = RETURNED, reason)
        record("LANDLORD_RETURNED", accountId, adminId, mapOf("revision" to "$revision", "reason" to reason))
    }

    private fun decide(
        accountId: UUID,
        revision: Int,
        from: Set<VerificationStatus>,
        to: VerificationStatus,
        reason: String? = null,
    ) {
        val verification = lock(accountId)
        if (verification == null || verification.state() !in from) throw VerificationDecidedException()
        if (verification.revision != revision) throw VerificationChangedException()

        verification.status = to.name
        verification.decidedAt = OffsetDateTime.now()
        verification.reason = reason
        verification.update()
        documents.release(accountId)
    }

    private fun lockToChange(accountId: UUID): VerificationRecord? = lock(accountId).also {
        if (it.state() !in setOf(NOT_SENT, RETURNED)) throw VerificationLockedException()
    }

    private fun lock(accountId: UUID): VerificationRecord? {
        db.select(LANDLORD_ACCOUNT.ID)
            .from(LANDLORD_ACCOUNT)
            .where(LANDLORD_ACCOUNT.ID.eq(accountId))
            .forNoKeyUpdate()
            .fetchOne()
            ?: throw LandlordAccountNotFoundException()
        return find(accountId)
    }

    private fun find(accountId: UUID): VerificationRecord? =
        db.fetchOne(VERIFICATION, VERIFICATION.LANDLORD_ACCOUNT_ID.eq(accountId))

    private fun VerificationRecord?.state() = this?.let { VerificationStatus.valueOf(it.status) } ?: NOT_SENT

    private fun ownerEmailsOf(accountId: UUID): List<String> = db.select(USER_ACCOUNT.EMAIL)
        .from(LANDLORD_MEMBER)
        .join(USER_ACCOUNT).on(USER_ACCOUNT.ID.eq(LANDLORD_MEMBER.USER_ID))
        .where(LANDLORD_MEMBER.LANDLORD_ACCOUNT_ID.eq(accountId))
        .and(LANDLORD_MEMBER.ROLE.eq(LandlordRole.OWNER.name))
        .orderBy(LANDLORD_MEMBER.CREATED_AT)
        .fetch { it.value1()!! }

    private fun record(action: String, accountId: UUID, adminId: UUID, details: Map<String, String>) {
        auditLog.record(adminId, action, DocumentOwner.LANDLORD.name, accountId, details)
    }

    private fun sentAfter(lastAccount: UUID): Condition =
        row(VERIFICATION.SENT_AT, VERIFICATION.LANDLORD_ACCOUNT_ID).greaterThan(
            select(VERIFICATION.SENT_AT, VERIFICATION.LANDLORD_ACCOUNT_ID)
                .from(VERIFICATION)
                .where(VERIFICATION.LANDLORD_ACCOUNT_ID.eq(lastAccount)),
        )

    private companion object {
        const val MOST_FILES = 2
        const val LANDLORDS_ON_PAGE = 24
    }
}
