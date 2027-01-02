package com.upatayo.documents.internal

import com.upatayo.audit.AuditLog
import com.upatayo.documents.DocumentNotAcceptedException
import com.upatayo.documents.DocumentNotFoundException
import com.upatayo.documents.DocumentOwner
import com.upatayo.documents.DocumentResponse
import com.upatayo.documents.DocumentType
import com.upatayo.documents.Documents
import com.upatayo.documents.OpenedDocument
import com.upatayo.documents.TooManyDocumentsException
import com.upatayo.documents.internal.db.tables.records.DocumentRecord
import com.upatayo.documents.internal.db.tables.references.DOCUMENT
import com.upatayo.platform.FileStorage
import com.upatayo.platform.NotAPhotoException
import com.upatayo.platform.PhotoProcessor
import com.upatayo.platform.StorageArea.DOCUMENTS
import org.jooq.Condition
import org.jooq.DSLContext
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.core.io.ByteArrayResource
import org.springframework.core.io.Resource
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.support.TransactionTemplate
import java.time.Duration
import java.time.OffsetDateTime
import java.util.UUID

@ConfigurationProperties("upatayo.documents")
data class DocumentProperties(val keepFor: Duration)

@Service
@EnableConfigurationProperties(DocumentProperties::class)
class StoredDocuments(
    private val db: DSLContext,
    private val storage: FileStorage,
    private val photos: PhotoProcessor,
    private val auditLog: AuditLog,
    private val transaction: TransactionTemplate,
    private val properties: DocumentProperties,
) : Documents {

    @Transactional(propagation = Propagation.NEVER)
    override fun upload(file: Resource): UUID {
        val (type, content) = if (file.isPdf()) DocumentType.PDF to file else DocumentType.PHOTO to photoIn(file)
        val id = db.insertInto(DOCUMENT)
            .set(DOCUMENT.TYPE, type.name)
            .set(DOCUMENT.DELETE_AFTER, OffsetDateTime.now().plus(TIME_TO_ATTACH))
            .returning(DOCUMENT.ID)
            .fetchSingle { it.id!! }
        storage.save(DOCUMENTS, "$id", "${type.contentType}", content)
        return id
    }

    @Transactional(propagation = Propagation.MANDATORY)
    override fun attach(id: UUID, owner: DocumentOwner, ownerId: UUID, most: Int): DocumentResponse {
        if (db.fetchCount(DOCUMENT, belongsTo(ownerId)) >= most) throw TooManyDocumentsException(most)

        return db.update(DOCUMENT)
            .set(DOCUMENT.OWNER_TYPE, owner.name)
            .set(DOCUMENT.OWNER_ID, ownerId)
            .set(DOCUMENT.DELETE_AFTER, endDate())
            .where(DOCUMENT.ID.eq(id))
            .and(DOCUMENT.OWNER_ID.isNull)
            .returning()
            .fetchSingle { it.toResponse() }
    }

    override fun of(ownerId: UUID): List<DocumentResponse> = db.selectFrom(DOCUMENT)
        .where(belongsTo(ownerId))
        .orderBy(DOCUMENT.ID)
        .fetch { it.toResponse() }

    override fun open(id: UUID, ownerId: UUID, adminId: UUID): OpenedDocument {
        val document = transaction.execute { recordOpening(id, ownerId, adminId) }
        val bytes = storage.read(DOCUMENTS, "$id") ?: throw DocumentNotFoundException()
        return OpenedDocument(id, DocumentType.valueOf(document.type), bytes)
    }

    @Transactional(propagation = Propagation.MANDATORY)
    override fun hold(ownerId: UUID): Int = change(belongsTo(ownerId), deleteAfter = null)

    @Transactional(propagation = Propagation.MANDATORY)
    override fun release(ownerId: UUID) {
        change(belongsTo(ownerId), deleteAfter = endDate())
    }

    @Transactional(propagation = Propagation.MANDATORY)
    override fun delete(id: UUID, ownerId: UUID) {
        val deleted = change(belongsTo(ownerId).and(DOCUMENT.ID.eq(id)), deleteAfter = OffsetDateTime.now())
        if (deleted == 0) throw DocumentNotFoundException()
    }

    @Transactional(propagation = Propagation.MANDATORY)
    override fun deleteAll(ownerId: UUID) {
        change(belongsTo(ownerId), deleteAfter = OffsetDateTime.now())
    }

    private fun recordOpening(id: UUID, ownerId: UUID, adminId: UUID): DocumentRecord {
        val document = db.fetchOne(DOCUMENT, belongsTo(ownerId).and(DOCUMENT.ID.eq(id)))
            ?: throw DocumentNotFoundException()
        auditLog.record(adminId, "DOCUMENT_OPENED", document.ownerType!!, ownerId, mapOf("document" to "$id"))
        return document
    }

    private fun change(documents: Condition, deleteAfter: OffsetDateTime?): Int = db.update(DOCUMENT)
        .set(DOCUMENT.DELETE_AFTER, deleteAfter)
        .where(documents)
        .execute()

    private fun belongsTo(ownerId: UUID): Condition = DOCUMENT.OWNER_ID.eq(ownerId)
        .and(DOCUMENT.DELETE_AFTER.isNull.or(DOCUMENT.DELETE_AFTER.gt(OffsetDateTime.now())))

    private fun endDate() = OffsetDateTime.now().plus(properties.keepFor)

    private fun photoIn(file: Resource): Resource = try {
        ByteArrayResource(photos.process(file).fullSize)
    } catch (e: NotAPhotoException) {
        throw DocumentNotAcceptedException(e)
    }

    private fun Resource.isPdf() = inputStream.use { it.readNBytes(PDF_START.size) }.contentEquals(PDF_START)

    private fun DocumentRecord.toResponse() = DocumentResponse(id!!, DocumentType.valueOf(type), addedAt!!)

    private companion object {
        val TIME_TO_ATTACH: Duration = Duration.ofHours(1)
        val PDF_START = "%PDF-".toByteArray()
    }
}
