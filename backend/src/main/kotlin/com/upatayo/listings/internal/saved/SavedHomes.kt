package com.upatayo.listings.internal.saved

import com.upatayo.listings.internal.db.tables.references.SAVED_HOME
import com.upatayo.listings.internal.search.HomeNotAvailableException
import com.upatayo.listings.internal.search.HomeSearch
import org.jooq.DSLContext
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.web.ErrorResponseException
import java.util.UUID

class TooManySavedHomesException(most: Int) : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("Too many saved homes")
        setDetail("You can save up to $most homes. Remove one first.")
    }
}

@Service
class SavedHomes(private val db: DSLContext, private val search: HomeSearch) {

    fun save(userId: UUID, homeId: UUID) {
        val saved = idsOf(userId)
        if (homeId in saved) return
        if (search.cardsOf(listOf(homeId)).isEmpty()) throw HomeNotAvailableException()
        if (saved.size >= MOST_HOMES) throw TooManySavedHomesException(MOST_HOMES)

        db.insertInto(SAVED_HOME)
            .set(SAVED_HOME.USER_ID, userId)
            .set(SAVED_HOME.LISTING_ID, homeId)
            .onConflictDoNothing()
            .execute()
    }

    fun remove(userId: UUID, homeId: UUID) {
        db.deleteFrom(SAVED_HOME)
            .where(SAVED_HOME.USER_ID.eq(userId))
            .and(SAVED_HOME.LISTING_ID.eq(homeId))
            .execute()
    }

    fun of(userId: UUID): List<SavedHome> {
        val ids = idsOf(userId)
        val cards = search.cardsOf(ids)
        return ids.map { SavedHome(id = it, home = cards[it]) }
    }

    fun idsOf(userId: UUID): List<UUID> = db.select(SAVED_HOME.LISTING_ID)
        .from(SAVED_HOME)
        .where(SAVED_HOME.USER_ID.eq(userId))
        .orderBy(SAVED_HOME.SAVED_AT.desc(), SAVED_HOME.LISTING_ID.desc())
        .fetch { it.value1()!! }

    private companion object {
        const val MOST_HOMES = 200
    }
}
