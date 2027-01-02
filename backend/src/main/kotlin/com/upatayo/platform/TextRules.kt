package com.upatayo.platform

const val ONE_LINE = "^[^\\x00-\\x1F\\x7F]*$"

const val SEVERAL_LINES = "^[^\\x00-\\x08\\x0B-\\x1F\\x7F]*$"

const val HIDDEN_CHARACTERS = "Remove hidden characters."

const val REASON_LENGTH = "Write 10 to 1,000 characters."

fun String.cleaned() = replace("\r\n", "\n").trim()
