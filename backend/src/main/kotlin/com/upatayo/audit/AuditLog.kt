package com.upatayo.audit

import java.util.UUID

interface AuditLog {

    fun record(
        staffId: UUID,
        action: String,
        subjectType: String,
        subjectId: UUID,
        details: Map<String, String> = emptyMap(),
    )
}
