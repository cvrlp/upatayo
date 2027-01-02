package com.upatayo.listings.internal.landlord

import com.upatayo.JsonApiTest
import com.upatayo.listings.internal.addHome
import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.DELETED_PHOTO
import com.upatayo.listings.internal.db.tables.references.KEPT_PHOTO
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.db.tables.references.LISTING_PHOTO
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.BeforeEach
import org.springframework.http.HttpMethod
import tools.jackson.databind.JsonNode
import java.util.UUID

abstract class LandlordTest : JsonApiTest() {

    @BeforeEach
    fun startWithoutHomes() {
        db.deleteFrom(DELETED_PHOTO).execute()
        db.deleteFrom(LISTING_PHOTO).execute()
        db.deleteFrom(LISTING).execute()
    }

    @AfterEach
    fun forgetKeptPhotos() {
        db.deleteFrom(KEPT_PHOTO).execute()
    }

    protected fun newDraft(): UUID =
        send(HttpMethod.POST, "/api/v1/landlord-accounts/${newAccount()}/homes").body().id()

    protected fun liveHome(change: ListingRecord.() -> Unit = {}): UUID {
        val account = newAccount().also { setIdentity(it, "VERIFIED") }
        return db.addHome("Corner flat") {
            landlordAccountId = account
            change()
        }.also { addPhotos(it, count = 3) }
    }

    protected fun addPhotos(home: UUID, count: Int, from: Int = 0): List<UUID> = List(count) { number ->
        db.insertInto(LISTING_PHOTO)
            .set(LISTING_PHOTO.LISTING_ID, home)
            .set(LISTING_PHOTO.POSITION, from + number)
            .set(LISTING_PHOTO.WIDTH, 1920)
            .set(LISTING_PHOTO.HEIGHT, 1280)
            .returning(LISTING_PHOTO.ID)
            .fetchSingle { it.id!! }
    }

    protected fun setIdentity(account: UUID, status: String) {
        db.execute("delete from identity.verification where landlord_account_id = ?", account)
        if (status == "NOT_SENT") return
        db.execute(
            """
            insert into identity.verification (landlord_account_id, status, decided_at, reason)
            select id, state, case when state <> 'WAITING' then now() end,
                case when state = 'RETURNED' then 'The name is hard to read.' end
            from (values (?::uuid, ?)) as new (id, state)
            """,
            account,
            status,
        )
    }

    protected fun addProof(home: UUID) {
        db.execute(
            """
            insert into documents.document (type, owner_type, owner_id, delete_after)
            values ('PDF', 'HOME', ?, now() + interval '90 days')
            """,
            home,
        )
    }

    protected fun upload(home: UUID, file: ByteArray, person: String? = ANA) =
        sendFile("$HOMES/$home/photos", file, person)

    protected fun act(home: UUID, action: String) = send(HttpMethod.POST, "$HOMES/$home/$action")

    protected fun open(home: UUID): JsonNode = send(HttpMethod.GET, "$HOMES/$home").body()

    protected fun statusOf(home: UUID): String = open(home)["status"].asString()

    protected fun read(home: UUID): ListingRecord = db.selectFrom(LISTING).where(LISTING.ID.eq(home)).fetchSingle()

    protected fun isPublic(home: UUID) = send(HttpMethod.GET, "/api/v1/homes/$home", person = null).status == 200

    protected companion object {
        const val HOMES = "/api/v1/landlord-homes"
    }
}
