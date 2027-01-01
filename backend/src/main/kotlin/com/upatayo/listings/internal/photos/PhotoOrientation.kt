package com.upatayo.listings.internal.photos

import net.coobird.thumbnailator.util.exif.ExifUtils
import net.coobird.thumbnailator.util.exif.Orientation
import java.awt.geom.AffineTransform
import java.nio.ByteBuffer

private const val MARKER_START = 0xFF.toByte()
private const val CAMERA_DETAILS = 0xE1.toByte()
private const val PICTURE = 0xDA.toByte()

fun orientationOf(photo: ByteArray): Orientation {
    val file = ByteBuffer.wrap(photo)
    var start = 2
    while (start + 4 <= photo.size && photo[start] == MARKER_START && photo[start + 1] != PICTURE) {
        val end = start + 2 + file.getShort(start + 2).toUShort().toInt()
        if (photo[start + 1] == CAMERA_DETAILS) {
            val details = runCatching { ExifUtils.getOrientationFromExif(photo.copyOfRange(start + 4, end)) }
            details.getOrNull()?.let { return it }
        }
        start = end
    }
    return Orientation.TOP_LEFT
}

fun Orientation.turnFor(width: Int, height: Int): AffineTransform {
    val (w, h) = width.toDouble() to height.toDouble()
    return when (this) {
        Orientation.TOP_LEFT -> AffineTransform()
        Orientation.TOP_RIGHT -> AffineTransform(-1.0, 0.0, 0.0, 1.0, w, 0.0)
        Orientation.BOTTOM_RIGHT -> AffineTransform(-1.0, 0.0, 0.0, -1.0, w, h)
        Orientation.BOTTOM_LEFT -> AffineTransform(1.0, 0.0, 0.0, -1.0, 0.0, h)
        Orientation.LEFT_TOP -> AffineTransform(0.0, 1.0, 1.0, 0.0, 0.0, 0.0)
        Orientation.RIGHT_TOP -> AffineTransform(0.0, 1.0, -1.0, 0.0, h, 0.0)
        Orientation.RIGHT_BOTTOM -> AffineTransform(0.0, -1.0, -1.0, 0.0, h, w)
        Orientation.LEFT_BOTTOM -> AffineTransform(0.0, -1.0, 1.0, 0.0, 0.0, w)
    }
}
