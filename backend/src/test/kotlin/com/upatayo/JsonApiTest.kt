package com.upatayo

import org.jooq.DSLContext
import org.junit.jupiter.api.BeforeEach
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.mock.web.MockHttpServletResponse
import org.springframework.mock.web.MockMultipartFile
import org.springframework.test.web.servlet.MockHttpServletRequestDsl
import org.springframework.test.web.servlet.multipart
import org.springframework.test.web.servlet.request
import tools.jackson.databind.JsonNode
import tools.jackson.databind.json.JsonMapper
import java.util.UUID

abstract class JsonApiTest : ApiTest() {

    @Autowired
    protected lateinit var db: DSLContext

    @Autowired
    protected lateinit var json: JsonMapper

    @BeforeEach
    fun addPeople() {
        listOf(ANA, BEN).forEach { customers.addPerson(it, "$it@upatayo.test") }
        listOf(MIA, LEO).forEach { staff.addPerson(it, "$it@upatayo.test") }
    }

    protected fun send(
        method: HttpMethod,
        address: String,
        body: Any? = null,
        person: String? = ANA,
    ): MockHttpServletResponse = call(method, address, body) { person?.let { signedInAs(it) } }

    protected fun asAdmin(
        method: HttpMethod,
        address: String,
        body: Any? = null,
        admin: String = MIA,
    ): MockHttpServletResponse = call(method, address, body) { signedInAsStaff(admin) }

    protected fun sendFile(address: String, file: ByteArray, person: String? = ANA): MockHttpServletResponse = mockMvc
        .multipart(address) {
            file(MockMultipartFile("file", "file.jpg", "image/jpeg", file))
            person?.let { signedInAs(it) }
        }
        .andReturn()
        .response

    protected fun newAccount(person: String = ANA): UUID = send(
        HttpMethod.POST,
        "/api/v1/landlord-accounts",
        mapOf("name" to "Cruz Rentals", "kind" to "INDIVIDUAL"),
        person,
    ).body().id()

    protected fun idOf(admin: String): UUID = asAdmin(HttpMethod.GET, "/api/v1/admin/me", admin = admin).body().id()

    protected fun entriesOf(subjectType: String, subject: UUID): List<Triple<Any?, Any?, Any?>> = db.fetch(
        """
        select staff_id, action, details::text
        from audit.entry
        where subject_type = ? and subject_id = ?
        order by id
        """,
        subjectType,
        subject,
    ).map { Triple(it[0], it[1], it[2]) }

    protected fun MockHttpServletResponse.body(): JsonNode = json.readTree(contentAsByteArray)

    protected fun MockHttpServletResponse.errors(): Map<String, String> =
        body()["errors"].properties().associate { it.key to it.value.asString() }

    protected fun JsonNode.id(): UUID = UUID.fromString(this["id"].asString())

    private fun call(
        method: HttpMethod,
        address: String,
        body: Any?,
        person: MockHttpServletRequestDsl.() -> Unit,
    ): MockHttpServletResponse = mockMvc.request(method, address) {
        person()
        body?.let {
            contentType = MediaType.APPLICATION_JSON
            content = json.writeValueAsString(it)
        }
    }.andReturn().response

    protected companion object {
        const val ANA = "ana-rents-out"
        const val BEN = "ben-rents-out"
        const val MIA = "mia-checks-homes"
        const val LEO = "leo-checks-homes"
    }
}
