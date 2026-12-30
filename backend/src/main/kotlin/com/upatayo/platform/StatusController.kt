package com.upatayo.platform

import io.swagger.v3.oas.annotations.security.SecurityRequirements
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

data class StatusResponse(val status: String)

@RestController
class StatusController {

    @GetMapping("/api/v1/status")
    @SecurityRequirements
    fun getStatus() = StatusResponse(status = "ok")
}
