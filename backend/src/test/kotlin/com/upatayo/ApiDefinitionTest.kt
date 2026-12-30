package com.upatayo

import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.context.TestPropertySource
import org.springframework.test.web.servlet.get
import tools.jackson.databind.json.JsonMapper
import kotlin.io.path.Path
import kotlin.io.path.createParentDirectories
import kotlin.io.path.exists
import kotlin.io.path.readText
import kotlin.io.path.writeText
import kotlin.test.assertEquals

@TestPropertySource(properties = ["springdoc.api-docs.enabled=true"])
class ApiDefinitionTest : ApiTest() {

    @Autowired
    private lateinit var json: JsonMapper

    @Test
    fun `committed definition matches the code`() {
        val current = json.readTree(definitionFromCode())

        if (System.getProperty("updateApiDefinition").toBoolean()) {
            val text = json.writerWithDefaultPrettyPrinter().writeValueAsString(current)
            definitionFile.createParentDirectories().writeText(text.replace("\r\n", "\n") + "\n")
        }

        val committed = if (definitionFile.exists()) json.readTree(definitionFile.readText()) else null
        assertEquals(
            current,
            committed,
            "API changed. Run: ./gradlew test --tests '*ApiDefinitionTest' -PupdateApiDefinition",
        )
    }

    @Test
    fun `fields the backend insists on cannot be null`() {
        val fields = json.readTree(definitionFromCode())
            .at("/components/schemas/CreateLandlordAccountRequest/properties")
        val requiredKind = json.readTree("""{"type": "string", "enum": ["INDIVIDUAL", "PROPERTY_MANAGER"]}""")

        assertEquals(requiredKind, fields["kind"])
        assertEquals("string", fields["name"]["type"].asString())
    }

    private fun definitionFromCode() = mockMvc.get("/v3/api-docs")
        .andExpect { status { isOk() } }
        .andReturn().response.contentAsString

    private companion object {
        val definitionFile = Path("../packages/api-client/openapi.json")
    }
}
