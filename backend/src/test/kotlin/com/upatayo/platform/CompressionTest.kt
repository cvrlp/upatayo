package com.upatayo.platform

import com.upatayo.ApiTest
import org.junit.jupiter.api.Test
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT
import org.springframework.boot.test.web.server.LocalServerPort
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse.BodyHandlers
import java.util.zip.GZIPInputStream
import kotlin.test.assertContains
import kotlin.test.assertEquals

@SpringBootTest(webEnvironment = RANDOM_PORT, properties = ["server.compression.min-response-size=1B"])
class CompressionTest(@LocalServerPort private val port: Int) : ApiTest() {

    @Test
    fun `replies are made smaller for apps that accept it`() {
        val question = HttpRequest.newBuilder(URI("http://localhost:$port/api/v1/homes"))
            .header("Accept-Encoding", "gzip")
            .build()

        val reply = HttpClient.newHttpClient().use { it.send(question, BodyHandlers.ofByteArray()) }

        assertEquals("gzip", reply.headers().firstValue("Content-Encoding").orElse("none"))
        assertContains(GZIPInputStream(reply.body().inputStream()).reader().readText(), "\"homes\"")
    }
}
