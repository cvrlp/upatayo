package com.upatayo.platform

import com.upatayo.platform.internal.orientationOf
import com.upatayo.platform.internal.turnFor
import net.coobird.thumbnailator.Thumbnails
import org.springframework.core.io.Resource
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Component
import org.springframework.web.ErrorResponseException
import java.awt.Color
import java.awt.Rectangle
import java.awt.image.BufferedImage
import java.io.ByteArrayOutputStream
import java.io.InputStream
import java.util.concurrent.Semaphore
import javax.imageio.IIOImage
import javax.imageio.ImageIO
import javax.imageio.ImageWriteParam
import javax.imageio.stream.MemoryCacheImageInputStream
import javax.imageio.stream.MemoryCacheImageOutputStream

class ProcessedPhoto(val width: Int, val height: Int, val files: Map<Int, ByteArray>, val fullSize: ByteArray)

open class PhotoNotAcceptedException(reason: String, cause: Throwable? = null) :
    ErrorResponseException(HttpStatus.BAD_REQUEST, cause) {

    init {
        setTitle("Photo not accepted")
        setDetail(reason)
    }
}

class NotAPhotoException : PhotoNotAcceptedException("Use a JPEG or PNG photo.")

@Component
class PhotoProcessor {

    private val openPixels = Semaphore(MAX_PIXELS)

    init {
        ImageIO.setUseCache(false)
    }

    fun process(file: Resource, widths: List<Int> = emptyList()): ProcessedPhoto {
        if (file.contentLength() > MAX_BYTES) throw PhotoNotAcceptedException("Use a photo of 15 MB or less.")
        val pixels = file.inputStream.use(::checkedPixels)
        val space = maxOf(pixels, file.contentLength().toInt())

        openPixels.acquire(space)
        try {
            val picture = open(file.contentAsByteArray)
            val largest = picture.narrowedTo(widths.maxOrNull() ?: picture.width)
            val files = widths.associateWith { largest.narrowedTo(it).toJpeg(quality = 0.8f) }
            return ProcessedPhoto(largest.width, largest.height, files, picture.toJpeg(quality = 0.95f))
        } finally {
            openPixels.release(space)
        }
    }

    private fun checkedPixels(photo: InputStream): Int = MemoryCacheImageInputStream(photo).use { input ->
        val reader = ImageIO.getImageReaders(input)
            .asSequence()
            .firstOrNull { it.formatName.lowercase() in FORMATS }
            ?: throw NotAPhotoException()
        reader.input = input
        val (width, height) = try {
            orBroken { reader.getWidth(0) to reader.getHeight(0) }
        } finally {
            reader.dispose()
        }

        if (width.toLong() * height > MAX_PIXELS) {
            throw PhotoNotAcceptedException("Use a photo of 40 megapixels or less.")
        }
        if (minOf(width, height) < MIN_SIDE) {
            throw PhotoNotAcceptedException("Use a photo that is at least $MIN_SIDE pixels wide and high.")
        }
        width * height
    }

    private fun open(photo: ByteArray): BufferedImage {
        val picture = orBroken { ImageIO.read(photo.inputStream()) }
        val turn = orientationOf(photo).turnFor(picture.width, picture.height)
        val size = turn.createTransformedShape(Rectangle(picture.width, picture.height)).bounds

        return BufferedImage(size.width, size.height, BufferedImage.TYPE_3BYTE_BGR).apply {
            createGraphics().apply {
                color = Color.WHITE
                fillRect(0, 0, width, height)
                drawImage(picture, turn, null)
                dispose()
            }
        }
    }

    private fun BufferedImage.narrowedTo(size: Int): BufferedImage =
        if (width <= size) this else Thumbnails.of(this).width(size).asBufferedImage()

    private fun BufferedImage.toJpeg(quality: Float): ByteArray {
        val file = ByteArrayOutputStream()
        val writer = ImageIO.getImageWritersByFormatName("jpeg").next()
        try {
            MemoryCacheImageOutputStream(file).use { output ->
                writer.output = output
                val settings = writer.defaultWriteParam.apply {
                    compressionMode = ImageWriteParam.MODE_EXPLICIT
                    compressionQuality = quality
                }
                writer.write(null, IIOImage(this, null, null), settings)
            }
        } finally {
            writer.dispose()
        }
        return file.toByteArray()
    }

    private fun <T> orBroken(read: () -> T): T = try {
        read()
    } catch (e: Exception) {
        throw PhotoNotAcceptedException("This photo could not be opened. Try another one.", e)
    }

    private companion object {
        const val MAX_BYTES = 15 * 1024 * 1024
        const val MAX_PIXELS = 40_000_000
        const val MIN_SIDE = 640
        val FORMATS = setOf("jpeg", "png")
    }
}
