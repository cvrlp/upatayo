package com.upatayo.documents.internal

import com.upatayo.ApiTest
import com.upatayo.documents.DocumentOwner
import com.upatayo.documents.Documents
import com.upatayo.documents.TooManyDocumentsException
import com.upatayo.documents.internal.db.tables.references.DOCUMENT
import com.upatayo.platform.FileStorage
import com.upatayo.platform.StorageArea
import com.upatayo.platform.StorageArea.DOCUMENTS
import org.jooq.DSLContext
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.core.io.ByteArrayResource
import org.springframework.transaction.IllegalTransactionStateException
import org.springframework.transaction.support.TransactionTemplate
import java.time.Duration
import java.time.OffsetDateTime
import java.util.UUID
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

class DocumentCleanupTest : ApiTest() {

    @Autowired
    private lateinit var documents: Documents

    @Autowired
    private lateinit var cleanup: DocumentCleanup

    @Autowired
    private lateinit var storage: FileStorage

    @Autowired
    private lateinit var db: DSLContext

    @Autowired
    private lateinit var transaction: TransactionTemplate

    private val home = UUID.randomUUID()
    private val file = ByteArrayResource("%PDF-1.7\nA made-up file.".toByteArray())

    @BeforeEach
    fun startWithoutDocuments() {
        db.deleteFrom(DOCUMENT).execute()
    }

    @Test
    fun `a file is deleted on day 90 and not on day 89`() {
        val document = add()

        daysPass(89)
        cleanup.run()
        assertEquals(listOf(document), documents.of(home).map { it.id })
        assertNotNull(storage.read(DOCUMENTS, "$document"))

        daysPass(1)
        assertEquals(emptyList(), documents.of(home))
        cleanup.run()
        assertNull(storage.read(DOCUMENTS, "$document"))
        assertEquals(0, db.fetchCount(DOCUMENT))
    }

    @Test
    fun `a file that waits for an answer is never deleted`() {
        val document = add()
        daysPass(80)
        transaction.executeWithoutResult { assertEquals(1, documents.hold(home)) }

        daysPass(400)
        cleanup.run()
        assertEquals(listOf(document), documents.of(home).map { it.id })

        transaction.executeWithoutResult { documents.release(home) }
        daysPass(89)
        cleanup.run()
        assertNotNull(storage.read(DOCUMENTS, "$document"))
        daysPass(1)
        cleanup.run()
        assertNull(storage.read(DOCUMENTS, "$document"))
    }

    @Test
    fun `a file that could not be added is deleted after an hour`() {
        add(most = 1)
        val refused = documents.upload(file)
        assertThrows<TooManyDocumentsException> { attach(refused, most = 1) }

        timePasses(Duration.ofMinutes(59))
        cleanup.run()
        assertNotNull(storage.read(DOCUMENTS, "$refused"))

        timePasses(Duration.ofMinutes(1))
        cleanup.run()
        assertNull(storage.read(DOCUMENTS, "$refused"))
        assertEquals(1, db.fetchCount(DOCUMENT))
    }

    @Test
    fun `a file can only get one owner`() {
        val document = add()

        assertThrows<RuntimeException> {
            transaction.execute { documents.attach(document, DocumentOwner.LANDLORD, UUID.randomUUID(), most = 2) }
        }

        assertEquals(listOf(document), documents.of(home).map { it.id })
    }

    @Test
    fun `files are deleted later when the storage does not answer`() {
        val document = add()
        transaction.executeWithoutResult { documents.deleteAll(home) }
        val broken = object : FileStorage by storage {
            override fun delete(area: StorageArea, key: String) = error("No answer")
        }

        assertThrows<IllegalStateException> { DocumentCleanup(db, broken, transaction).run() }
        assertEquals(1, db.fetchCount(DOCUMENT))

        cleanup.run()
        assertNull(storage.read(DOCUMENTS, "$document"))
        assertEquals(0, db.fetchCount(DOCUMENT))
    }

    @Test
    fun `nothing about a file changes without a transaction`() {
        val document = add()

        listOf<() -> Unit>(
            { documents.hold(home) },
            { documents.release(home) },
            { documents.delete(document, home) },
            { documents.deleteAll(home) },
            { transaction.executeWithoutResult { documents.upload(file) } },
        ).forEach { change -> assertThrows<IllegalTransactionStateException> { change() } }

        assertEquals(listOf(document), documents.of(home).map { it.id })
    }

    private fun add(most: Int = 10): UUID = documents.upload(file).also { attach(it, most) }

    private fun attach(document: UUID, most: Int) {
        transaction.execute { documents.attach(document, DocumentOwner.HOME, home, most) }
    }

    private fun daysPass(days: Long) = timePasses(Duration.ofDays(days))

    private fun timePasses(time: Duration) {
        db.selectFrom(DOCUMENT).where(DOCUMENT.DELETE_AFTER.isNotNull).fetch().forEach { document ->
            val end: OffsetDateTime = document.deleteAfter!!
            document.deleteAfter = end.minus(time)
            document.update()
        }
    }
}
