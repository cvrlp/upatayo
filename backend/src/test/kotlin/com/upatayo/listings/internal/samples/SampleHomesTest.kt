package com.upatayo.listings.internal.samples

import com.upatayo.ApiTest
import com.upatayo.identity.internal.samples.SampleLandlords
import com.upatayo.listings.internal.db.tables.references.LISTING
import com.upatayo.listings.internal.db.tables.references.LISTING_PHOTO
import org.jooq.DSLContext
import org.jooq.impl.DSL.selectCount
import org.jooq.impl.DSL.table
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.DefaultApplicationArguments
import org.springframework.context.ApplicationContext
import org.springframework.test.context.ActiveProfiles
import kotlin.test.assertEquals
import kotlin.test.assertTrue

@ActiveProfiles("local")
class SampleHomesTest : ApiTest() {

    @Autowired
    private lateinit var sampleLandlords: SampleLandlords

    @Autowired
    private lateinit var sampleHomes: SampleHomes

    @Autowired
    private lateinit var db: DSLContext

    @Test
    fun `every sample is complete`() {
        val photos = selectCount().from(LISTING_PHOTO).where(LISTING_PHOTO.LISTING_ID.eq(LISTING.ID)).asField<Int>()

        val homes = db.select(LISTING.TITLE, LISTING.STATUS, photos).from(LISTING).fetch()

        assertEquals(13, homes.size)
        homes.forEach { (title, status, photos) ->
            assertEquals("PUBLISHED", status, title)
            assertTrue(photos >= 5, "$title has $photos photos")
        }
    }

    @Test
    fun `every sample belongs to a landlord`() {
        val withoutLandlord = db.fetch(
            """
            select title from listings.listing
            where landlord_account_id not in (select id from identity.landlord_account)
            """,
        )

        assertEquals(2, db.fetchValue("select count(distinct landlord_account_id)::int from listings.listing"))
        assertEquals(emptyList(), withoutLandlord.getValues(0))
    }

    @Test
    fun `samples load once`() {
        val before = savedRows()

        startAgain()

        assertEquals(before, savedRows())
    }

    @Test
    fun `a missing sample is added again`() {
        val before = savedRows()
        val home = db.select(LISTING.ID).from(LISTING).limit(1).fetchSingle().value1()
        db.deleteFrom(LISTING_PHOTO).where(LISTING_PHOTO.LISTING_ID.eq(home)).execute()
        db.deleteFrom(LISTING).where(LISTING.ID.eq(home)).execute()

        startAgain()

        assertEquals(before, savedRows())
    }

    private fun startAgain() {
        sampleLandlords.run(DefaultApplicationArguments())
        sampleHomes.run(DefaultApplicationArguments())
    }

    private fun savedRows() = listOf("identity.landlord_account", "listings.listing", "listings.listing_photo")
        .associateWith { db.fetchCount(table(it)) }
}

class SamplesOutsideLocalTest : ApiTest() {

    @Autowired
    private lateinit var context: ApplicationContext

    @Test
    fun `samples only load locally`() {
        val samples = context.getBeanNamesForType(SampleHomes::class.java) +
            context.getBeanNamesForType(SampleLandlords::class.java)

        assertEquals(emptyList(), samples.toList())
    }
}
