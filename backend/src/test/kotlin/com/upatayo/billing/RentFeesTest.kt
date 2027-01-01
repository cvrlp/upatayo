package com.upatayo.billing

import com.upatayo.ApiTest
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import kotlin.random.Random
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class RentFeesTest : ApiTest() {

    @Autowired
    private lateinit var fees: RentFees

    @Test
    fun `fee matches the design examples`() {
        assertEquals(RentPrice(500_000, 16_000, 516_000), fees.priceOf(500_000))
        assertEquals(RentPrice(1_500_000, 48_000, 1_548_000), fees.priceOf(1_500_000))
        assertEquals(RentPrice(3_000_000, 96_000, 3_096_000), fees.priceOf(3_000_000))
    }

    @Test
    fun `fee rounds half up`() {
        assertEquals(32_000, fees.priceOf(1_000_015).serviceFeeCentavos)
        assertEquals(32_001, fees.priceOf(1_000_016).serviceFeeCentavos)
    }

    @Test
    fun `highest rent within a budget`() {
        assertEquals(2_422_481, fees.highestRentWithin(2_500_000))
        assertEquals(0, fees.highestRentWithin(0))
    }

    @Test
    fun `highest rent is never too high or too low`() {
        val random = Random(seed = 2027)
        repeat(10_000) {
            val budget = random.nextLong(1_000_000_000)
            val rent = fees.highestRentWithin(budget)

            assertTrue(fees.priceOf(rent).monthlyTotalCentavos <= budget, "$rent is over $budget")
            assertTrue(fees.priceOf(rent + 1).monthlyTotalCentavos > budget, "$rent is not the highest for $budget")
        }
    }

    @Test
    fun `amounts that make no sense are refused`() {
        assertThrows<IllegalArgumentException> { fees.priceOf(-1) }
        assertThrows<IllegalArgumentException> { fees.highestRentWithin(-1) }
        assertThrows<ArithmeticException> { fees.priceOf(Long.MAX_VALUE) }
        assertThrows<ArithmeticException> { fees.highestRentWithin(Long.MAX_VALUE) }
    }
}
