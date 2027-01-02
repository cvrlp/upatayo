package com.upatayo.documents

import org.springframework.core.io.ByteArrayResource
import org.springframework.core.io.Resource
import org.springframework.http.ContentDisposition
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.http.ResponseEntity
import org.springframework.web.ErrorResponseException
import java.time.OffsetDateTime
import java.util.UUID

enum class DocumentType(val contentType: MediaType) {
    PHOTO(MediaType.IMAGE_JPEG),
    PDF(MediaType.APPLICATION_PDF),
}

enum class DocumentOwner { LANDLORD, HOME }

data class DocumentResponse(val id: UUID, val type: DocumentType, val addedAt: OffsetDateTime)

interface Documents {

    fun upload(file: Resource): UUID

    fun attach(id: UUID, owner: DocumentOwner, ownerId: UUID, most: Int): DocumentResponse

    fun of(ownerId: UUID): List<DocumentResponse>

    fun open(id: UUID, ownerId: UUID, adminId: UUID): OpenedDocument

    fun hold(ownerId: UUID): Int

    fun release(ownerId: UUID)

    fun delete(id: UUID, ownerId: UUID)

    fun deleteAll(ownerId: UUID)
}

class OpenedDocument(private val id: UUID, private val type: DocumentType, private val bytes: ByteArray) {

    fun toReply(): ResponseEntity<Resource> {
        val reply = ResponseEntity.ok().contentType(type.contentType).header("Content-Security-Policy", "sandbox")
        if (type == DocumentType.PDF) {
            reply.headers { it.contentDisposition = ContentDisposition.attachment().filename("$id.pdf").build() }
        }
        return reply.body(ByteArrayResource(bytes))
    }
}

class DocumentNotAcceptedException(cause: Throwable) : ErrorResponseException(HttpStatus.BAD_REQUEST, cause) {

    init {
        setTitle("File not accepted")
        setDetail("Use a JPEG or PNG photo, or a PDF.")
    }
}

class TooManyDocumentsException(most: Int) : ErrorResponseException(HttpStatus.CONFLICT) {

    init {
        setTitle("Too many files")
        setDetail("You can add up to $most files. Delete one first.")
    }
}

class DocumentNotFoundException : ErrorResponseException(HttpStatus.NOT_FOUND) {

    init {
        setTitle("File not found")
        setDetail("This file may already be deleted.")
    }
}
