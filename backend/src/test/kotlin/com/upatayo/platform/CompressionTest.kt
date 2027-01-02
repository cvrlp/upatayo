package com.upatayo.platform

import com.upatayo.RealServerTest
import org.junit.jupiter.api.Test
import java.util.zip.GZIPInputStream
import kotlin.test.assertContains
import kotlin.test.assertEquals

class CompressionTest : RealServerTest() {

    @Test
    fun `replies are made smaller for apps that accept it`() {
        val reply = send("/api/v1/homes") { header("Accept-Encoding", "gzip") }

        assertEquals("gzip", reply.headers().firstValue("Content-Encoding").orElse("none"))
        assertContains(GZIPInputStream(reply.body().inputStream()).reader().readText(), "\"homes\"")
    }
}
