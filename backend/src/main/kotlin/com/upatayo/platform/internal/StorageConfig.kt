package com.upatayo.platform.internal

import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider
import software.amazon.awssdk.regions.Region
import software.amazon.awssdk.services.s3.S3Client
import java.time.Duration

@Configuration
@EnableConfigurationProperties(StorageProperties::class)
class StorageConfig {

    @Bean
    fun s3Client(properties: StorageProperties): S3Client {
        val client = S3Client.builder()
            .region(Region.of(properties.region))
            .overrideConfiguration { it.apiCallTimeout(Duration.ofSeconds(20)) }

        properties.localServer?.let { server ->
            val credentials = AwsBasicCredentials.create(server.accessKey, server.secretKey)
            client.endpointOverride(server.url)
                .forcePathStyle(true)
                .credentialsProvider(StaticCredentialsProvider.create(credentials))
        }
        return client.build()
    }
}
