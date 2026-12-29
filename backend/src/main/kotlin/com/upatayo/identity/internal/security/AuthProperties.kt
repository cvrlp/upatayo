package com.upatayo.identity.internal.security

import org.springframework.boot.context.properties.ConfigurationProperties

@ConfigurationProperties("upatayo.auth")
data class AuthProperties(val customers: IdentityProvider, val staff: IdentityProvider) {

    fun providerOf(issuer: String): IdentityProvider = listOf(customers, staff).first { it.issuer == issuer }

    data class IdentityProvider(
        val issuer: String,
        val jwkSetUri: String,
        val userInfoUri: String,
        val clientIds: Set<String>,
    )
}
