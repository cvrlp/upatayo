package com.upatayo.listings.internal.photos

import com.upatayo.listings.internal.db.tables.references.DELETED_PHOTO
import com.upatayo.listings.internal.db.tables.references.KEPT_PHOTO
import org.jooq.DSLContext
import org.springframework.scheduling.annotation.Scheduled
import org.springframework.stereotype.Component
import org.springframework.transaction.support.TransactionTemplate

@Component
class PhotoCleanup(
    private val db: DSLContext,
    private val files: PhotoFiles,
    private val transaction: TransactionTemplate,
) {

    @Scheduled(fixedDelayString = "\${upatayo.photos.delete-files-every}")
    fun run() {
        do {
            val deleted = transaction.execute { deleteNext() }
        } while (deleted == true)
    }

    private fun deleteNext(): Boolean {
        val photo = db.selectFrom(DELETED_PHOTO)
            .orderBy(DELETED_PHOTO.DELETED_AT)
            .limit(1)
            .forUpdate()
            .skipLocked()
            .fetchOne()
            ?: return false

        val isKept = db.fetchExists(KEPT_PHOTO, KEPT_PHOTO.ID.eq(photo.id))
        if (isKept) files.deletePublic(photo.id) else files.delete(photo.id)
        photo.delete()
        return true
    }
}
