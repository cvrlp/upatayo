package com.upatayo.identity

import org.springframework.http.HttpStatus
import org.springframework.web.ErrorResponseException
import java.util.UUID

interface LandlordAccess {

    fun roleOf(userId: UUID, landlordAccountId: UUID): LandlordRole

    fun isMember(userId: UUID, landlordAccountId: UUID): Boolean
}

class LandlordAccountNotFoundException : ErrorResponseException(HttpStatus.NOT_FOUND) {

    init {
        setTitle("Landlord account not found")
        setDetail("This landlord account does not exist, or you do not have access to it.")
    }
}
