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

    private fun openWith(token: String) = mockMvc.get("/api/v1/test/person") {
        headers { setBearerAuth(token) }
    }

    private fun expectRefused(token: String) {
        openWith(token).andExpect { status { isUnauthorized() } }
    }
}
