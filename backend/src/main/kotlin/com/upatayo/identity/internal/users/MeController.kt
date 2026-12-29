package com.upatayo.identity.internal.users

import com.upatayo.identity.CurrentUser
import com.upatayo.identity.LandlordKind
import com.upatayo.identity.LandlordRole
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

data class MeResponse(val id: UUID, val email: String, val landlordAccounts: List<LandlordMembership>)

data class LandlordMembership(val accountId: UUID, val name: String, val kind: LandlordKind, val role: LandlordRole)

@RestController
class MeController {

    @GetMapping("/api/v1/me")
    fun getMe(user: CurrentUser) = MeResponse(id = user.id, email = user.email, landlordAccounts = emptyList())
}
