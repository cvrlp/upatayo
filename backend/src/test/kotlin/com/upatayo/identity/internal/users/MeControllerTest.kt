package com.upatayo.identity.internal.users

import com.jayway.jsonpath.JsonPath
import com.upatayo.ApiTest
import com.upatayo.identity.internal.db.tables.references.USER_ACCOUNT
import org.jooq.DSLContext
import org.junit.jupiter.api.AfterEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.mock.web.MockHttpServletResponse
import org.springframework.test.web.servlet.get
import java.util.concurrent.Callable
import java.util.concurrent.CountDownLatch
import java.util.concurrent.Executors
import kotlin.test.assertEquals

class MeControllerTest : ApiTest() {

    @Autowired
    private lateinit var db: DSLContext

    @AfterEach
    fun turnLoginServerOn() {
        customers.userInfoAvailable = true
    }

    @Test
    fun `first visit creates the user`() {
        customers.addPerson("first-visit", "tenant@upatayo.test")

        mockMvc.get("/api/v1/me") { signedInAs("first-visit") }.andExpect {
            status { isOk() }
            jsonPath("$.id") { isNotEmpty() }
            jsonPath("$.email") { value("tenant@upatayo.test") }
            jsonPath("$.landlordAccounts") { isEmpty() }
        }
    }

    @Test
    fun `second visit returns the same user`() {
        customers.addPerson("second-visit", "tenant@upatayo.test")

        assertEquals(openMe("second-visit").id(), openMe("second-visit").id())
        assertEquals(1, savedUsers("second-visit"))
    }

    @Test
    fun `two first visits at once create one user`() {
        customers.addPerson("at-once", "tenant@upatayo.test")
        val start = CountDownLatch(1)

        val replies = Executors.newVirtualThreadPerTaskExecutor().use { threads ->
            val visits = List(8) {
                threads.submit(
                    Callable {
                        start.await()
                        openMe("at-once")
                    },
                )
            }
            start.countDown()
            visits.map { it.get() }
        }

        assertEquals(setOf(200), replies.map { it.status }.toSet())
        assertEquals(1, replies.map { it.id() }.toSet().size)
        assertEquals(1, savedUsers("at-once"))
    }

    @Test
    fun `login server down on first visit`() {
        customers.addPerson("server-down", "tenant@upatayo.test")
        customers.userInfoAvailable = false

        mockMvc.get("/api/v1/me") { signedInAs("server-down") }.andExpect {
            status { isServiceUnavailable() }
            jsonPath("$.title") { value("Sign-in service unavailable") }
        }
        assertEquals(0, savedUsers("server-down"))

        customers.userInfoAvailable = true
        assertEquals(200, openMe("server-down").status)
    }

    @Test
    fun `known user works while login server is down`() {
        customers.addPerson("known", "tenant@upatayo.test")
        openMe("known")
        customers.userInfoAvailable = false

        assertEquals(200, openMe("known").status)
    }

    @Test
    fun `person the login server no longer accepts must sign in again`() {
        assertEquals(401, openMe("never-added").status)
        assertEquals(0, savedUsers("never-added"))
    }

    @Test
    fun `admin sees own email`() {
        staff.addPerson("admin-1", "admin@upatayo.test")

        mockMvc.get("/api/v1/admin/me") { signedInAsStaff("admin-1") }.andExpect {
            status { isOk() }
            jsonPath("$.email") { value("admin@upatayo.test") }
        }
    }

    @Test
    fun `same ID on both login servers is two people`() {
        customers.addPerson("shared-id", "tenant@upatayo.test")
        staff.addPerson("shared-id", "admin@upatayo.test")

        openMe("shared-id")
        mockMvc.get("/api/v1/admin/me") { signedInAsStaff("shared-id") }.andExpect {
            jsonPath("$.email") { value("admin@upatayo.test") }
        }
        assertEquals(2, savedUsers("shared-id"))
    }

    private fun openMe(subject: String) = mockMvc.get("/api/v1/me") { signedInAs(subject) }.andReturn().response

    private fun MockHttpServletResponse.id(): String = JsonPath.read(contentAsString, "$.id")

    private fun savedUsers(subject: String) = db.fetchCount(USER_ACCOUNT, USER_ACCOUNT.SUBJECT.eq(subject))
}
