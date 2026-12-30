package com.upatayo.platform

import io.swagger.v3.oas.models.Components
import io.swagger.v3.oas.models.OpenAPI
import io.swagger.v3.oas.models.info.Info
import io.swagger.v3.oas.models.media.Schema
import io.swagger.v3.oas.models.security.SecurityRequirement
import io.swagger.v3.oas.models.security.SecurityScheme
import io.swagger.v3.oas.models.servers.Server
import org.springdoc.core.customizers.OpenApiCustomizer
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

@Configuration
class ApiDefinitionConfig {

    @Bean
    fun apiDefinition(): OpenAPI = OpenAPI()
        .info(Info().title("upatayo API").version("v1"))
        .servers(listOf(Server().url("/")))
        .components(Components().addSecuritySchemes(ACCESS_TOKEN, accessTokenScheme()))
        .addSecurityItem(SecurityRequirement().addList(ACCESS_TOKEN))

    @Bean
    fun requiredFieldsAreNeverNull() = OpenApiCustomizer { api ->
        api.components.schemas.values.forEach { schema ->
            schema.required.orEmpty().mapNotNull { schema.properties[it] }.forEach { it.refuseNull() }
        }
    }

    private fun Schema<*>.refuseNull() {
        types?.remove("null")
        enum?.removeAll { it == null }
    }

    private fun accessTokenScheme() = SecurityScheme()
        .type(SecurityScheme.Type.HTTP)
        .scheme("bearer")
        .bearerFormat("JWT")

    private companion object {
        const val ACCESS_TOKEN = "accessToken"
    }
}
