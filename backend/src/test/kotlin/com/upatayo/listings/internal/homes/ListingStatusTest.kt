package com.upatayo.listings.internal.homes

import com.upatayo.listings.internal.homes.ListingAction.APPROVE
import com.upatayo.listings.internal.homes.ListingAction.CHANGE_DETAILS
import com.upatayo.listings.internal.homes.ListingAction.CHANGE_PROOF
import com.upatayo.listings.internal.homes.ListingAction.CHANGE_TERMS
import com.upatayo.listings.internal.homes.ListingAction.MARK_RENTED
import com.upatayo.listings.internal.homes.ListingAction.PAUSE
import com.upatayo.listings.internal.homes.ListingAction.REMOVE
import com.upatayo.listings.internal.homes.ListingAction.RESUME
import com.upatayo.listings.internal.homes.ListingAction.RETURN
import com.upatayo.listings.internal.homes.ListingAction.SUBMIT
import com.upatayo.listings.internal.homes.ListingAction.WITHDRAW
import com.upatayo.listings.internal.homes.ListingStatus.DRAFT
import com.upatayo.listings.internal.homes.ListingStatus.IN_REVIEW
import com.upatayo.listings.internal.homes.ListingStatus.PAUSED
import com.upatayo.listings.internal.homes.ListingStatus.PUBLISHED
import com.upatayo.listings.internal.homes.ListingStatus.REMOVED
import com.upatayo.listings.internal.homes.ListingStatus.RENTED
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.http.HttpStatus
import kotlin.test.assertEquals

class ListingStatusTest {

    private val allowed = mapOf(
        DRAFT to mapOf(
            SUBMIT to IN_REVIEW,
            CHANGE_DETAILS to DRAFT,
            CHANGE_TERMS to DRAFT,
            CHANGE_PROOF to DRAFT,
            REMOVE to REMOVED,
        ),
        IN_REVIEW to mapOf(WITHDRAW to DRAFT, RETURN to DRAFT, APPROVE to PUBLISHED, REMOVE to REMOVED),
        PUBLISHED to mapOf(
            PAUSE to PAUSED,
            MARK_RENTED to RENTED,
            CHANGE_DETAILS to DRAFT,
            CHANGE_TERMS to PUBLISHED,
            REMOVE to REMOVED,
        ),
        PAUSED to mapOf(
            RESUME to PUBLISHED,
            MARK_RENTED to RENTED,
            CHANGE_DETAILS to DRAFT,
            CHANGE_TERMS to PAUSED,
            REMOVE to REMOVED,
        ),
        RENTED to mapOf(RESUME to PUBLISHED, CHANGE_DETAILS to DRAFT, CHANGE_TERMS to RENTED, REMOVE to REMOVED),
        REMOVED to emptyMap(),
    )

    @Test
    fun `every state and action`() {
        for (status in ListingStatus.entries) {
            for (action in ListingAction.entries) {
                val next = allowed.getValue(status)[action]
                if (next != null) {
                    assertEquals(next, status.after(action), "$status, $action")
                } else {
                    val refusal = assertThrows<ListingActionNotAllowedException>("$status, $action") {
                        status.after(action)
                    }
                    assertEquals(HttpStatus.CONFLICT, refusal.statusCode)
                }
            }
        }
    }
}
