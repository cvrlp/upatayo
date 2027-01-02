package com.upatayo.listings.internal.reviews

import com.upatayo.documents.Documents
import com.upatayo.identity.CurrentUser
import com.upatayo.identity.VerificationStatus
import com.upatayo.listings.internal.landlord.HomeDetails
import com.upatayo.listings.internal.landlord.LandlordHomeResponse
import com.upatayo.listings.internal.photos.PhotoResponse
import com.upatayo.listings.internal.places.PlaceResponse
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

data class HomeReviewCard(
    val id: UUID,
    val title: String,
    val spot: String,
    val photo: PhotoResponse?,
    val submittedAt: OffsetDateTime,
    val isNew: Boolean,
)

data class HomeReviewPageResponse(val homes: List<HomeReviewCard>, val total: Int, val next: UUID?)

data class ApprovedVersion(
    val approvedAt: OffsetDateTime,
    val barangay: PlaceResponse,
    val details: HomeDetails,
    val photoIds: List<UUID>,
)

data class AdminHomeResponse(
    val home: LandlordHomeResponse,
    val revision: Int,
    val landlordName: String,
    val landlordVerification: VerificationStatus,
    val submittedAt: OffsetDateTime?,
    val lastApproved: ApprovedVersion?,
)

data class ApproveHomeRequest(val revision: Int)

class ReturnHomeRequest(val revision: Int, reason: String) {

    @field:Size(min = 10, max = 1000, message = REASON_LENGTH)
    @field:Pattern(regexp = SEVERAL_LINES, message = HIDDEN_CHARACTERS)
    val reason: String = reason.cleaned()
}

class RemoveHomeRequest(reason: String) {

    @field:Size(min = 10, max = 1000, message = REASON_LENGTH)
    @field:Pattern(regexp = SEVERAL_LINES, message = HIDDEN_CHARACTERS)
    val reason: String = reason.cleaned()
}

@RestController
class HomeReviewController(private val reviews: HomeReviews, private val documents: Documents) {

    @GetMapping("/api/v1/admin/home-reviews")
    fun getHomeReviews(@RequestParam after: UUID?): HomeReviewPageResponse = reviews.waiting(after)

    @GetMapping("/api/v1/admin/homes/{id}")
    fun getHomeForAdmin(@PathVariable id: UUID): AdminHomeResponse = reviews.open(id)

    @GetMapping(
        "/api/v1/admin/homes/{id}/proof/{documentId}",
        produces = [MediaType.IMAGE_JPEG_VALUE, MediaType.APPLICATION_PDF_VALUE],
    )
    fun openHomeProof(
        admin: CurrentUser,
        @PathVariable id: UUID,
        @PathVariable documentId: UUID,
    ): ResponseEntity<Resource> = documents.open(documentId, ownerId = id, adminId = admin.id).toReply()

    @PostMapping("/api/v1/admin/homes/{id}/approve")
    fun approveHome(
        admin: CurrentUser,
        @PathVariable id: UUID,
        @Valid @RequestBody decision: ApproveHomeRequest,
    ): AdminHomeResponse {
        reviews.approve(id, decision.revision, admin.id)
        return reviews.open(id)
    }

    @PostMapping("/api/v1/admin/homes/{id}/return")
    fun returnHome(
        admin: CurrentUser,
        @PathVariable id: UUID,
        @Valid @RequestBody decision: ReturnHomeRequest,
    ): AdminHomeResponse {
        reviews.giveBack(id, decision.revision, decision.reason, admin.id)
        return reviews.open(id)
    }

    @PostMapping("/api/v1/admin/homes/{id}/remove")
    fun removeHomeAsAdmin(
        admin: CurrentUser,
        @PathVariable id: UUID,
        @Valid @RequestBody decision: RemoveHomeRequest,
    ): AdminHomeResponse {
        reviews.remove(id, decision.reason, admin.id)
        return reviews.open(id)
    }
}
