package com.upatayo.listings.internal.photos

import com.upatayo.platform.FileStorage
import com.upatayo.platform.ProcessedPhoto
import com.upatayo.platform.StorageArea.FULL_SIZE_PHOTOS
import com.upatayo.platform.StorageArea.PHOTOS
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.stereotype.Component
import java.util.UUID

@ConfigurationProperties("upatayo.photos")
data class PhotoProperties(val publicUrl: String)

data class PhotoResponse(
    val id: UUID,
    val width: Int,
    val height: Int,
    val small: String,
    val medium: String,
    val large: String,
)

@Component
@EnableConfigurationProperties(PhotoProperties::class)
class PhotoFiles(private val storage: FileStorage, private val properties: PhotoProperties) {

    fun save(id: UUID, photo: ProcessedPhoto) {
        storage.save(FULL_SIZE_PHOTOS, "$id.jpg", "image/jpeg", photo.fullSize)
        photo.files.forEach { (size, bytes) -> storage.save(PHOTOS, keyOf(id, size), "image/jpeg", bytes) }
    }

    fun delete(id: UUID) {
        deletePublic(id)
        storage.delete(FULL_SIZE_PHOTOS, "$id.jpg")
    }

    fun deletePublic(id: UUID) {
        WIDTHS.forEach { storage.delete(PHOTOS, keyOf(id, it)) }
    }

    fun responseOf(id: UUID, width: Int, height: Int) =
        PhotoResponse(id, width, height, urlOf(id, 480), urlOf(id, 960), urlOf(id, 1920))

    private fun keyOf(id: UUID, size: Int) = "$id/$size.jpg"

    private fun urlOf(id: UUID, size: Int) = "${properties.publicUrl}/${keyOf(id, size)}"

    companion object {
        val WIDTHS = listOf(480, 960, 1920)
    }
}
