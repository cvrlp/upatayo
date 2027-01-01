package com.upatayo.identity

import java.util.UUID

interface LandlordDirectory {

    fun nameOf(landlordAccountId: UUID): String
}
