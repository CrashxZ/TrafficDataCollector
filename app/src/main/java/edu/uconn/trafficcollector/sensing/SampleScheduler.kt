package edu.uconn.trafficcollector.sensing

class SampleScheduler {
    private var lastTimestamp: String? = null

    fun shouldAccept(timestampUtc: String): Boolean {
        if (timestampUtc == lastTimestamp) return false
        lastTimestamp = timestampUtc
        return true
    }

    fun reset() {
        lastTimestamp = null
    }
}
