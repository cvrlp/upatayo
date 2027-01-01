package com.upatayo.listings.internal.places

import io.swagger.v3.oas.annotations.security.SecurityRequirements
import jakarta.validation.constraints.Size
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.RestController

data class PlaceResponse(
    val code: String,
    val level: PlaceLevel,
    val name: String,
    val label: String,
    val latitude: Double,
    val longitude: Double,
)

@RestController
@SecurityRequirements
class PlaceController(private val places: Places) {

    @GetMapping("/api/v1/places")
    fun searchPlaces(@RequestParam @Size(max = 100) query: String): List<PlaceResponse> =
        places.search(query).map { it.toResponse() }

    @GetMapping("/api/v1/places/{code}")
    fun getPlace(@PathVariable code: String): PlaceResponse = places.withCode(code).toResponse()

    @GetMapping("/api/v1/places/{code}/barangays")
    fun getBarangays(@PathVariable code: String): List<PlaceResponse> = places.barangaysOf(code).map { it.toResponse() }

    private fun Place.toResponse() = PlaceResponse(code, level, name, label, latitude, longitude)
}
