package com.upatayo.identity.internal.users

import com.upatayo.identity.CurrentUser
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

data class AdminMeResponse(val id: UUID, val email: String)

@RestController
class AdminMeController {

    @GetMapping("/api/v1/admin/me")
    fun getAdminMe(user: CurrentUser) = AdminMeResponse(id = user.id, email = user.email)
}
