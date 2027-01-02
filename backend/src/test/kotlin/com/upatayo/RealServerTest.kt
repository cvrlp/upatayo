package com.upatayo

import org.springframework.boot.test.context.SpringBootTest
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment.RANDOM_PORT
import org.springframework.boot.test.web.server.LocalServerPort
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.net.http.HttpResponse.BodyHandlers

@SpringBootTest(webEnvironment = RANDOM_PORT, properties = ["server.compression.min-response-size=1B"])
abstract class RealServerTest : ApiTest() {

    @LocalServerPort
    private var port = 0

    protected fun send(address: String, build: HttpRequest.Builder.() -> Unit): HttpResponse<ByteArray> {
        val request = HttpRequest.newBuilder(URI("http://localhost:$port$address")).apply(build).build()
        return HttpClient.newHttpClient().use { it.send(request, BodyHandlers.ofByteArray()) }
    }
}
