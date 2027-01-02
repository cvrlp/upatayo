package com.upatayo.billing.internal

import com.upatayo.billing.RentFees
import com.upatayo.billing.RentPrice
import org.springframework.boot.context.properties.ConfigurationProperties
import org.springframework.boot.context.properties.EnableConfigurationProperties
import org.springframework.stereotype.Service
import java.lang.Math.addExact
import java.lang.Math.multiplyExact

@ConfigurationProperties("upatayo.billing")
data class BillingProperties(val serviceFeeBasisPoints: Long) {

    init {
        require(serviceFeeBasisPoints in 0..WHOLE) { "The service fee must be from 0 to $WHOLE basis points." }
    }
}

@Service
@EnableConfigurationProperties(BillingProperties::class)
class SettingsRentFees(properties: BillingProperties) : RentFees {

    override val serviceFeeBasisPoints = properties.serviceFeeBasisPoints

    override fun priceOf(rentCentavos: Long): RentPrice {
        require(rentCentavos >= 0) { "Rent cannot be negative." }
        val fee = addExact(multiplyExact(rentCentavos, serviceFeeBasisPoints), WHOLE / 2) / WHOLE
        return RentPrice(rentCentavos, fee, addExact(rentCentavos, fee))
    }

    override fun highestRentWithin(monthlyTotalCentavos: Long): Long {
        require(monthlyTotalCentavos >= 0) { "A budget cannot be negative." }
        val roundedDown = WHOLE / 2 - 1
        return addExact(multiplyExact(monthlyTotalCentavos, WHOLE), roundedDown) /
            (WHOLE + serviceFeeBasisPoints)
    }
}

private const val WHOLE = 10_000L
