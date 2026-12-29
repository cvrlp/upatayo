package com.upatayo.identity.internal.security

import org.springframework.security.oauth2.core.OAuth2Error
import org.springframework.security.oauth2.core.OAuth2TokenValidator
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult
import org.springframework.security.oauth2.jwt.Jwt

class TokenRulesValidator(private val clientIds: Set<String>) : OAuth2TokenValidator<Jwt> {

    override fun validate(token: Jwt): OAuth2TokenValidatorResult {
        val app = token.getClaimAsString("client_id") ?: token.getClaimAsString("azp")
        val kind = token.getClaimAsString("token_use") ?: token.getClaimAsString("typ")

        return when {
            app !in clientIds -> refuse("The token was made for another app")
            kind !in setOf("access", "Bearer") -> refuse("This is not an access token")
            token.subject.isNullOrBlank() -> refuse("The token does not say who it belongs to")
            else -> OAuth2TokenValidatorResult.success()
        }
    }

    private fun refuse(reason: String): OAuth2TokenValidatorResult {
        val error = OAuth2Error("invalid_token", reason, null)
        return OAuth2TokenValidatorResult.failure(error)
    }
}
