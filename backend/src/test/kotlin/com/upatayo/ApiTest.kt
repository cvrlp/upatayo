package com.upatayo

import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc
import org.springframework.context.annotation.Import
import org.springframework.test.context.DynamicPropertyRegistry
import org.springframework.test.context.DynamicPropertySource
import org.springframework.test.web.servlet.MockMvc

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration::class)
abstract class ApiTest {

    @Autowired
    protected lateinit var mockMvc: MockMvc

    companion object {
        val customers = FakeIdentityProvider(clientId = "upatayo-web")

        @JvmStatic
        @DynamicPropertySource
        fun loginSettings(registry: DynamicPropertyRegistry) {
            registry.add("upatayo.auth.customers.issuer") { customers.issuer }
            registry.add("upatayo.auth.customers.jwk-set-uri") { customers.jwkSetUri }
            registry.add("upatayo.auth.customers.client-ids") { "upatayo-web" }
        }
    }
}
