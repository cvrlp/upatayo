package com.upatayo.platform

import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.RestController

data class StatusResponse(val status: String)

@RestController
class StatusController {

    @GetMapping("/api/v1/status")
    fun getStatus() = StatusResponse(status = "ok")
}
