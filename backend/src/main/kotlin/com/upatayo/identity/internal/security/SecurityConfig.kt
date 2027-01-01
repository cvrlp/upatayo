package com.upatayo.identity.internal.security

import jakarta.servlet.DispatcherType
import jakarta.servlet.http.HttpServletRequest
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import org.springframework.http.HttpMethod
import org.springframework.security.authentication.AuthenticationManager
import org.springframework.security.authentication.AuthenticationManagerResolver
import org.springframework.security.authentication.ProviderManager
import org.springframework.security.config.annotation.web.builders.HttpSecurity
import org.springframework.security.config.annotation.web.invoke
import org.springframework.security.config.http.SessionCreationPolicy
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm
import org.springframework.security.oauth2.jwt.JwtDecoder
import org.springframework.security.oauth2.jwt.JwtValidators
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationProvider
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken
import org.springframework.security.oauth2.server.resource.authentication.JwtIssuerAuthenticationManagerResolver
import org.springframework.security.web.SecurityFilterChain
import org.springframework.security.web.util.matcher.DispatcherTypeRequestMatcher

@Configuration
@EnableConfigurationProperties(AuthProperties::class)
class SecurityConfig {

    @Bean
    fun apiSecurity(
        http: HttpSecurity,
        loginServers: AuthenticationManagerResolver<HttpServletRequest>,
    ): SecurityFilterChain {
        http {
            authorizeHttpRequests {
                authorize("/api/v1/status", permitAll)
                authorize(HttpMethod.GET, "/api/v1/homes/**", permitAll)
                authorize(HttpMethod.GET, "/api/v1/places/**", permitAll)
                authorize("/actuator/health/**", permitAll)
                authorize("/v3/api-docs", permitAll)
                authorize(DispatcherTypeRequestMatcher(DispatcherType.ERROR), permitAll)
                authorize("/api/v1/admin/**", hasRole("ADMIN"))
                authorize(anyRequest, hasRole("USER"))
            }
            oauth2ResourceServer { authenticationManagerResolver = loginServers }
            sessionManagement { sessionCreationPolicy = SessionCreationPolicy.STATELESS }
            csrf { disable() }
        }
        return http.build()
    }

    @Bean
    fun loginServers(auth: AuthProperties): AuthenticationManagerResolver<HttpServletRequest> {
        val managers = mapOf(
            auth.customers.issuer to tokenChecker(auth.customers, role = "ROLE_USER"),
            auth.staff.issuer to tokenChecker(auth.staff, role = "ROLE_ADMIN"),
        )
        return JwtIssuerAuthenticationManagerResolver { issuer ->
            managers[issuer] ?: throw InvalidBearerTokenException("Unknown login server")
        }
    }

    private fun tokenChecker(server: AuthProperties.IdentityProvider, role: String): AuthenticationManager {
        val provider = JwtAuthenticationProvider(tokenDecoder(server))
        provider.setJwtAuthenticationConverter { token ->
            JwtAuthenticationToken(token, listOf(SimpleGrantedAuthority(role)))
        }
        return ProviderManager(provider)
    }

    private fun tokenDecoder(server: AuthProperties.IdentityProvider): JwtDecoder {
        val decoder = NimbusJwtDecoder
            .withJwkSetUri(server.jwkSetUri)
            .jwsAlgorithm(SignatureAlgorithm.RS256)
            .build()
        decoder.setJwtValidator(
            DelegatingOAuth2TokenValidator(
                JwtValidators.createDefaultWithIssuer(server.issuer),
                TokenRulesValidator(server.clientIds),
            ),
        )
        return decoder
    }
}
