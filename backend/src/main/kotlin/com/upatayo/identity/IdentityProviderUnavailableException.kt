package com.upatayo.identity

import org.springframework.http.HttpStatus
import org.springframework.web.ErrorResponseException

class IdentityProviderUnavailableException(cause: Throwable) :
    ErrorResponseException(HttpStatus.SERVICE_UNAVAILABLE, cause) {

    init {
        setTitle("Sign-in service unavailable")
        setDetail("We could not reach the sign-in service. Please try again in a moment.")
    }
}
