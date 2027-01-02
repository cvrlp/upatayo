package com.upatayo.listings.internal.landlord

import com.upatayo.identity.CurrentUser
import com.upatayo.identity.LandlordAccess
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.homes.ListingNotFoundException
import com.upatayo.listings.internal.homes.ListingStatus
import org.jooq.DSLContext
import org.springframework.stereotype.Component
import java.util.UUID

@Component
class HomeAccess(private val db: DSLContext, private val landlords: LandlordAccess) {

    fun check(user: CurrentUser, homeId: UUID) {
        val accountId = db.select(LISTING.LANDLORD_ACCOUNT_ID)
            .from(LISTING)
            .where(LISTING.ID.eq(homeId))
            .and(LISTING.STATUS.ne(ListingStatus.REMOVED.name))
            .fetchOne { it.value1() }

        if (accountId == null || !landlords.isMember(user.id, accountId)) throw ListingNotFoundException()
    }

    fun checkAccount(user: CurrentUser, accountId: UUID) {
        landlords.roleOf(user.id, accountId)
    }
}
