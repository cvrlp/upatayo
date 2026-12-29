package com.upatayo.platform

import com.upatayo.ApiTest
import org.junit.jupiter.api.Test
import org.springframework.test.web.servlet.get

class StatusControllerTest : ApiTest() {

    @Test
    fun `status is public`() {
        mockMvc.get("/api/v1/status").andExpect {
            status { isOk() }
            jsonPath("$.status") { value("ok") }
        }
    }

    @Test
    fun `other addresses need sign-in`() {
        mockMvc.get("/api/v1/something-private").andExpect {
            status { isUnauthorized() }
        }
    }
}
