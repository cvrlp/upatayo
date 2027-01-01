package com.upatayo.listings.internal.homes

import org.junit.jupiter.api.Test
import kotlin.random.Random
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class PositionTest {

    private val makati = Position(14.554391, 121.023938)

    @Test
    fun `distance is in meters`() {
        val cebuCity = Position(10.293, 123.902)

        assertEquals(567_000.0, makati.distanceTo(cebuCity), absoluteTolerance = 1_000.0)
        assertEquals(0.0, makati.distanceTo(makati))
    }

    @Test
    fun `public point is near but not exact`() {
        val random = Random(seed = 2027)
        repeat(1_000) {
            val home = Position(random.nextDouble(4.6, 20.9), random.nextDouble(114.2, 126.6))

            assertTrue(home.distanceTo(home.approximate()) in 150.0..400.0, "$home")
        }
    }

    @Test
    fun `public points go in every direction`() {
        val points = List(200) { makati.approximate() }

        assertEquals(200, points.toSet().size)
        for (north in listOf(true, false)) {
            for (east in listOf(true, false)) {
                assertTrue(
                    points.any { it.latitude > makati.latitude == north && it.longitude > makati.longitude == east },
                    "north $north, east $east",
                )
            }
        }
    }

    @Test
    fun `a small correction keeps the public point`() {
        val center = makati.approximate()
        val home = Position(center.latitude + 0.0025, center.longitude)
        val corrected = Position(home.latitude + 0.0001, home.longitude)

        assertEquals(center, home.approximate(previous = center))
        assertEquals(center, corrected.approximate(previous = center))
    }

    @Test
    fun `a move replaces the public point`() {
        val previous = makati.approximate()

        assertNotEquals(previous, Position(10.293, 123.902).approximate(previous))
        assertNotEquals(previous, previous.approximate(previous))
    }
}
