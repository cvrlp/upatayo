package com.upatayo.identity.internal.landlords

import com.upatayo.identity.CurrentUser
import com.upatayo.identity.LandlordKind
import com.upatayo.identity.LandlordRole
import com.upatayo.platform.ONE_LINE
import jakarta.validation.Valid
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

class CreateLandlordAccountRequest(name: String?, kind: LandlordKind?) {

    @field:NotBlank(message = "Enter a name.")
    @field:Size(max = 120, message = "Use 120 characters or fewer.")
    @field:Pattern(regexp = ONE_LINE, message = "Remove line breaks and hidden characters.")
    val name: String? = name?.trim()

    @field:NotNull(message = "Choose what kind of landlord you are.")
    val kind: LandlordKind? = kind
}

data class LandlordAccountResponse(val id: UUID, val name: String, val kind: LandlordKind, val role: LandlordRole)

@RestController
class LandlordAccountController(private val landlordAccounts: LandlordAccounts) {

    @PostMapping("/api/v1/landlord-accounts")
    @ResponseStatus(HttpStatus.CREATED)
    fun createLandlordAccount(
        user: CurrentUser,
        @Valid @RequestBody request: CreateLandlordAccountRequest,
    ): LandlordAccountResponse = landlordAccounts
        .create(name = request.name!!, kind = request.kind!!, ownerId = user.id)
        .toResponse()

    @GetMapping("/api/v1/landlord-accounts/{id}")
    fun getLandlordAccount(user: CurrentUser, @PathVariable id: UUID): LandlordAccountResponse = landlordAccounts
        .membershipOf(userId = user.id, landlordAccountId = id)
        .toResponse()

    private fun LandlordMembership.toResponse() = LandlordAccountResponse(accountId, name, kind, role)
}
