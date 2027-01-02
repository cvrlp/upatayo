package com.upatayo.audit.internal

import com.upatayo.ApiTest
import com.upatayo.audit.AuditLog
import com.upatayo.audit.internal.db.tables.references.ENTRY
import org.jooq.DSLContext
import org.jooq.JSONB
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.dao.DataIntegrityViolationException
import org.springframework.transaction.IllegalTransactionStateException
import org.springframework.transaction.support.TransactionTemplate
import java.time.Duration
import java.time.OffsetDateTime
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class AuditLogTest : ApiTest() {

    @Autowired
    private lateinit var auditLog: AuditLog

    @Autowired
    private lateinit var db: DSLContext

    @Autowired
    private lateinit var transaction: TransactionTemplate

    private val staffId = UUID.randomUUID()
    private val homeId = UUID.randomUUID()

    @Test
    fun `an entry keeps who, what and when`() {
        record("HOME_RETURNED", mapOf("reason" to "The kitchen is not in the “photos”.\nPlease add one."))
        record("HOME_APPROVED")

        val (returned, approved) = entries()
        assertEquals(staffId, returned.staffId)
        assertEquals("HOME_RETURNED", returned.action)
        assertEquals("HOME", returned.subjectType)
        assertEquals(homeId, returned.subjectId)
        assertEquals(
            JSONB.jsonb("""{"reason": "The kitchen is not in the “photos”.\nPlease add one."}"""),
            returned.details,
        )
        assertTrue(Duration.between(returned.createdAt, OffsetDateTime.now()).abs() < Duration.ofMinutes(1))
        assertEquals("HOME_APPROVED", approved.action)
        assertEquals(JSONB.jsonb("{}"), approved.details)
    }

    @Test
    fun `an entry cannot be changed or deleted`() {
        record("HOME_APPROVED")
        val before = entries()

        assertRefused("update audit.entry set action = 'HOME_RETURNED' where subject_id = '$homeId'")
        assertRefused("delete from audit.entry where subject_id = '$homeId'")
        assertRefused("truncate audit.entry")
        assertRefused(
            """
            insert into audit.entry select * from audit.entry where subject_id = '$homeId'
            on conflict (id) do update set action = 'HOME_RETURNED'
            """,
        )
        assertEquals(before, entries())
    }

    @Test
    fun `an entry is safe when ordinary rules are switched off`() {
        record("HOME_APPROVED")

        transaction.executeWithoutResult { attempt ->
            db.execute("set local session_replication_role = replica")
            assertRefused("delete from audit.entry where subject_id = '$homeId'")
            attempt.setRollbackOnly()
        }
        assertEquals(1, entries().size)
    }

    @Test
    fun `an action that fails leaves no entry`() {
        assertThrows<IllegalStateException> {
            transaction.executeWithoutResult {
                auditLog.record(staffId, "HOME_APPROVED", "HOME", homeId)
                error("The home could not be approved.")
            }
        }

        assertEquals(0, entries().size)
    }

    @Test
    fun `an entry needs the transaction of its action`() {
        assertThrows<IllegalTransactionStateException> {
            auditLog.record(staffId, "HOME_APPROVED", "HOME", homeId)
        }

        assertEquals(0, entries().size)
    }

    @Test
    fun `an entry has limits`() {
        assertThrows<DataIntegrityViolationException> { record("Home approved") }
        assertThrows<DataIntegrityViolationException> { record("A".repeat(65)) }
        assertThrows<DataIntegrityViolationException> {
            record("HOME_RETURNED", mapOf("reason" to "a".repeat(10_000)))
        }

        record("HOME_RETURNED", mapOf("reason" to "€".repeat(1_000)))
        assertEquals(1, entries().size)
    }

    private fun record(action: String, details: Map<String, String> = emptyMap()) =
        transaction.executeWithoutResult { auditLog.record(staffId, action, "HOME", homeId, details) }

    private fun assertRefused(sql: String) {
        val refusal = assertThrows<DataIntegrityViolationException>(sql) { db.execute(sql) }
        assertTrue("An audit entry is permanent." in refusal.message.orEmpty())
    }

    private fun entries() = db.selectFrom(ENTRY).where(ENTRY.SUBJECT_ID.eq(homeId)).orderBy(ENTRY.ID).fetch()
}
