import org.springframework.boot.gradle.plugin.SpringBootPlugin

plugins {
    kotlin("jvm") version "2.4.21"
    kotlin("plugin.spring") version "2.4.21"
    id("org.springframework.boot") version "4.2.1"
    id("org.jlleitschuh.gradle.ktlint") version "15.0.1"
    id("dev.monosoul.jooq-docker") version "9.0.14"
}

group = "com.upatayo"
version = "0.0.1-SNAPSHOT"

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(25)
    }
}

repositories {
    mavenCentral()
}

configurations.runtimeClasspath {
    resolutionStrategy.activateDependencyLocking()
}

dependencies {
    implementation(platform(SpringBootPlugin.BOM_COORDINATES))
    implementation(platform("org.springframework.modulith:spring-modulith-bom:2.2.0"))
    implementation(platform("software.amazon.awssdk:bom:2.61.10"))
    implementation("org.springframework.boot:spring-boot-starter-actuator")
    implementation("org.springframework.boot:spring-boot-starter-flyway")
    implementation("org.springframework.boot:spring-boot-starter-jooq")
    implementation("org.springframework.boot:spring-boot-starter-security")
    implementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server")
    implementation("org.springframework.boot:spring-boot-starter-validation")
    implementation("org.springframework.boot:spring-boot-starter-webmvc")
    implementation("net.coobird:thumbnailator:0.4.21")
    implementation("org.flywaydb:flyway-database-postgresql")
    implementation("org.jetbrains.kotlin:kotlin-reflect")
    implementation("org.springdoc:springdoc-openapi-starter-webmvc-api:3.3.1")
    implementation("org.springframework.modulith:spring-modulith-observability-api")
    implementation("org.springframework.modulith:spring-modulith-starter-core")
    implementation("software.amazon.awssdk:s3") {
        exclude(group = "software.amazon.awssdk", module = "netty-nio-client")
    }
    implementation("tools.jackson.module:jackson-module-kotlin")
    runtimeOnly("org.postgresql:postgresql")
    runtimeOnly("org.springframework.modulith:spring-modulith-actuator")
    runtimeOnly("org.springframework.modulith:spring-modulith-observability-core")
    runtimeOnly("org.springframework.modulith:spring-modulith-runtime")
    testImplementation("org.springframework.boot:spring-boot-starter-actuator-test")
    testImplementation("org.springframework.boot:spring-boot-starter-flyway-test")
    testImplementation("org.springframework.boot:spring-boot-starter-jooq-test")
    testImplementation("org.springframework.boot:spring-boot-starter-security-oauth2-resource-server-test")
    testImplementation("org.springframework.boot:spring-boot-starter-security-test")
    testImplementation("org.springframework.boot:spring-boot-starter-validation-test")
    testImplementation("org.springframework.boot:spring-boot-starter-webmvc-test")
    testImplementation("org.springframework.boot:spring-boot-testcontainers")
    testImplementation("org.jetbrains.kotlin:kotlin-test-junit5")
    testImplementation("org.springframework.modulith:spring-modulith-starter-test")
    testImplementation("org.testcontainers:testcontainers-junit-jupiter")
    testImplementation("org.testcontainers:testcontainers-postgresql")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")

    jooqCodegen(platform(SpringBootPlugin.BOM_COORDINATES))
    jooqCodegen("org.flywaydb:flyway-core")
    jooqCodegen("org.flywaydb:flyway-database-postgresql")
    jooqCodegen("org.jooq:jooq-codegen")
    jooqCodegen("org.postgresql:postgresql")
}

kotlin {
    compilerOptions {
        freeCompilerArgs.addAll("-Xjsr305=strict", "-Xemit-jvm-type-annotations")
    }
}

jooq {
    withContainer {
        image {
            name = "postgis/postgis:18-3.7"
        }
    }
}

tasks.generateJooqClasses {
    schemas = listOf("identity", "listings", "audit", "documents")
    basePackageName = "com.upatayo"
    schemaToPackageMapping = mapOf(
        "identity" to "identity.internal.db",
        "listings" to "listings.internal.db",
        "audit" to "audit.internal.db",
        "documents" to "documents.internal.db",
    )
    usingJavaConfig {
        name = "org.jooq.codegen.KotlinGenerator"
        generate.withKotlinNotNullRecordAttributes(true).withDefaultCatalog(false)
        database.withExcludes("flyway_schema_history")
    }
}

tasks.withType<Test> {
    useJUnitPlatform()
    inputs.files("../packages/api-client/openapi.json")
    inputs.dir("../dev/samples")
    systemProperty("updateApiDefinition", providers.gradleProperty("updateApiDefinition").isPresent)
}

tasks.bootRun {
    systemProperty("spring.profiles.active", "local")
}

ktlint {
    version = "1.8.0"
    filter {
        exclude { it.file.path.contains("generated-jooq") }
    }
}
