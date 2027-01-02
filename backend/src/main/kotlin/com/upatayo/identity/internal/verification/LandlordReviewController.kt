package com.upatayo.identity.internal.verification

import com.upatayo.documents.Documents
import com.upatayo.identity.CurrentUser
import com.upatayo.identity.LandlordKind
import com.upatayo.platform.HIDDEN_CHARACTERS
import com.upatayo.platform.REASON_LENGTH
import com.upatayo.platform.SEVERAL_LINES
import com.upatayo.platform.cleaned
import jakarta.validation.Valid
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import org.springframework.core.io.Resource
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController
import java.time.OffsetDateTime
import java.util.UUID

data class LandlordReviewCard(val id: UUID, val name: String, val kind: LandlordKind, val sentAt: OffsetDateTime)

data class LandlordReviewPageResponse(val landlords: List<LandlordReviewCard>, val total: Int, val next: UUID?)

data class AdminLandlordResponse(
    val id: UUID,
    val name: String,
    val kind: LandlordKind,
    val ownerEmails: List<String>,
    val createdAt: OffsetDateTime,
    val verification: VerificationResponse,
)

data class ApproveLandlordRequest(val revision: Int)

class ReturnLandlordRequest(val revision: Int, reason: String) {

    @field:Size(min = 10, max = 1000, message = REASON_LENGTH)
    @field:Pattern(regexp = SEVERAL_LINES, message = HIDDEN_CHARACTERS)
    val reason: String = reason.cleaned()
}

@RestController
class LandlordReviewController(private val verifications: Verifications, private val documents: Documents) {

    @GetMapping("/api/v1/admin/landlord-reviews")
    fun getLandlordReviews(@RequestParam after: UUID?): LandlordReviewPageResponse = verifications.waiting(after)

    @GetMapping("/api/v1/admin/landlords/{id}")
    fun getLandlordForAdmin(@PathVariable id: UUID): AdminLandlordResponse = verifications.open(id)

    @GetMapping(
        "/api/v1/admin/landlords/{id}/documents/{documentId}",
        produces = [MediaType.IMAGE_JPEG_VALUE, MediaType.APPLICATION_PDF_VALUE],
    )
    fun openIdentityDocument(
        admin: CurrentUser,
        @PathVariable id: UUID,
        @PathVariable documentId: UUID,
    ): ResponseEntity<Resource> = documents.open(documentId, ownerId = id, adminId = admin.id).toReply()

    @PostMapping("/api/v1/admin/landlords/{id}/approve")
    fun approveLandlord(
        admin: CurrentUser,
        @PathVariable id: UUID,
        @Valid @RequestBody decision: ApproveLandlordRequest,
    ): AdminLandlordResponse {
        verifications.approve(id, decision.revision, admin.id)
        return verifications.open(id)
    }

    @PostMapping("/api/v1/admin/landlords/{id}/return")
    fun returnLandlord(
        admin: CurrentUser,
        @PathVariable id: UUID,
        @Valid @RequestBody decision: ReturnLandlordRequest,
    ): AdminLandlordResponse {
        verifications.giveBack(id, decision.revision, decision.reason, admin.id)
        return verifications.open(id)
    }
}
