package edu.uconn.trafficcollector.model

data class SignalSnapshot(
    val networkGeneration: NetworkGeneration = NetworkGeneration.UNKNOWN,
    val radioTechnologyRaw: String? = null,
    val signalDbm: Int? = null,
    val signalAsu: Int? = null,
    val signalLevel0To4: Int? = null,
    val carrierName: String? = null,
    val isRoaming: Boolean? = null,
)
