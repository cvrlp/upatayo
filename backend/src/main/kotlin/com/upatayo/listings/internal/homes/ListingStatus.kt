package com.upatayo.listings.internal.homes

import com.upatayo.listings.internal.homes.ListingStatus.DRAFT
import com.upatayo.listings.internal.homes.ListingStatus.IN_REVIEW
import com.upatayo.listings.internal.homes.ListingStatus.PAUSED
import com.upatayo.listings.internal.homes.ListingStatus.PUBLISHED
import com.upatayo.listings.internal.homes.ListingStatus.REMOVED
import com.upatayo.listings.internal.homes.ListingStatus.RENTED
import org.springframework.http.HttpStatus
import org.springframework.web.ErrorResponseException

enum class ListingStatus { DRAFT, IN_REVIEW, PUBLISHED, RENTED, PAUSED, REMOVED }

enum class ListingAction(val from: Set<ListingStatus>, val to: ListingStatus? = null) {
    SUBMIT(from = setOf(DRAFT), to = IN_REVIEW),
    WITHDRAW(from = setOf(IN_REVIEW), to = DRAFT),
    RETURN(from = setOf(IN_REVIEW), to = DRAFT),
    APPROVE(from = setOf(IN_REVIEW), to = PUBLISHED),
    PAUSE(from = setOf(PUBLISHED), to = PAUSED),
    MARK_RENTED(from = setOf(PUBLISHED, PAUSED), to = RENTED),
    RESUME(from = setOf(PAUSED, RENTED), to = PUBLISHED),
    CHANGE_DETAILS(from = setOf(DRAFT, PUBLISHED, PAUSED, RENTED), to = DRAFT),
    CHANGE_TERMS(from = setOf(DRAFT, PUBLISHED, PAUSED, RENTED)),
    CHANGE_PROOF(from = setOf(DRAFT)),
    REMOVE(from = setOf(DRAFT, IN_REVIEW, PUBLISHED, RENTED, PAUSED), to = REMOVED),
}

fun ListingStatus.after(action: ListingAction): ListingStatus =
    if (this in action.from) action.to ?: this else throw ListingActionNotAllowedException()

class ListingActionNotAllowedException : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("This is not possible right now")
        setDetail("The home may have changed. Open it again to see its current state.")
    }
}
