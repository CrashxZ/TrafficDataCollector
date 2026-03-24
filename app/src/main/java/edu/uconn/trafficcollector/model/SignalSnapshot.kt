package edu.uconn.trafficcollector.model

data class SignalSnapshot(
    val networkGeneration: NetworkGeneration = NetworkGeneration.UNKNOWN,
    val radioTechnologyRaw: String? = null,
    val signalDbm: Int? = null,
    val signalAsu: Int? = null,
    val signalLevel0To4: Int? = null,
    val rssi: Float? = null,
    val rsrp: Float? = null,
    val rsrq: Float? = null,
    val sinr: Float? = null,
    val timingAdvance: Int? = null,
    val pci: Int? = null,
    val arfcn: Int? = null,
    val nrMode: String? = null,
    val isNrSecondaryPresent: Boolean? = null,
    val carrierName: String? = null,
    val isRoaming: Boolean? = null,
)
