package com.upatayo.identity.internal.verification

import com.upatayo.documents.DocumentResponse
import com.upatayo.identity.CurrentUser
import com.upatayo.identity.LandlordAccess
import com.upatayo.identity.LandlordRole
import com.upatayo.identity.VerificationStatus
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.web.ErrorResponseException
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestPart
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import java.time.OffsetDateTime
import java.util.UUID

data class VerificationResponse(
    val status: VerificationStatus,
    val revision: Int,
    val sentAt: OffsetDateTime?,
    val reason: String?,
    val documents: List<DocumentResponse>,
)

class OnlyOwnerException : ErrorResponseException(HttpStatus.FORBIDDEN) {

    init {
        setTitle("Only the owner can do this")
        setDetail("Ask the owner of this landlord account to send their ID.")
    }
}

@RestController
class VerificationController(private val verifications: Verifications, private val landlords: LandlordAccess) {

    @GetMapping("/api/v1/landlord-accounts/{id}/verification")
    fun getVerification(user: CurrentUser, @PathVariable id: UUID): VerificationResponse {
        landlords.roleOf(user.id, id)
        return verifications.of(id)
    }

    @PostMapping(
        "/api/v1/landlord-accounts/{id}/verification/documents",
        consumes = [MediaType.MULTIPART_FORM_DATA_VALUE],
    )
    @ResponseStatus(HttpStatus.CREATED)
    fun addIdentityDocument(
        user: CurrentUser,
        @PathVariable id: UUID,
        @RequestPart file: MultipartFile,
    ): DocumentResponse {
        checkOwner(user, id)
        return verifications.addDocument(id, file.resource)
    }

    @DeleteMapping("/api/v1/landlord-accounts/{id}/verification/documents/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteIdentityDocument(user: CurrentUser, @PathVariable id: UUID, @PathVariable documentId: UUID) {
        checkOwner(user, id)
        verifications.deleteDocument(id, documentId)
    }

    @PostMapping("/api/v1/landlord-accounts/{id}/verification/submit")
    fun submitVerification(user: CurrentUser, @PathVariable id: UUID): VerificationResponse {
        checkOwner(user, id)
        verifications.submit(id)
        return verifications.of(id)
    }

    private fun checkOwner(user: CurrentUser, accountId: UUID) {
        if (landlords.roleOf(user.id, accountId) != LandlordRole.OWNER) throw OnlyOwnerException()
    }
}
