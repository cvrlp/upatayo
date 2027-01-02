package com.upatayo.listings.internal

import com.upatayo.listings.internal.db.tables.records.ListingRecord
import com.upatayo.listings.internal.db.tables.references.LISTING
import org.jooq.DSLContext
import java.time.LocalDate
import java.time.OffsetDateTime
import java.util.UUID

fun DSLContext.addHome(title: String, change: ListingRecord.() -> Unit = {}): UUID {
    val home = newRecord(LISTING).apply {
        id = UUID.randomUUID()
        landlordAccountId = UUID.randomUUID()
        status = "PUBLISHED"
        this.title = title
        description = "A quiet home."
        barangayCode = "1380300020"
        streetAddress = "12 secret-street"
        latitude = 14.554391
        longitude = 121.023938
        publicLatitude = 14.556
        publicLongitude = 121.026
        rentCentavos = 1_500_000
        depositMonths = 2
        advanceMonths = 1
        bedrooms = 0
        bathrooms = 1
        floorAreaSqm = 24
        furnishing = "FURNISHED"
        petsAllowed = true
        availableFrom = LocalDate.of(2027, 2, 1)
        submittedAt = OffsetDateTime.parse("2026-12-31T08:00:00+08:00")
        publishedAt = OffsetDateTime.parse("2027-01-01T08:00:00+08:00")
        change()
    }
    home.insert()
    return home.id!!
}
