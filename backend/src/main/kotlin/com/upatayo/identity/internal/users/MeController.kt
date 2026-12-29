package com.upatayo.identity.internal.users

import com.upatayo.identity.CurrentUser
import com.upatayo.identity.internal.landlords.LandlordAccounts
import com.upatayo.identity.internal.landlords.LandlordMembership
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

data class MeResponse(val id: UUID, val email: String, val landlordAccounts: List<LandlordMembership>)

@RestController
class MeController(private val landlordAccounts: LandlordAccounts) {

    @GetMapping("/api/v1/me")
    fun getMe(user: CurrentUser) = MeResponse(user.id, user.email, landlordAccounts.membershipsOf(user.id))
}
