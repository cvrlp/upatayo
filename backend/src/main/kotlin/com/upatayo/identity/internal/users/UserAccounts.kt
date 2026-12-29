package com.upatayo.identity.internal.users

import com.upatayo.identity.CurrentUser
import com.upatayo.identity.internal.db.tables.references.USER_ACCOUNT
import org.jooq.DSLContext
import org.springframework.security.oauth2.jwt.Jwt
import org.springframework.stereotype.Service

@Service
class UserAccounts(private val db: DSLContext, private val userInfo: UserInfoClient) {

    fun resolve(token: Jwt): CurrentUser {
        val issuer = token.issuer.toString()
        val subject = checkNotNull(token.subject)
        return find(issuer, subject) ?: create(issuer, subject, email = userInfo.emailOf(token))
    }

    private fun find(issuer: String, subject: String): CurrentUser? = db.selectFrom(USER_ACCOUNT)
        .where(USER_ACCOUNT.ISSUER.eq(issuer))
        .and(USER_ACCOUNT.SUBJECT.eq(subject))
        .fetchOne { CurrentUser(id = it.id!!, email = it.email) }

    private fun create(issuer: String, subject: String, email: String): CurrentUser {
        db.insertInto(USER_ACCOUNT)
            .set(USER_ACCOUNT.ISSUER, issuer)
            .set(USER_ACCOUNT.SUBJECT, subject)
            .set(USER_ACCOUNT.EMAIL, email)
            .onConflictDoNothing()
            .execute()

        return checkNotNull(find(issuer, subject))
    }
}
