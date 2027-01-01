package com.upatayo.listings.internal.places

import com.upatayo.ApiTest
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.test.web.servlet.get
import org.springframework.test.web.servlet.post
import tools.jackson.databind.json.JsonMapper
import kotlin.test.assertContains
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class PlaceControllerTest : ApiTest() {

    @Autowired
    private lateinit var json: JsonMapper

    @Test
    fun `makati is found`() {
        mockMvc.get("/api/v1/places") { param("query", "maka") }.andExpect {
            status { isOk() }
            jsonPath("$[0].code") { value("1380300000") }
            jsonPath("$[0].level") { value("CITY") }
            jsonPath("$[0].name") { value("Makati") }
            jsonPath("$[0].label") { value("Makati, Metro Manila") }
            jsonPath("$[0].latitude") { isNumber() }
            jsonPath("$[0].longitude") { isNumber() }
        }
    }

    @Test
    fun `a place is found by its code`() {
        mockMvc.get("/api/v1/places/1380300000").andExpect {
            status { isOk() }
            jsonPath("$.code") { value("1380300000") }
            jsonPath("$.name") { value("Makati") }
        }
        listOf("9999999999", "makati").forEach { code ->
            mockMvc.get("/api/v1/places/$code").andExpect {
                status { isNotFound() }
                jsonPath("$.title") { value("Place not found") }
            }
        }
    }

    @Test
    fun `accents and capital letters do not matter`() {
        listOf("paranaque", "PARAÑAQUE", "Parañaque", "  parañaque ").forEach {
            assertEquals("Parañaque, Metro Manila", search(it).first(), it)
        }
    }

    @Test
    fun `short forms of saint names are found`() {
        assertContains(search("Santo Tomas, Batangas"), "Sto. Tomas City, Batangas")
        assertContains(search("sto tomas"), "Santo Tomas, Pangasinan")
    }

    @Test
    fun `official names are found`() {
        listOf("makati city", "City of Makati", "makati metro manila").forEach {
            assertEquals("Makati, Metro Manila", search(it).first(), it)
        }
        assertEquals("Metro Manila", search("NCR").first())
        assertEquals("Muñoz, Nueva Ecija", search("science city of munoz").first())
    }

    @Test
    fun `a famous city comes before small towns`() {
        assertEquals(setOf("Cebu", "Cebu City, Cebu"), search("cebu").take(2).toSet())
        assertEquals("Quezon City, Metro Manila", search("quezon").first())
        assertEquals("Cebu City, Cebu", search("cebu city").first())
    }

    @Test
    fun `a word inside the name is found`() {
        assertContains(search("manila"), "Metro Manila")
        assertContains(search("oro"), "Cagayan de Oro, Misamis Oriental")
    }

    @Test
    fun `at most ten places come back`() {
        assertEquals(10, search("san").size)
    }

    @Test
    fun `barangays are left out of the search`() {
        assertTrue(search("lahug").isEmpty())
    }

    @Test
    fun `too little text finds nothing`() {
        listOf("", " ", "m", "ñ", "%", "__", "--").forEach { assertTrue(search(it).isEmpty(), it) }
    }

    @Test
    fun `search signs are plain text`() {
        assertFalse("Makati, Metro Manila" in search("ma%ti"))
    }

    @Test
    fun `hidden characters do not break the search`() {
        assertEquals("Makati, Metro Manila", search("mak\u0000ati").first())
    }

    @Test
    fun `too much text is refused`() {
        mockMvc.get("/api/v1/places") { param("query", "a".repeat(101)) }.andExpect {
            status { isBadRequest() }
        }
    }

    @Test
    fun `barangays belong to their city`() {
        val makati = barangaysOf("1380300000")

        assertContains(makati, "Poblacion, Makati")
        assertEquals(makati.sorted(), makati)
        assertTrue(makati.all { it.endsWith(", Makati") })
    }

    @Test
    fun `manila includes its districts`() {
        val manila = barangaysOf("1380600000")

        listOf("Tondo", "Sampaloc", "Ermita").forEach { district ->
            assertTrue(manila.any { it.endsWith(", $district, Manila") }, district)
        }
    }

    @Test
    fun `numbered barangays are in counting order`() {
        val tondo = barangaysOf("1380601000")

        assertTrue(tondo.indexOf("Barangay 2, Tondo, Manila") < tondo.indexOf("Barangay 10, Tondo, Manila"))
    }

    @Test
    fun `a province has no barangay list`() {
        listOf("0702200000", "0000000000", "makati").forEach { code ->
            mockMvc.get("/api/v1/places/$code/barangays").andExpect {
                status { isNotFound() }
                jsonPath("$.title") { value("City not found") }
            }
        }
    }

    @Test
    fun `only reading is public`() {
        mockMvc.post("/api/v1/places").andExpect { status { isUnauthorized() } }
    }

    private fun search(query: String) = labels("/api/v1/places", "query" to query)

    private fun barangaysOf(cityCode: String) = labels("/api/v1/places/$cityCode/barangays")

    private fun labels(address: String, vararg params: Pair<String, String>): List<String> {
        val reply = mockMvc.get(address) { params.forEach { (name, value) -> param(name, value) } }
            .andExpect { status { isOk() } }
            .andReturn().response.contentAsByteArray
        return json.readTree(reply).values().map { it["label"].asString() }
    }
}
