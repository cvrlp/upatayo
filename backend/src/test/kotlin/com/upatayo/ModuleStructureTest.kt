package com.upatayo

import org.junit.jupiter.api.Test
import org.springframework.modulith.core.ApplicationModules

class ModuleStructureTest {

    @Test
    fun `modules respect their boundaries`() {
        ApplicationModules.of(UpatayoApplication::class.java).verify()
    }
}
