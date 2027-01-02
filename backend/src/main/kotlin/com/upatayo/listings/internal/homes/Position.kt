package com.upatayo.listings.internal.homes

import jakarta.validation.constraints.DecimalMax
import jakarta.validation.constraints.DecimalMin
import java.security.SecureRandom
import kotlin.math.PI
import kotlin.math.asin
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

data class Position(
    @field:DecimalMin("4", message = OUTSIDE)
    @field:DecimalMax("21.5", message = OUTSIDE)
    val latitude: Double,

    @field:DecimalMin("114", message = OUTSIDE)
    @field:DecimalMax("127", message = OUTSIDE)
    val longitude: Double,
) {

    fun distanceTo(other: Position): Double {
        val north = Math.toRadians(other.latitude - latitude)
        val east = Math.toRadians(other.longitude - longitude)
        val angle = sin(north / 2).pow(2) +
            cos(Math.toRadians(latitude)) * cos(Math.toRadians(other.latitude)) * sin(east / 2).pow(2)
        return 2 * EARTH_RADIUS * asin(sqrt(angle))
    }

    fun approximate(previous: Position? = null): Position {
        val stillNear = previous?.takeIf { distanceTo(it) in NEAREST..FARTHEST }
        return stillNear
            ?: pointAt(distance = random.nextDouble(NEAREST, FARTHEST), direction = random.nextDouble(2 * PI))
    }

    private fun pointAt(distance: Double, direction: Double): Position {
        val angle = distance / EARTH_RADIUS
        val startLatitude = Math.toRadians(latitude)
        val endLatitude = asin(
            sin(startLatitude) * cos(angle) + cos(startLatitude) * sin(angle) * cos(direction),
        )
        val east = atan2(
            sin(direction) * sin(angle) * cos(startLatitude),
            cos(angle) - sin(startLatitude) * sin(endLatitude),
        )
        return Position(Math.toDegrees(endLatitude), longitude + Math.toDegrees(east))
    }

    private companion object {
        const val OUTSIDE = "Choose a point in the Philippines."
        const val EARTH_RADIUS = 6_371_000.0
        const val NEAREST = 150.0
        const val FARTHEST = 400.0
        val random = SecureRandom()
    }
}

fun positionOf(latitude: Double?, longitude: Double?): Position? =
    if (latitude == null || longitude == null) null else Position(latitude, longitude)
