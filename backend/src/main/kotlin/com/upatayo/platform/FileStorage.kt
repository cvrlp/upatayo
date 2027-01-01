package com.upatayo.platform

enum class StorageArea { PHOTOS, FULL_SIZE_PHOTOS, DOCUMENTS }

interface FileStorage {
    fun save(area: StorageArea, key: String, contentType: String, bytes: ByteArray)
    fun read(area: StorageArea, key: String): ByteArray?
    fun delete(area: StorageArea, key: String)
}
