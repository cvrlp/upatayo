package com.upatayo.listings.internal.landlord

import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.platform.smallPhoto
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.beans.factory.annotation.Qualifier
import org.springframework.http.HttpMethod
import org.springframework.http.MediaType
import org.springframework.mock.web.MockHttpServletResponse
import org.springframework.mock.web.MockMultipartFile
import org.springframework.test.web.servlet.MockHttpServletRequestDsl
import org.springframework.test.web.servlet.multipart
import org.springframework.test.web.servlet.request
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping
import java.util.UUID
import kotlin.test.assertEquals

class LandlordAccessTest : LandlordTest() {

    @Autowired
    @Qualifier("requestMappingHandlerMapping")
    private lateinit var mappings: RequestMappingHandlerMapping

    private val addresses by lazy {
        mappings.handlerMethods.keys.flatMap { mapping ->
            mapping.patternValues
                .filter { it.startsWith(HOMES) || it == "/api/v1/landlord-accounts/{accountId}/homes" }
                .map { mapping.methodsCondition.methods.single().asHttpMethod() to it }
        }
    }

    @Test
    fun `someone else's home looks like a home that does not exist`() {
        val home = liveHome()
        val before = open(home)

        forEachAddress(home) { method, address ->
            val real = call(method, address) { signedInAs(BEN) }
            val madeUp = call(method, address.replace("$home", "$NOBODY")) { signedInAs(BEN) }

            assertEquals(404, real.status, "$method $address")
            assertEquals(madeUp.body()["title"], real.body()["title"], "$method $address")
            assertEquals(madeUp.body()["detail"], real.body()["detail"], "$method $address")
        }

        assertEquals(before, open(home))
        assertEquals(1, db.fetchCount(LISTING))
    }

    @Test
    fun `visitors and staff cannot manage homes`() {
        staff.addPerson("admin-1", "admin@upatayo.test")

        forEachAddress(liveHome()) { method, address ->
            assertEquals(401, call(method, address).status, "$method $address")
            assertEquals(403, call(method, address) { signedInAsStaff("admin-1") }.status, "$method $address")
        }
    }

    private fun forEachAddress(home: UUID, check: (HttpMethod, String) -> Unit) {
        assertEquals(16, addresses.size)
        val account = read(home).landlordAccountId
        val photo = open(home)["photos"][0].id()
        addresses.forEach { (method, address) ->
            val known = mapOf(
                "accountId" to account,
                "id" to home,
                "photoId" to photo,
                "documentId" to UUID.randomUUID(),
            )
            check(method, known.entries.fold(address) { text, (name, id) -> text.replace("{$name}", "$id") })
        }
    }

    private fun call(
        method: HttpMethod,
        address: String,
        person: MockHttpServletRequestDsl.() -> Unit = {},
    ): MockHttpServletResponse {
        val sendsFile = method == HttpMethod.POST && (address.endsWith("/photos") || address.endsWith("/proof"))
        val reply = if (sendsFile) {
            mockMvc.multipart(address) {
                file(MockMultipartFile("file", smallPhoto))
                person()
            }
        } else {
            mockMvc.request(method, address) {
                contentType = MediaType.APPLICATION_JSON
                content = """{"photoIds": []}"""
                person()
            }
        }
        return reply.andReturn().response
    }

    private companion object {
        val NOBODY: UUID = UUID.fromString("00000000-0000-4000-8000-0000000000ff")
    }
}
