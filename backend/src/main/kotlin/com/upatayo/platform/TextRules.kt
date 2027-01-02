package com.upatayo.platform

const val ONE_LINE = "^[^\\x00-\\x1F\\x7F]*$"

const val SEVERAL_LINES = "^[^\\x00-\\x08\\x0B-\\x1F\\x7F]*$"

fun String.cleaned() = replace("\r\n", "\n").trim()
