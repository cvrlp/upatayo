package com.upatayo

import com.nimbusds.jose.JWSAlgorithm
import com.nimbusds.jose.JWSHeader
import com.nimbusds.jose.crypto.RSASSASigner
import com.nimbusds.jose.jwk.JWKSet
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator
import com.nimbusds.jwt.JWTClaimsSet
import com.nimbusds.jwt.SignedJWT
import com.sun.net.httpserver.HttpServer
import java.net.InetSocketAddress
import java.time.Instant
import java.util.Date

class FakeIdentityProvider(private val clientId: String) {

    private val key = RSAKeyGenerator(2048).keyID("test-key").generate()
    private val server = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0)

    val issuer = "http://127.0.0.1:${server.address.port}"
    val jwkSetUri = "$issuer/keys"

    init {
        val publicKeys = JWKSet(key).toPublicJWKSet().toString().toByteArray()
        server.createContext("/keys") { exchange ->
            exchange.sendResponseHeaders(200, publicKeys.size.toLong())
            exchange.responseBody.use { it.write(publicKeys) }
        }
        server.start()
    }

    fun token(
        subject: String = "person-1",
        issuer: String = this.issuer,
        expiresAt: Instant = Instant.now().plusSeconds(300),
        claims: Map<String, String> = mapOf("azp" to clientId, "typ" to "Bearer"),
    ): String {
        val content = JWTClaimsSet.Builder()
            .subject(subject)
            .issuer(issuer)
            .expirationTime(Date.from(expiresAt))
        claims.forEach { (name, value) -> content.claim(name, value) }

        val header = JWSHeader.Builder(JWSAlgorithm.RS256).keyID(key.keyID).build()
        val token = SignedJWT(header, content.build())
        token.sign(RSASSASigner(key))
        return token.serialize()
    }
}
