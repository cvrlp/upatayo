package com.upatayo.listings.internal.landlord

import com.upatayo.documents.DocumentOwner
import com.upatayo.documents.DocumentResponse
import com.upatayo.documents.Documents
import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.APPROVED_VERSION
import com.upatayo.listings.internal.homes.ListingAction.CHANGE_PROOF
import com.upatayo.listings.internal.homes.Listings
import org.jooq.DSLContext
import org.jooq.impl.DSL.jsonbGetAttributeAsText
import org.springframework.core.io.Resource
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.support.TransactionTemplate
import java.util.UUID

@Service
class HomeProof(
    private val db: DSLContext,
    private val documents: Documents,
    private val listings: Listings,
    private val transaction: TransactionTemplate,
) {

    fun add(homeId: UUID, file: Resource): DocumentResponse {
        val id = documents.upload(file)
        return transaction.execute {
            listings.reopen(listings.lockFor(CHANGE_PROOF, homeId))
            documents.attach(id, DocumentOwner.HOME, homeId, MOST_FILES)
        }
    }

    @Transactional
    fun delete(homeId: UUID, documentId: UUID) {
        listings.reopen(listings.lockFor(CHANGE_PROOF, homeId))
        documents.delete(documentId, homeId)
    }

    fun isMissing(home: ListingRecord): Boolean = documents.of(home.id!!).isEmpty() && !isApproved(home)

    private fun isApproved(home: ListingRecord) = db.fetchExists(
        APPROVED_VERSION,
        APPROVED_VERSION.LISTING_ID.eq(home.id),
        jsonbGetAttributeAsText(APPROVED_VERSION.DETAILS, HomeDetails::barangayCode.name).eq(home.barangayCode),
        jsonbGetAttributeAsText(APPROVED_VERSION.DETAILS, HomeDetails::streetAddress.name).eq(home.streetAddress),
    )

    private companion object {
        const val MOST_FILES = 10
    }
}
