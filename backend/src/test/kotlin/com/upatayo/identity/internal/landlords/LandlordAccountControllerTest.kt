package com.upatayo.identity.internal.landlords

import com.jayway.jsonpath.JsonPath
import com.upatayo.ApiTest
import com.upatayo.identity.LandlordAccess
import com.upatayo.identity.LandlordAccountNotFoundException
import com.upatayo.identity.LandlordRole
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.http.MediaType
import org.springframework.test.web.servlet.ResultActionsDsl
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import tools.jackson.databind.json.JsonMapper
import java.util.UUID
import kotlin.test.assertEquals

class LandlordAccountControllerTest : ApiTest() {

    @Autowired
    private lateinit var json: JsonMapper

    @Autowired
    private lateinit var landlordAccess: LandlordAccess

    private val maria = "maria-${UUID.randomUUID()}"
    private val juan = "juan-${UUID.randomUUID()}"

    @BeforeEach
    fun addPeople() {
        customers.addPerson(maria, "maria@upatayo.test")
        customers.addPerson(juan, "juan@upatayo.test")
    }

    @Test
    fun `creator becomes the owner`() {
        createAccount(name = "Cruz Rentals").andExpect {
            status { isCreated() }
            jsonPath("$.id") { isNotEmpty() }
            jsonPath("$.name") { value("Cruz Rentals") }
            jsonPath("$.kind") { value("INDIVIDUAL") }
            jsonPath("$.role") { value("OWNER") }
        }
    }

    @Test
    fun `my account appears in me`() {
        val id = createAccount(name = "Cruz Rentals", kind = "PROPERTY_MANAGER").id()

        mockMvc.get("/api/v1/me") { signedInAs(maria) }.andExpect {
            jsonPath("$.landlordAccounts.length()") { value(1) }
            jsonPath("$.landlordAccounts[0].accountId") { value(id) }
            jsonPath("$.landlordAccounts[0].name") { value("Cruz Rentals") }
            jsonPath("$.landlordAccounts[0].kind") { value("PROPERTY_MANAGER") }
            jsonPath("$.landlordAccounts[0].role") { value("OWNER") }
        }
    }

    @Test
    fun `a person can own several accounts`() {
        createAccount(name = "First")
        createAccount(name = "Second")

        mockMvc.get("/api/v1/me") { signedInAs(maria) }.andExpect {
            jsonPath("$.landlordAccounts.length()") { value(2) }
            jsonPath("$.landlordAccounts[0].name") { value("First") }
            jsonPath("$.landlordAccounts[1].name") { value("Second") }
        }
    }

    @Test
    fun `owner can open the account`() {
        val id = createAccount(name = "Cruz Rentals").id()

        openAccount(id, person = maria).andExpect {
            status { isOk() }
            jsonPath("$.id") { value(id) }
            jsonPath("$.role") { value("OWNER") }
        }
    }

    @Test
    fun `other people cannot see the account`() {
        val id = createAccount(name = "Cruz Rentals").id()

        openAccount(id, person = juan).andExpect {
            status { isNotFound() }
            jsonPath("$.title") { value("Landlord account not found") }
        }
        mockMvc.get("/api/v1/me") { signedInAs(juan) }.andExpect {
            jsonPath("$.landlordAccounts") { isEmpty() }
        }
    }

    @Test
    fun `unknown account`() {
        openAccount(UUID.randomUUID().toString(), person = maria).andExpect { status { isNotFound() } }
    }

    @Test
    fun `name is kept exactly`() {
        createAccount(name = "Peña Residences").andExpect { jsonPath("$.name") { value("Peña Residences") } }
    }

    @Test
    fun `outer spaces are removed`() {
        createAccount(name = "  Cruz Rentals  ").andExpect { jsonPath("$.name") { value("Cruz Rentals") } }
    }

    @Test
    fun `blank name is refused`() {
        createAccount(name = "   ").andExpectNameError("Enter a name.")
    }

    @Test
    fun `missing name is refused`() {
        createAccount(name = null).andExpectNameError("Enter a name.")
    }

    @Test
    fun `long name is refused`() {
        createAccount(name = "a".repeat(121)).andExpectNameError("Use 120 characters or fewer.")
        createAccount(name = " " + "a".repeat(120) + " ").andExpect { status { isCreated() } }
    }

    @Test
    fun `hidden characters are refused`() {
        createAccount(name = "Cruz\u0000Rentals").andExpectNameError("Remove line breaks and hidden characters.")
        createAccount(name = "Cruz\nRentals").andExpectNameError("Remove line breaks and hidden characters.")
    }

    @Test
    fun `missing kind is refused`() {
        createAccount(name = "Cruz Rentals", kind = null).andExpect {
            status { isBadRequest() }
            jsonPath("$.errors.kind") { value("Choose what kind of landlord you are.") }
        }
    }

    @Test
    fun `unknown kind is refused`() {
        createAccount(name = "Cruz Rentals", kind = "BROKER").andExpect { status { isBadRequest() } }
    }

    @Test
    fun `staff cannot create landlord accounts`() {
        staff.addPerson("admin-1", "admin@upatayo.test")
        mockMvc.post("/api/v1/landlord-accounts") {
            signedInAsStaff("admin-1")
            contentType = MediaType.APPLICATION_JSON
            content = """{"name":"Cruz Rentals","kind":"INDIVIDUAL"}"""
        }.andExpect { status { isForbidden() } }
    }

    @Test
    fun `other modules can ask for a person's role`() {
        val account = UUID.fromString(createAccount(name = "Cruz Rentals").id())

        assertEquals(LandlordRole.OWNER, landlordAccess.roleOf(userId(maria), account))
        assertThrows<LandlordAccountNotFoundException> { landlordAccess.roleOf(userId(juan), account) }
    }

    private fun createAccount(name: String?, kind: String? = "INDIVIDUAL") = mockMvc.post("/api/v1/landlord-accounts") {
        signedInAs(maria)
        contentType = MediaType.APPLICATION_JSON
        content = json.writeValueAsString(mapOf("name" to name, "kind" to kind))
    }

    private fun openAccount(id: String, person: String) = mockMvc.get("/api/v1/landlord-accounts/$id") {
        signedInAs(person)
    }

    private fun userId(person: String) = UUID.fromString(mockMvc.get("/api/v1/me") { signedInAs(person) }.id())

    private fun ResultActionsDsl.id(): String = JsonPath.read(andReturn().response.contentAsString, "$.id")

    private fun ResultActionsDsl.andExpectNameError(message: String) = andExpect {
        status { isBadRequest() }
        content { contentType(MediaType.APPLICATION_PROBLEM_JSON) }
        jsonPath("$.errors.name") { value(message) }
    }
}
