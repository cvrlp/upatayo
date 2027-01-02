package com.upatayo.listings.internal.landlord

import com.upatayo.documents.DocumentOwner
import com.upatayo.documents.DocumentResponse
import com.upatayo.documents.Documents
import com.upatayo.listings.internal.homes.ListingAction.CHANGE_PROOF
import com.upatayo.listings.internal.homes.Listings
import org.springframework.core.io.Resource
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.transaction.support.TransactionTemplate
import java.util.UUID

@Service
class HomeProof(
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

    private companion object {
        const val MOST_FILES = 10
    }
}
