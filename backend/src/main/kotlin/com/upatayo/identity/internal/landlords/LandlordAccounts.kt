package com.upatayo.identity.internal.landlords

import com.upatayo.identity.LandlordAccess
import com.upatayo.identity.LandlordAccountNotFoundException
import com.upatayo.identity.LandlordDirectory
import com.upatayo.identity.LandlordKind
import com.upatayo.identity.LandlordRole
import com.upatayo.identity.internal.db.tables.references.LANDLORD_ACCOUNT
import com.upatayo.identity.internal.db.tables.references.LANDLORD_MEMBER
import org.jooq.DSLContext
import org.jooq.Record
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.util.UUID

data class LandlordMembership(val accountId: UUID, val name: String, val kind: LandlordKind, val role: LandlordRole)

@Service
class LandlordAccounts(private val db: DSLContext) :
    LandlordAccess,
    LandlordDirectory {

    @Transactional
    fun create(name: String, kind: LandlordKind, ownerId: UUID): LandlordMembership {
        val accountId = db.insertInto(LANDLORD_ACCOUNT)
            .set(LANDLORD_ACCOUNT.NAME, name)
            .set(LANDLORD_ACCOUNT.KIND, kind.name)
            .returning(LANDLORD_ACCOUNT.ID)
            .fetchSingle { it.id!! }

        db.insertInto(LANDLORD_MEMBER)
            .set(LANDLORD_MEMBER.LANDLORD_ACCOUNT_ID, accountId)
            .set(LANDLORD_MEMBER.USER_ID, ownerId)
            .set(LANDLORD_MEMBER.ROLE, LandlordRole.OWNER.name)
            .execute()

        return LandlordMembership(accountId, name, kind, LandlordRole.OWNER)
    }

    fun membershipsOf(userId: UUID): List<LandlordMembership> = selectMemberships()
        .where(LANDLORD_MEMBER.USER_ID.eq(userId))
        .orderBy(LANDLORD_ACCOUNT.CREATED_AT, LANDLORD_ACCOUNT.ID)
        .fetch { it.toMembership() }

    fun membershipOf(userId: UUID, landlordAccountId: UUID): LandlordMembership = selectMemberships()
        .where(LANDLORD_MEMBER.USER_ID.eq(userId))
        .and(LANDLORD_MEMBER.LANDLORD_ACCOUNT_ID.eq(landlordAccountId))
        .fetchOne { it.toMembership() }
        ?: throw LandlordAccountNotFoundException()

    override fun roleOf(userId: UUID, landlordAccountId: UUID): LandlordRole =
        membershipOf(userId, landlordAccountId).role

    override fun isMember(userId: UUID, landlordAccountId: UUID): Boolean = db.fetchExists(
        LANDLORD_MEMBER,
        LANDLORD_MEMBER.USER_ID.eq(userId),
        LANDLORD_MEMBER.LANDLORD_ACCOUNT_ID.eq(landlordAccountId),
    )

    override fun nameOf(landlordAccountId: UUID): String = db.select(LANDLORD_ACCOUNT.NAME)
        .from(LANDLORD_ACCOUNT)
        .where(LANDLORD_ACCOUNT.ID.eq(landlordAccountId))
        .fetchSingle { it.value1() }

    private fun selectMemberships() = db
        .select(LANDLORD_ACCOUNT.ID, LANDLORD_ACCOUNT.NAME, LANDLORD_ACCOUNT.KIND, LANDLORD_MEMBER.ROLE)
        .from(LANDLORD_MEMBER)
        .join(LANDLORD_ACCOUNT).on(LANDLORD_ACCOUNT.ID.eq(LANDLORD_MEMBER.LANDLORD_ACCOUNT_ID))

    private fun Record.toMembership() = LandlordMembership(
        accountId = get(LANDLORD_ACCOUNT.ID)!!,
        name = get(LANDLORD_ACCOUNT.NAME)!!,
        kind = LandlordKind.valueOf(get(LANDLORD_ACCOUNT.KIND)!!),
        role = LandlordRole.valueOf(get(LANDLORD_MEMBER.ROLE)!!),
    )
}
