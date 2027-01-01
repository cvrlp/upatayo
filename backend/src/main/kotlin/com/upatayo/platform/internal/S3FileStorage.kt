package com.upatayo.platform.internal

import com.upatayo.platform.FileStorage
import com.upatayo.platform.StorageArea
import org.springframework.stereotype.Service
import software.amazon.awssdk.core.sync.RequestBody
import software.amazon.awssdk.services.s3.S3Client
import software.amazon.awssdk.services.s3.model.NoSuchKeyException

@Service
class S3FileStorage(private val s3: S3Client, private val properties: StorageProperties) : FileStorage {

    override fun save(area: StorageArea, key: String, contentType: String, bytes: ByteArray) {
        s3.putObject(
            {
                it.bucket(properties.bucketOf(area)).key(key).contentType(contentType)
                if (area == StorageArea.PHOTOS) it.cacheControl("public, max-age=31536000, immutable")
            },
            RequestBody.fromBytes(bytes),
        )
    }

    override fun read(area: StorageArea, key: String): ByteArray? = try {
        s3.getObjectAsBytes { it.bucket(properties.bucketOf(area)).key(key) }.asByteArray()
    } catch (_: NoSuchKeyException) {
        null
    }

    override fun delete(area: StorageArea, key: String) {
        s3.deleteObject { it.bucket(properties.bucketOf(area)).key(key) }
    }
}
