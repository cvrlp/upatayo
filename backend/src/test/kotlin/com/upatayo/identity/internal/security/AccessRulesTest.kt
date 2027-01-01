package com.upatayo.identity.internal.security

import com.upatayo.ApiTest
import com.upatayo.FakeIdentityProvider
import org.junit.jupiter.api.Test
import org.springframework.test.web.servlet.get
import java.time.Instant

class AccessRulesTest : ApiTest() {

    @Test
    fun `customer token is accepted`() {
        openWith(customers.token(subject = "tenant-1")).andExpect {
            status { isOk() }
            jsonPath("$.subject") { value("tenant-1") }
        }
    }

    @Test
    fun `Cognito access token is accepted`() {
        val claims = mapOf("client_id" to "upatayo-web", "token_use" to "access")
        openWith(customers.token(claims = claims)).andExpect { status { isOk() } }
    }

    @Test
    fun `expired token is refused`() {
        expectRefused(customers.token(expiresAt = Instant.now().minusSeconds(300)))
    }

    @Test
    fun `forged token is refused`() {
        val attacker = FakeIdentityProvider(clientId = "upatayo-web")
        expectRefused(attacker.token(issuer = customers.issuer))
    }

    @Test
    fun `token from another login server is refused`() {
        expectRefused(customers.token(issuer = "https://login.example.com"))
    }

    @Test
    fun `token for another app is refused`() {
        expectRefused(customers.token(claims = mapOf("azp" to "another-app", "typ" to "Bearer")))
    }

    @Test
    fun `Keycloak ID token is refused`() {
        expectRefused(customers.token(claims = mapOf("azp" to "upatayo-web", "typ" to "ID")))
    }

    @Test
    fun `Cognito ID token is refused`() {
        expectRefused(customers.token(claims = mapOf("client_id" to "upatayo-web", "token_use" to "id")))
    }

    @Test
    fun `anyone can ask if the backend is ready`() {
        mockMvc.get("/actuator/health/readiness").andExpect {
            status { isOk() }
            jsonPath("$.status") { value("UP") }
        }
    }

    @Test
    fun `token that names nobody is refused`() {
        expectRefused(customers.token(subject = null))
    }

    @Test
    fun `staff token opens admin`() {
        openWith(staff.token(subject = "admin-1"), ADMIN_PATH).andExpect {
            status { isOk() }
            jsonPath("$.subject") { value("admin-1") }
        }
    }

    @Test
    fun `customer token cannot open admin`() {
        openWith(customers.token(), ADMIN_PATH).andExpect { status { isForbidden() } }
    }

    @Test
    fun `staff token cannot act as a customer`() {
        openWith(staff.token()).andExpect { status { isForbidden() } }
    }

    @Test
    fun `admin needs sign-in`() {
        mockMvc.get(ADMIN_PATH).andExpect { status { isUnauthorized() } }
    }

    @Test
    fun `customer pretending to be staff is refused`() {
        openWith(customers.token(issuer = staff.issuer), ADMIN_PATH).andExpect { status { isUnauthorized() } }
    }

    @Test
    fun `API description is off unless a setting turns it on`() {
        mockMvc.get("/v3/api-docs").andExpect { status { isNotFound() } }
    }

    private fun openWith(token: String, path: String = CUSTOMER_PATH) = mockMvc.get(path) {
        headers { setBearerAuth(token) }
    }

    private fun expectRefused(token: String) {
        openWith(token).andExpect { status { isUnauthorized() } }
    }

    private companion object {
        const val CUSTOMER_PATH = "/api/v1/test/person"
        const val ADMIN_PATH = "/api/v1/admin/test/person"
    }
}
