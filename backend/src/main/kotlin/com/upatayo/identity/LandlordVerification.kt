package com.upatayo.identity

import java.util.UUID

enum class VerificationStatus { NOT_SENT, WAITING, VERIFIED, RETURNED }

interface LandlordVerification {

    fun statusOf(landlordAccountId: UUID): VerificationStatus
}
