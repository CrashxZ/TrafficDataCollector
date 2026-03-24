package edu.uconn.trafficcollector.model

data class CollectionState(
    val isCollecting: Boolean = false,
    val activeSessionId: String? = null,
    val activeSampleCount: Int = 0,
    val routeLabel: String = "",
    val note: String = "",
    val sampleIntervalSeconds: Int = 3,
)
