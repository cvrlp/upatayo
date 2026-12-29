package com.upatayo.identity.internal.users

import com.upatayo.identity.IdentityProviderUnavailableException
import com.upatayo.identity.internal.security.AuthProperties
import org.springframework.http.client.JdkClientHttpRequestFactory
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException
import org.springframework.stereotype.Component
import org.springframework.web.client.HttpClientErrorException
import org.springframework.web.client.RestClient
import org.springframework.web.client.RestClientException
import org.springframework.web.client.body
import java.net.http.HttpClient
import java.time.Duration

@Component
class UserInfoClient(private val auth: AuthProperties) {

    private val http = RestClient.builder().requestFactory(requestsWithTimeout()).build()

    fun emailOf(token: Jwt): String {
        val userInfo = fetchUserInfo(token)
        return checkNotNull(userInfo?.email) { "The login server sent no email. Check the email scope." }
    }

    private fun fetchUserInfo(token: Jwt): UserInfo? = try {
        http.get()
            .uri(auth.providerOf(token.issuer.toString()).userInfoUri)
            .headers { it.setBearerAuth(token.tokenValue) }
            .retrieve()
            .body<UserInfo>()
    } catch (e: HttpClientErrorException.Unauthorized) {
        throw InvalidBearerTokenException("The login server no longer accepts this token", e)
    } catch (e: RestClientException) {
        throw IdentityProviderUnavailableException(e)
    }

    private fun requestsWithTimeout(): JdkClientHttpRequestFactory {
        val client = HttpClient.newBuilder().connectTimeout(TIMEOUT).build()
        return JdkClientHttpRequestFactory(client).apply { setReadTimeout(TIMEOUT) }
    }

    private data class UserInfo(val email: String?)

    private companion object {
        val TIMEOUT: Duration = Duration.ofSeconds(3)
    }
}
