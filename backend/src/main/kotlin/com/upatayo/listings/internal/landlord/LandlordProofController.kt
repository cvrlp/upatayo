package com.upatayo.listings.internal.landlord

import com.upatayo.documents.DocumentResponse
import com.upatayo.identity.CurrentUser
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestPart
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import java.util.UUID

@RestController
class LandlordProofController(private val proof: HomeProof, private val access: HomeAccess) {

    @PostMapping("/api/v1/landlord-homes/{id}/proof", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    @ResponseStatus(HttpStatus.CREATED)
    fun addHomeProof(user: CurrentUser, @PathVariable id: UUID, @RequestPart file: MultipartFile): DocumentResponse {
        access.check(user, id)
        return proof.add(id, file.resource)
    }

    @DeleteMapping("/api/v1/landlord-homes/{id}/proof/{documentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteHomeProof(user: CurrentUser, @PathVariable id: UUID, @PathVariable documentId: UUID) {
        access.check(user, id)
        proof.delete(id, documentId)
    }
}
