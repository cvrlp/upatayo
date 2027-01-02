package com.upatayo.audit.internal

import com.upatayo.audit.AuditLog
import com.upatayo.audit.internal.db.tables.references.ENTRY
import org.jooq.DSLContext
import org.jooq.JSONB
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Propagation
import org.springframework.transaction.annotation.Transactional
import tools.jackson.databind.json.JsonMapper
import java.util.UUID

@Service
class DatabaseAuditLog(private val db: DSLContext, private val json: JsonMapper) : AuditLog {

    @Transactional(propagation = Propagation.MANDATORY)
    override fun record(
        staffId: UUID,
        action: String,
        subjectType: String,
        subjectId: UUID,
        details: Map<String, String>,
    ) {
        db.insertInto(ENTRY)
            .set(ENTRY.STAFF_ID, staffId)
            .set(ENTRY.ACTION, action)
            .set(ENTRY.SUBJECT_TYPE, subjectType)
            .set(ENTRY.SUBJECT_ID, subjectId)
            .set(ENTRY.DETAILS, JSONB.jsonb(json.writeValueAsString(details)))
            .execute()
    }
}
