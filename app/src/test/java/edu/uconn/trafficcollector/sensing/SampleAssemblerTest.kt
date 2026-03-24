package edu.uconn.trafficcollector.sensing

import edu.uconn.trafficcollector.model.LocationQuality
import org.junit.Assert.assertEquals
import org.junit.Test

class SampleAssemblerTest {
    @Test
    fun flagsLowAccuracyLocation() {
        assertEquals(
            LocationQuality.LOW_ACCURACY,
            SampleAssembler.determineLocationQuality(42f),
        )
    }
}
