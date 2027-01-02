package com.upatayo.listings.internal.landlord

import com.upatayo.ApiTest
import com.upatayo.listings.internal.addHome
import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.DELETED_PHOTO
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.db.tables.references.LISTING_PHOTO
import org.jooq.DSLContext
import org.junit.jupiter.api.BeforeEach
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.mock.web.MockHttpServletResponse
import org.springframework.mock.web.MockMultipartFile
import org.springframework.test.web.servlet.multipart
import org.springframework.test.web.servlet.request
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper
import java.util.UUID

abstract class LandlordTest : ApiTest() {

    @Autowired
    protected lateinit var db: DSLContext

    @Autowired
    protected lateinit var json: JsonMapper

    @BeforeEach
    fun startWithoutHomes() {
        db.deleteFrom(DELETED_PHOTO).execute()
        db.deleteFrom(LISTING_PHOTO).execute()
        db.deleteFrom(LISTING).execute()
        listOf(ANA, BEN).forEach { customers.addPerson(it, "$it@upatayo.test") }
    }

    protected fun newAccount(person: String = ANA): UUID = send(
        HttpMethod.POST,
        "/api/v1/landlord-accounts",
        mapOf("name" to "Cruz Rentals", "kind" to "INDIVIDUAL"),
        person,
    ).body().id()

    protected fun newDraft(): UUID =
        send(HttpMethod.POST, "/api/v1/landlord-accounts/${newAccount()}/homes").body().id()

    protected fun liveHome(change: ListingRecord.() -> Unit = {}): UUID {
        val account = newAccount()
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

    protected fun upload(home: UUID, file: ByteArray, person: String? = ANA): MockHttpServletResponse = mockMvc
        .multipart("$HOMES/$home/photos") {
            file(MockMultipartFile("file", "photo.jpg", "image/jpeg", file))
            person?.let { signedInAs(it) }
        }
        .andReturn()
        .response

    protected fun send(
        method: HttpMethod,
        address: String,
        body: Any? = null,
        person: String? = ANA,
    ): MockHttpServletResponse = mockMvc.request(method, address) {
        person?.let { signedInAs(it) }
        body?.let {
            contentType = MediaType.APPLICATION_JSON
            content = json.writeValueAsString(it)
        }
    }.andReturn().response

    protected fun act(home: UUID, action: String) = send(HttpMethod.POST, "$HOMES/$home/$action")

    protected fun open(home: UUID): JsonNode = send(HttpMethod.GET, "$HOMES/$home").body()

    protected fun statusOf(home: UUID): String = open(home)["status"].asString()

    protected fun read(home: UUID): ListingRecord = db.selectFrom(LISTING).where(LISTING.ID.eq(home)).fetchSingle()

    protected fun isPublic(home: UUID) = send(HttpMethod.GET, "/api/v1/homes/$home", person = null).status == 200

    protected fun MockHttpServletResponse.body(): JsonNode = json.readTree(contentAsByteArray)

    protected fun MockHttpServletResponse.errors(): Map<String, String> =
        body()["errors"].properties().associate { it.key to it.value.asString() }

    protected fun JsonNode.id(): UUID = UUID.fromString(this["id"].asString())

    protected companion object {
        const val HOMES = "/api/v1/landlord-homes"
        const val ANA = "ana-rents-out"
        const val BEN = "ben-rents-out"
    }
}
