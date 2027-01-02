package com.upatayo.documents.internal

import com.upatayo.documents.internal.db.tables.references.DOCUMENT
import com.upatayo.platform.FileStorage
import com.upatayo.platform.StorageArea.DOCUMENTS
import org.jooq.DSLContext
import org.springframework.scheduling.annotation.Scheduled
import org.springframework.stereotype.Component
import org.springframework.transaction.support.TransactionTemplate
import java.time.OffsetDateTime

@Component
class DocumentCleanup(
    private val db: DSLContext,
    private val storage: FileStorage,
    private val transaction: TransactionTemplate,
) {

    @Scheduled(fixedDelayString = "\${upatayo.documents.delete-files-every}")
    fun run() {
        do {
            val deleted = transaction.execute { deleteNext() }
        } while (deleted == true)
    }

    private fun deleteNext(): Boolean {
        val document = db.selectFrom(DOCUMENT)
            .where(DOCUMENT.DELETE_AFTER.le(OffsetDateTime.now()))
            .orderBy(DOCUMENT.DELETE_AFTER)
            .limit(1)
            .forUpdate()
            .skipLocked()
            .fetchOne()
            ?: return false

        storage.delete(DOCUMENTS, "${document.id}")
        document.delete()
        return true
    }
}
