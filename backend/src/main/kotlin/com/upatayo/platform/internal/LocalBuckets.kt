package com.upatayo.platform.internal

import com.upatayo.platform.StorageArea
import org.springframework.beans.factory.SmartInitializingSingleton
import org.springframework.stereotype.Component
import software.amazon.awssdk.core.exception.SdkClientException
import software.amazon.awssdk.services.s3.S3Client
import software.amazon.awssdk.services.s3.model.BucketAlreadyOwnedByYouException

@Component
class LocalBuckets(private val s3: S3Client, private val properties: StorageProperties) : SmartInitializingSingleton {

    override fun afterSingletonsInstantiated() {
        val server = properties.localServer ?: return
        try {
            StorageArea.entries.forEach { create(properties.bucketOf(it)) }
            letAnyoneOpen(properties.photosBucket)
        } catch (e: SdkClientException) {
            throw IllegalStateException(
                "The file storage at ${server.url} does not answer. Start it with: docker compose up --detach --wait",
                e,
            )
        }
    }

    private fun create(bucket: String) {
        try {
            s3.createBucket { it.bucket(bucket) }
        } catch (_: BucketAlreadyOwnedByYouException) {
            return
        }
    }

    private fun letAnyoneOpen(bucket: String) {
        val policy = """
            {
              "Version": "2012-10-17",
              "Statement": [{
                "Effect": "Allow",
                "Principal": "*",
                "Action": "s3:GetObject",
                "Resource": "arn:aws:s3:::$bucket/*"
              }]
            }
        """.trimIndent()
        s3.putBucketPolicy { it.bucket(bucket).policy(policy) }
    }
}
