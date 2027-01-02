package com.upatayo

import org.springframework.boot.test.context.TestConfiguration
import org.springframework.boot.testcontainers.service.connection.ServiceConnection
import org.springframework.context.annotation.Bean
import org.springframework.test.context.DynamicPropertyRegistrar
import org.testcontainers.containers.GenericContainer
import org.testcontainers.containers.wait.strategy.Wait
import org.testcontainers.postgresql.PostgreSQLContainer
import org.testcontainers.utility.DockerImageName

@TestConfiguration(proxyBeanMethods = false)
class TestcontainersConfiguration {

    @Bean
    @ServiceConnection
    fun postgresContainer(): PostgreSQLContainer {
        val image = DockerImageName
            .parse("postgis/postgis:18-3.7")
            .asCompatibleSubstituteFor("postgres")
        return PostgreSQLContainer(image)
    }

    @Bean
    fun filesContainer(): GenericContainer<*> = GenericContainer("rustfs/rustfs:1.1.0")
        .withEnv("RUSTFS_ACCESS_KEY", "upatayo")
        .withEnv("RUSTFS_SECRET_KEY", "local-only")
        .withEnv("RUSTFS_REGION", "ap-southeast-1")
        .withExposedPorts(9000)
        .waitingFor(Wait.forHttp("/health/ready"))

    @Bean
    fun fileSettings(filesContainer: GenericContainer<*>) = DynamicPropertyRegistrar { registry ->
        val url = "http://${filesContainer.host}:${filesContainer.firstMappedPort}"
        registry.add("upatayo.storage.photos-bucket") { "test-photos" }
        registry.add("upatayo.storage.full-size-photos-bucket") { "test-full-size-photos" }
        registry.add("upatayo.storage.documents-bucket") { "test-documents" }
        registry.add("upatayo.storage.local-server.url") { url }
        registry.add("upatayo.storage.local-server.access-key") { "upatayo" }
        registry.add("upatayo.storage.local-server.secret-key") { "local-only" }
        registry.add("upatayo.photos.public-url") { "$url/test-photos" }
        registry.add("upatayo.photos.delete-files-every") { "1h" }
        registry.add("upatayo.documents.delete-files-every") { "1h" }
    }
}
