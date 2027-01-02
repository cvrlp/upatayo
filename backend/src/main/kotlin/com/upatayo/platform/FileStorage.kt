package com.upatayo.platform

import org.springframework.core.io.ByteArrayResource
import org.springframework.core.io.Resource

enum class StorageArea { PHOTOS, FULL_SIZE_PHOTOS, DOCUMENTS }

interface FileStorage {
    fun save(area: StorageArea, key: String, contentType: String, file: Resource)
    fun save(area: StorageArea, key: String, contentType: String, bytes: ByteArray) =
        save(area, key, contentType, ByteArrayResource(bytes))

    fun read(area: StorageArea, key: String): ByteArray?
    fun delete(area: StorageArea, key: String)
}
