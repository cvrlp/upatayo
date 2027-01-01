package com.upatayo.platform.internal

import com.upatayo.platform.StorageArea
import org.springframework.boot.context.properties.ConfigurationProperties
import java.net.URI

@ConfigurationProperties("upatayo.storage")
data class StorageProperties(
    val region: String,
    val photosBucket: String,
    val fullSizePhotosBucket: String,
    val documentsBucket: String,
    val localServer: LocalServer?,
) {

    fun bucketOf(area: StorageArea): String = when (area) {
        StorageArea.PHOTOS -> photosBucket
        StorageArea.FULL_SIZE_PHOTOS -> fullSizePhotosBucket
        StorageArea.DOCUMENTS -> documentsBucket
    }

    data class LocalServer(val url: URI, val accessKey: String, val secretKey: String)
}
