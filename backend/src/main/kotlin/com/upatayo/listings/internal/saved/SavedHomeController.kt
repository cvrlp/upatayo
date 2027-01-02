package com.upatayo.listings.internal.saved

import com.upatayo.identity.CurrentUser
import com.upatayo.listings.internal.search.HomeCard
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.util.UUID

data class SavedHome(val id: UUID, val home: HomeCard?)

@RestController
class SavedHomeController(private val savedHomes: SavedHomes) {

    @GetMapping("/api/v1/me/saved-homes")
    fun getSavedHomes(user: CurrentUser): List<SavedHome> = savedHomes.of(user.id)

    @GetMapping("/api/v1/me/saved-homes/ids")
    fun getSavedHomeIds(user: CurrentUser): List<UUID> = savedHomes.idsOf(user.id)

    @PutMapping("/api/v1/me/saved-homes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun saveHome(user: CurrentUser, @PathVariable id: UUID) = savedHomes.save(user.id, id)

    @DeleteMapping("/api/v1/me/saved-homes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun removeSavedHome(user: CurrentUser, @PathVariable id: UUID) = savedHomes.remove(user.id, id)
}
