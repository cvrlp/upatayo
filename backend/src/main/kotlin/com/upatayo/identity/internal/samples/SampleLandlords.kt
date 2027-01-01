package com.upatayo.identity.internal.samples

import com.upatayo.identity.LandlordKind
import com.upatayo.identity.internal.db.tables.references.LANDLORD_ACCOUNT
import org.jooq.DSLContext
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.context.annotation.Profile
import org.springframework.stereotype.Component
import java.util.UUID

@Component
@Profile("local")
class SampleLandlords(private val db: DSLContext) : ApplicationRunner {

    override fun run(args: ApplicationArguments) {
        add("00000000-0000-4000-8000-000000000001", "Sample Landlord", LandlordKind.INDIVIDUAL)
        add("00000000-0000-4000-8000-000000000002", "Sample Property Manager", LandlordKind.PROPERTY_MANAGER)
    }

    private fun add(id: String, name: String, kind: LandlordKind) {
        db.insertInto(LANDLORD_ACCOUNT)
            .set(LANDLORD_ACCOUNT.ID, UUID.fromString(id))
            .set(LANDLORD_ACCOUNT.NAME, name)
            .set(LANDLORD_ACCOUNT.KIND, kind.name)
            .onConflictDoNothing()
            .execute()
    }
}
