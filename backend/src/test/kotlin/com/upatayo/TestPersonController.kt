package com.upatayo

import io.swagger.v3.oas.annotations.Hidden
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

@Hidden
@RestController
class TestPersonController {

    @GetMapping("/api/v1/test/person")
    fun getPerson(@AuthenticationPrincipal token: Jwt) = mapOf("subject" to token.subject)

    @GetMapping("/api/v1/admin/test/person")
    fun getStaffPerson(@AuthenticationPrincipal token: Jwt) = mapOf("subject" to token.subject)
}
