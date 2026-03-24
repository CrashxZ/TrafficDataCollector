package edu.uconn.trafficcollector.model

data class SessionSummary(
    val sessionId: String,
    val routeLabel: String?,
    val note: String?,
    val startedAtUtc: String,
    val endedAtUtc: String?,
    val sampleCount: Int,
    val durationSeconds: Long,
    val averageSignalDbm: Double?,
    val minSignalDbm: Int?,
    val maxSignalDbm: Int?,
    val generationShares: Map<NetworkGeneration, Double>,
)
