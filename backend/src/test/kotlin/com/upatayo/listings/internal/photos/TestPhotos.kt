package com.upatayo.listings.internal.photos

import java.awt.Color
import java.awt.color.ColorSpace
import java.awt.color.ICC_Profile
import java.awt.image.BufferedImage
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.util.zip.CRC32
import javax.imageio.ImageIO
import kotlin.math.roundToInt

const val CAMERA = "Example Camera"
const val GPS_DATE = "2027:01:01"
private const val AFTER_FIRST_SEGMENT = 20

fun picture(width: Int, height: Int, left: Color, right: Color = left, type: Int = BufferedImage.TYPE_INT_RGB) =
    BufferedImage(width, height, type).apply {
        for (x in 0 until width) {
            for (y in 0 until height) setRGB(x, y, if (x < width / 2) left.rgb else right.rgb)
        }
    }

val smallPhoto: ByteArray by lazy { picture(900, 640, Color.RED).toFile("jpg") }

fun BufferedImage.toFile(format: String): ByteArray =
    ByteArrayOutputStream().also { check(ImageIO.write(this, format, it)) }.toByteArray()

fun ByteArray.withCameraDetails(orientation: Int, first: Boolean = true) =
    withSegment(marker = 0xE1, cameraDetails(orientation), at = if (first) 2 else AFTER_FIRST_SEGMENT)

fun ByteArray.withPhoneColors(): ByteArray {
    val profile = ICC_Profile.getInstance(ICC_Profile.getInstance(ColorSpace.CS_sRGB).data)
    profile.setData(ICC_Profile.icSigRedColorantTag, colorant(0.51512, 0.24120, -0.00105))
    profile.setData(ICC_Profile.icSigGreenColorantTag, colorant(0.29198, 0.69225, 0.04189))
    profile.setData(ICC_Profile.icSigBlueColorantTag, colorant(0.15710, 0.06657, 0.78407))
    val name = "ICC_PROFILE".toByteArray() + byteArrayOf(0, 1, 1)
    return withSegment(marker = 0xE2, name + profile.data, at = AFTER_FIRST_SEGMENT)
}

private fun colorant(vararg values: Double): ByteArray {
    val tag = ByteBuffer.allocate(20).put("XYZ ".toByteArray()).putInt(0)
    values.forEach { tag.putInt((it * 65_536).roundToInt()) }
    return tag.array()
}

fun ByteArray.withSegment(marker: Int, content: ByteArray, at: Int): ByteArray {
    val start = ByteBuffer.allocate(4).put(0xFF.toByte()).put(marker.toByte()).putShort((content.size + 2).toShort())
    return copyOfRange(0, at) + start.array() + content + copyOfRange(at, size)
}

private fun cameraDetails(orientation: Int): ByteArray {
    val firstTable = 8
    val cameraAt = firstTable + 2 + 3 * 12 + 4
    val gpsTable = cameraAt + CAMERA.length + 2
    val latitudeAt = gpsTable + 2 + 3 * 12 + 4
    val dateAt = latitudeAt + 24
    val tiff = ByteBuffer.allocate(dateAt + GPS_DATE.length + 1)
        .put("MM".toByteArray()).putShort(42).putInt(firstTable)
        .putShort(3)
        .putShort(0x010F).putShort(2).putInt(CAMERA.length + 1).putInt(cameraAt)
        .putShort(0x0112).putShort(3).putInt(1).putShort(orientation.toShort()).putShort(0)
        .putShort(0x8825.toShort()).putShort(4).putInt(1).putInt(gpsTable)
        .putInt(0)
        .put(CAMERA.toByteArray()).position(gpsTable)
        .putShort(3)
        .putShort(1).putShort(2).putInt(2).put("N".toByteArray()).put(ByteArray(3))
        .putShort(2).putShort(5).putInt(3).putInt(latitudeAt)
        .putShort(0x1D).putShort(2).putInt(GPS_DATE.length + 1).putInt(dateAt)
        .putInt(0)
        .putInt(14).putInt(1).putInt(33).putInt(1).putInt(15).putInt(1)
        .put(GPS_DATE.toByteArray())
    return "Exif".toByteArray() + ByteArray(2) + tiff.array()
}

fun pngHeader(width: Int, height: Int): ByteArray {
    val header = ByteBuffer.allocate(17)
        .put("IHDR".toByteArray()).putInt(width).putInt(height)
        .put(byteArrayOf(8, 2, 0, 0, 0))
        .array()
    val checksum = CRC32().apply { update(header) }.value.toInt()
    return ByteBuffer.allocate(8 + 4 + header.size + 4)
        .put(byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A))
        .putInt(13).put(header).putInt(checksum)
        .array()
}
