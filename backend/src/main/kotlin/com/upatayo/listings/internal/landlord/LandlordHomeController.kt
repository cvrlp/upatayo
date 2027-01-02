package com.upatayo.listings.internal.landlord

import com.upatayo.documents.DocumentResponse
import com.upatayo.identity.CurrentUser
import com.upatayo.listings.internal.homes.ListingAction
import com.upatayo.listings.internal.homes.ListingStatus
import com.upatayo.listings.internal.homes.Listings
import com.upatayo.listings.internal.photos.PhotoResponse
import com.upatayo.listings.internal.places.PlaceResponse
import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

data class LandlordHomeCard(
    val id: UUID,
    val status: ListingStatus,
    val title: String?,
    val spot: String?,
    val rentCentavos: Long?,
    val photo: PhotoResponse?,
)

data class LandlordHomePageResponse(val homes: List<LandlordHomeCard>, val next: UUID?)

data class LandlordHomeResponse(
    val id: UUID,
    val landlordAccountId: UUID,
    val status: ListingStatus,
    val adminNote: String?,
    val city: PlaceResponse?,
    val barangay: PlaceResponse?,
    val details: HomeDetails,
    val terms: HomeTerms,
    val serviceFeeBasisPoints: Long,
    val photos: List<PhotoResponse>,
    val proof: List<DocumentResponse>,
)

@RestController
class LandlordHomeController(
    private val homes: LandlordHomes,
    private val listings: Listings,
    private val access: HomeAccess,
) {

    @PostMapping("/api/v1/landlord-accounts/{accountId}/homes")
    @ResponseStatus(HttpStatus.CREATED)
    fun startHome(user: CurrentUser, @PathVariable accountId: UUID): LandlordHomeResponse {
        access.checkAccount(user, accountId)
        return homes.open(listings.startDraft(accountId))
    }

    @GetMapping("/api/v1/landlord-accounts/{accountId}/homes")
    fun getLandlordHomes(
        user: CurrentUser,
        @PathVariable accountId: UUID,
        @RequestParam after: UUID?,
    ): LandlordHomePageResponse {
        access.checkAccount(user, accountId)
        return homes.of(accountId, after)
    }

    @GetMapping("/api/v1/landlord-homes/{id}")
    fun getLandlordHome(user: CurrentUser, @PathVariable id: UUID): LandlordHomeResponse {
        access.check(user, id)
        return homes.open(id)
    }

    @PutMapping("/api/v1/landlord-homes/{id}/details")
    fun changeHomeDetails(
        user: CurrentUser,
        @PathVariable id: UUID,
        @Valid @RequestBody details: HomeDetails,
    ): LandlordHomeResponse = change(user, id) { homes.changeDetails(id, details) }

    @PutMapping("/api/v1/landlord-homes/{id}/terms")
    fun changeHomeTerms(
        user: CurrentUser,
        @PathVariable id: UUID,
        @Valid @RequestBody terms: HomeTerms,
    ): LandlordHomeResponse = change(user, id) { homes.changeTerms(id, terms) }

    @PostMapping("/api/v1/landlord-homes/{id}/submit")
    fun submitHome(user: CurrentUser, @PathVariable id: UUID): LandlordHomeResponse =
        change(user, id) { homes.submit(id) }

    @PostMapping("/api/v1/landlord-homes/{id}/withdraw")
    fun withdrawHome(user: CurrentUser, @PathVariable id: UUID): LandlordHomeResponse =
        change(user, id) { listings.change(id, ListingAction.WITHDRAW) }

    @PostMapping("/api/v1/landlord-homes/{id}/pause")
    fun pauseHome(user: CurrentUser, @PathVariable id: UUID): LandlordHomeResponse =
        change(user, id) { listings.change(id, ListingAction.PAUSE) }

    @PostMapping("/api/v1/landlord-homes/{id}/resume")
    fun resumeHome(user: CurrentUser, @PathVariable id: UUID): LandlordHomeResponse =
        change(user, id) { listings.change(id, ListingAction.RESUME) }

    @PostMapping("/api/v1/landlord-homes/{id}/mark-rented")
    fun markHomeRented(user: CurrentUser, @PathVariable id: UUID): LandlordHomeResponse =
        change(user, id) { listings.change(id, ListingAction.MARK_RENTED) }

    @DeleteMapping("/api/v1/landlord-homes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun removeHome(user: CurrentUser, @PathVariable id: UUID) {
        access.check(user, id)
        homes.remove(id)
    }

    private fun change(user: CurrentUser, id: UUID, action: () -> Unit): LandlordHomeResponse {
        access.check(user, id)
        action()
        return homes.open(id)
    }
}
