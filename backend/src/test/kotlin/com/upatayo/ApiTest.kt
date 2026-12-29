package com.upatayo

import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Import
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.test.web.servlet.MockHttpServletRequestDsl
import org.springframework.test.web.servlet.MockMvc

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration::class)
abstract class ApiTest {

    @Autowired
    protected lateinit var mockMvc: MockMvc

    protected fun MockHttpServletRequestDsl.signedInAs(subject: String) {
        headers { setBearerAuth(customers.token(subject)) }
    }

    protected fun MockHttpServletRequestDsl.signedInAsStaff(subject: String) {
        headers { setBearerAuth(staff.token(subject)) }
    }

    companion object {
        val customers = FakeIdentityProvider(clientId = "upatayo-web")
        val staff = FakeIdentityProvider(clientId = "upatayo-admin")

        @JvmStatic
        @DynamicPropertySource
        fun loginSettings(registry: DynamicPropertyRegistry) {
            registry.add("upatayo.auth.customers.issuer") { customers.issuer }
            registry.add("upatayo.auth.customers.jwk-set-uri") { customers.jwkSetUri }
            registry.add("upatayo.auth.customers.user-info-uri") { customers.userInfoUri }
            registry.add("upatayo.auth.customers.client-ids") { "upatayo-web" }
            registry.add("upatayo.auth.staff.issuer") { staff.issuer }
            registry.add("upatayo.auth.staff.jwk-set-uri") { staff.jwkSetUri }
            registry.add("upatayo.auth.staff.user-info-uri") { staff.userInfoUri }
            registry.add("upatayo.auth.staff.client-ids") { "upatayo-admin" }
        }
    }
}
