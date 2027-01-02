package com.upatayo.platform

import org.springframework.http.HttpStatus
import org.springframework.web.ErrorResponseException

class InvalidFieldsException(errors: Map<String, String>, title: String = "Bad Request") :
    ErrorResponseException(HttpStatus.BAD_REQUEST) {

    init {
        setTitle(title)
        body.setProperty("errors", errors)
    }
}
