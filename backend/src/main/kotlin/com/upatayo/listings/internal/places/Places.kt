package com.upatayo.listings.internal.places

import com.upatayo.listings.internal.db.routines.references.searchText
import com.upatayo.listings.internal.db.tables.records.PlaceRecord
import com.upatayo.listings.internal.db.tables.references.PLACE
import org.jooq.DSLContext
import org.jooq.impl.DSL.coalesce
import org.jooq.impl.DSL.collation
import org.jooq.impl.DSL.name
import org.springframework.http.HttpStatus
import org.springframework.stereotype.Service
import org.springframework.web.ErrorResponseException

enum class PlaceLevel { REGION, PROVINCE, CITY, DISTRICT, BARANGAY }

data class Place(
    val code: String,
    val level: PlaceLevel,
    val name: String,
    val label: String,
    val latitude: Double,
    val longitude: Double,
)

class CityNotFoundException : ErrorResponseException(HttpStatus.NOT_FOUND) {

    init {
        setTitle("City not found")
        setDetail("Choose a city, a town or a district of Manila.")
    }
}

class PlaceNotFoundException : ErrorResponseException(HttpStatus.NOT_FOUND) {

    init {
        setTitle("Place not found")
        setDetail("Search for the place by its name.")
    }
}

@Service
class Places(private val db: DSLContext) {

    fun search(query: String): List<Place> {
        val text = searchText(db.configuration(), query.replace(EMPTY_CHARACTER, "")).orEmpty()
        if (text.length < SHORTEST_SEARCH) return emptyList()

        val hasEveryWord = text.split(" ").map { word ->
            PLACE.SEARCH_TEXT.startsWith(word).or(PLACE.SEARCH_TEXT.contains(" $word"))
        }
        return db.selectFrom(PLACE)
            .where(hasEveryWord)
            .and(PLACE.LEVEL.ne(PlaceLevel.BARANGAY.name))
            .orderBy(PLACE.SEARCH_TEXT.startsWith(text).desc(), PLACE.POPULATION.desc(), PLACE.CODE)
            .limit(MOST_RESULTS)
            .fetch { it.toPlace() }
    }

    fun withCode(code: String): Place = db.selectFrom(PLACE)
        .where(PLACE.CODE.eq(code))
        .fetchOne { it.toPlace() }
        ?: throw PlaceNotFoundException()

    fun isBarangay(code: String): Boolean =
        db.fetchExists(PLACE, PLACE.CODE.eq(code), PLACE.LEVEL.eq(PlaceLevel.BARANGAY.name))

    fun cityOf(barangayCode: String): Place {
        val barangay = PLACE.`as`("barangay")
        return db.select(PLACE)
            .from(barangay)
            .join(PLACE).on(PLACE.CODE.eq(coalesce(barangay.DISTRICT_CODE, barangay.CITY_CODE)))
            .where(barangay.CODE.eq(barangayCode))
            .fetchOne { (city) -> city.toPlace() }
            ?: throw PlaceNotFoundException()
    }

    fun barangaysOf(cityCode: String): List<Place> = db.selectFrom(PLACE)
        .where(PLACE.LEVEL.eq(PlaceLevel.BARANGAY.name))
        .and(PLACE.CITY_CODE.eq(cityCode).or(PLACE.DISTRICT_CODE.eq(cityCode)))
        .orderBy(PLACE.LABEL.collate(collation(name("listings", "counting_order"))))
        .fetch { it.toPlace() }
        .ifEmpty { throw CityNotFoundException() }

    private fun PlaceRecord.toPlace() = Place(
        code = code,
        level = PlaceLevel.valueOf(level),
        name = name,
        label = label,
        latitude = latitude,
        longitude = longitude,
    )

    private companion object {
        const val SHORTEST_SEARCH = 2
        const val MOST_RESULTS = 10
        const val EMPTY_CHARACTER = "\u0000"
    }
}
