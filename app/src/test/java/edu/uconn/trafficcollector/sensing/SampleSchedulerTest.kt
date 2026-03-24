package edu.uconn.trafficcollector.sensing

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SampleSchedulerTest {
    @Test
    fun rejectsDuplicateTimestamp() {
        val scheduler = SampleScheduler()

        assertTrue(scheduler.shouldAccept("2026-03-12T14:00:00Z"))
        assertFalse(scheduler.shouldAccept("2026-03-12T14:00:00Z"))
        assertTrue(scheduler.shouldAccept("2026-03-12T14:00:01Z"))
    }
}
