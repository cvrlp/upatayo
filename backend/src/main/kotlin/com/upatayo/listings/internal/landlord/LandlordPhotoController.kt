package com.upatayo.listings.internal.landlord

import com.upatayo.identity.CurrentUser
import com.upatayo.listings.internal.photos.PhotoResponse
import com.upatayo.listings.internal.photos.Photos
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestPart
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile
import java.util.UUID

data class PhotoOrderRequest(val photoIds: List<UUID>)

@RestController
class LandlordPhotoController(private val photos: Photos, private val access: HomeAccess) {

    @PostMapping("/api/v1/landlord-homes/{id}/photos", consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    @ResponseStatus(HttpStatus.CREATED)
    fun addHomePhoto(user: CurrentUser, @PathVariable id: UUID, @RequestPart file: MultipartFile): PhotoResponse {
        access.check(user, id)
        return photos.add(id, file.resource)
    }

    @PutMapping("/api/v1/landlord-homes/{id}/photos/order")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun reorderHomePhotos(user: CurrentUser, @PathVariable id: UUID, @RequestBody order: PhotoOrderRequest) {
        access.check(user, id)
        photos.reorder(id, order.photoIds)
    }

    @DeleteMapping("/api/v1/landlord-homes/{id}/photos/{photoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteHomePhoto(user: CurrentUser, @PathVariable id: UUID, @PathVariable photoId: UUID) {
        access.check(user, id)
        photos.delete(id, photoId)
    }
}
