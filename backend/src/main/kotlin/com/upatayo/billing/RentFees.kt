package com.upatayo.billing

data class RentPrice(val rentCentavos: Long, val serviceFeeCentavos: Long, val monthlyTotalCentavos: Long)

interface RentFees {

    val serviceFeeBasisPoints: Long

    fun priceOf(rentCentavos: Long): RentPrice

    fun highestRentWithin(monthlyTotalCentavos: Long): Long
}
