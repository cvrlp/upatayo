package com.upatayo.identity.internal.security

import org.springframework.boot.context.properties.ConfigurationProperties

@ConfigurationProperties("upatayo.auth")
data class AuthProperties(val customers: IdentityProvider, val staff: IdentityProvider) {

    data class IdentityProvider(
        val issuer: String,
        val jwkSetUri: String,
        val clientIds: Set<String>,
    )
}
