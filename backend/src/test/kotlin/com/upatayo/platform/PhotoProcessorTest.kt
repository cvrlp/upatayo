package com.upatayo.platform

import com.upatayo.platform.internal.orientationOf
import net.coobird.thumbnailator.util.exif.Orientation
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.core.io.ByteArrayResource
import java.awt.Color
import java.awt.image.BufferedImage
import javax.imageio.ImageIO
import kotlin.math.abs
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class PhotoProcessorTest {

    private val processor = PhotoProcessor()

    @Test
    fun `a photo is saved in three sizes`() {
        val photo = process(picture(2400, 1600, Color.RED, Color.BLUE).toFile("jpg"))

        assertEquals(1920 to 1280, photo.width to photo.height)
        assertEquals(listOf(480, 960, 1920), photo.files.keys.toList())
        assertEquals(listOf(480 to 320, 960 to 640, 1920 to 1280), photo.pictures().map { it.width to it.height })
        photo.pictures().forEach {
            it.assertColor(Color.RED, x = it.width / 4, y = it.height / 2)
            it.assertColor(Color.BLUE, x = it.width * 3 / 4, y = it.height / 2)
        }
    }

    @Test
    fun `a full size copy keeps every pixel`() {
        val sideways = picture(3000, 2000, left = Color.RED, right = Color.BLUE).toFile("jpg")

        val upright = process(sideways).fullSize.toPicture()
        assertEquals(3000 to 2000, upright.width to upright.height)

        val turned = process(sideways.withCameraDetails(orientation = 6)).fullSize.toPicture()
        assertEquals(2000 to 3000, turned.width to turned.height)
        turned.assertColor(Color.RED, x = 1000, y = 750)
        turned.assertColor(Color.BLUE, x = 1000, y = 2250)
    }

    @Test
    fun `a photo can be kept in full size only`() {
        val photo = processor.process(ByteArrayResource(picture(3000, 2000, Color.RED).toFile("jpg")))

        assertEquals(3000 to 2000, photo.width to photo.height)
        assertEquals(emptyMap(), photo.files)
        assertEquals(3000, photo.fullSize.toPicture().width)
    }

    @Test
    fun `a small photo is never made larger`() {
        val photo = process(picture(800, 1000, Color.RED).toFile("jpg"))

        assertEquals(800 to 1000, photo.width to photo.height)
        assertEquals(listOf(480 to 600, 800 to 1000, 800 to 1000), photo.pictures().map { it.width to it.height })
    }

    @Test
    fun `position and camera details are removed`() {
        val original = picture(1200, 800, Color.RED).toFile("jpg").withCameraDetails(orientation = 1)
        listOf("Exif", CAMERA, GPS_DATE).forEach { assertContains(original.asText(), it) }

        val photo = process(original)
        val files = photo.files.values + photo.fullSize

        assertEquals(4, files.size)
        files.forEach { file ->
            listOf("Exif", CAMERA, GPS_DATE).forEach { assertFalse(it in file.asText(), it) }
        }
    }

    @Test
    fun `sideways photos are turned upright`() {
        val sideways = picture(3000, 2000, left = Color.RED, right = Color.BLUE).toFile("jpg")

        listOf(true, false).forEach { detailsFirst ->
            val photo = process(sideways.withCameraDetails(orientation = 6, first = detailsFirst))

            assertEquals(1920 to 2880, photo.width to photo.height, "Camera details first: $detailsFirst")
            assertEquals(listOf(480 to 720, 960 to 1440, 1920 to 2880), photo.pictures().map { it.width to it.height })
            photo.pictures().forEach {
                it.assertColor(Color.RED, x = it.width / 2, y = it.height / 4)
                it.assertColor(Color.BLUE, x = it.width / 2, y = it.height * 3 / 4)
            }
        }
    }

    @Test
    fun `photos are turned the right way`() {
        val photo = picture(800, 800, left = Color.RED, right = Color.BLUE).apply {
            for (x in 0 until 400) {
                for (y in 0 until 400) setRGB(x, y, Color.GREEN.rgb)
            }
        }.toFile("jpg")
        val topLeft = 200 to 200
        val topRight = 600 to 200
        val bottomLeft = 200 to 600
        val bottomRight = 600 to 600
        val greenAndRed = mapOf(
            1 to (topLeft to bottomLeft),
            2 to (topRight to bottomRight),
            3 to (bottomRight to topRight),
            4 to (bottomLeft to topLeft),
            5 to (topLeft to topRight),
            6 to (topRight to topLeft),
            7 to (bottomRight to bottomLeft),
            8 to (bottomLeft to bottomRight),
        )

        greenAndRed.forEach { (orientation, places) ->
            val turned = process(photo.withCameraDetails(orientation)).pictures().last()
            val (green, red) = places
            turned.assertColor(Color.GREEN, green.first, green.second)
            turned.assertColor(Color.RED, red.first, red.second)
        }
    }

    @Test
    fun `damaged camera details do not matter`() {
        val photo = picture(800, 800, Color.RED).toFile("jpg")

        listOf("Exif", "Exif\u0000\u0000MM", "http://ns.adobe.com/xap/1.0/\u0000<x/>").forEach {
            val damaged = photo.withSegment(marker = 0xE1, it.toByteArray(), at = 2)
            process(damaged).pictures().last().assertColor(Color.RED, x = 400, y = 400)

            val damagedThenGood = photo.withCameraDetails(6).withSegment(marker = 0xE1, it.toByteArray(), at = 2)
            assertEquals(Orientation.RIGHT_TOP, orientationOf(damagedThenGood))
        }
    }

    @Test
    fun `see-through areas become white`() {
        val drawing = picture(1200, 800, Color.RED, Color(0, 0, 0, 0), BufferedImage.TYPE_INT_ARGB)

        val photo = process(drawing.toFile("png"))
        (photo.pictures() + photo.fullSize.toPicture()).forEach {
            it.assertColor(Color.RED, x = it.width / 4, y = it.height / 2)
            it.assertColor(Color.WHITE, x = it.width * 3 / 4, y = it.height / 2)
        }
    }

    @Test
    fun `colors of phones with richer screens stay right`() {
        val redOnSuchPhones = picture(800, 800, Color(234, 51, 35)).toFile("jpg").withPhoneColors()

        val photo = process(redOnSuchPhones)
        (photo.pictures() + photo.fullSize.toPicture()).forEach { it.assertColor(Color.RED, x = 10, y = 10) }
    }

    @Test
    fun `a file that only claims to be a photo is refused`() {
        val web = "<html><script>alert(1)</script></html>".toByteArray()
        val animation = picture(800, 800, Color.RED).toFile("gif")

        listOf(ByteArray(0), web, animation).forEach { assertRefused("Use a JPEG or PNG photo.", it) }
    }

    @Test
    fun `a broken photo is refused`() {
        val photo = picture(800, 800, Color.RED, Color.BLUE).toFile("png")

        assertRefused("This photo could not be opened. Try another one.", pngHeader(800, 800))
        assertRefused("This photo could not be opened. Try another one.", photo.copyOf(20))
    }

    @Test
    fun `a small file with a huge picture is refused`() {
        assertRefused("Use a photo of 40 megapixels or less.", pngHeader(30_000, 30_000))
        assertRefused("Use a photo of 40 megapixels or less.", pngHeader(Int.MAX_VALUE, Int.MAX_VALUE))
    }

    @Test
    fun `a photo that is too small is refused`() {
        listOf(639 to 800, 800 to 639).forEach { (width, height) ->
            assertRefused(
                "Use a photo that is at least 640 pixels wide and high.",
                picture(width, height, Color.RED).toFile("jpg"),
            )
        }
    }

    @Test
    fun `a photo that is too large is refused`() {
        val photo = picture(800, 800, Color.RED).toFile("jpg")

        process(photo.copyOf(15 * 1024 * 1024))
        assertRefused("Use a photo of 15 MB or less.", photo.copyOf(15 * 1024 * 1024 + 1))
    }

    private fun assertRefused(reason: String, file: ByteArray) {
        val error = assertThrows<PhotoNotAcceptedException> { process(file) }
        assertEquals(400, error.statusCode.value())
        assertEquals(reason, error.body.detail)
    }

    private fun ProcessedPhoto.pictures() = files.values.map { it.toPicture() }

    private fun ByteArray.toPicture() = ImageIO.read(inputStream())

    private fun ByteArray.asText() = toString(Charsets.ISO_8859_1)

    private fun BufferedImage.assertColor(expected: Color, x: Int, y: Int) {
        val actual = Color(getRGB(x, y))
        val near = abs(expected.red - actual.red) <= 6 &&
            abs(expected.green - actual.green) <= 6 &&
            abs(expected.blue - actual.blue) <= 6
        assertTrue(near, "Expected $expected but found $actual")
    }

    private fun process(photo: ByteArray) = processor.process(ByteArrayResource(photo), widths = listOf(480, 960, 1920))
}
