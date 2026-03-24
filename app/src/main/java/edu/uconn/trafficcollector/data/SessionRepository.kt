package edu.uconn.trafficcollector.data

import android.os.Build
import edu.uconn.trafficcollector.BuildConfig
import edu.uconn.trafficcollector.model.NetworkGeneration
import edu.uconn.trafficcollector.model.SessionSummary
import kotlinx.coroutines.flow.Flow
import java.time.Duration
import java.time.Instant
import java.util.UUID

class SessionRepository(
    private val sessionDao: SessionDao,
    private val sampleDao: SampleDao,
) {
    fun observeSessions(): Flow<List<SessionEntity>> = sessionDao.observeSessions()

    fun observeSamples(sessionId: String): Flow<List<SampleEntity>> = sampleDao.observeSamplesForSession(sessionId)

    suspend fun createSession(
        routeLabel: String?,
        note: String?,
        sampleIntervalSeconds: Int,
    ): SessionEntity {
        val session = SessionEntity(
            sessionId = UUID.randomUUID().toString(),
            startedAtUtc = Instant.now().toString(),
            routeLabel = routeLabel?.takeIf { it.isNotBlank() },
            note = note?.takeIf { it.isNotBlank() },
            sampleIntervalSeconds = sampleIntervalSeconds,
            deviceModel = Build.MODEL.orEmpty(),
            osVersion = Build.VERSION.RELEASE.orEmpty(),
            appVersion = BuildConfig.VERSION_NAME,
        )
        sessionDao.upsert(session)
        return session
    }

    suspend fun endSession(sessionId: String) {
        val session = sessionDao.getSession(sessionId) ?: return
        sessionDao.upsert(session.copy(endedAtUtc = Instant.now().toString()))
    }

    suspend fun insertSample(sample: SampleEntity): Boolean = sampleDao.insert(sample) > 0L

    suspend fun getSession(sessionId: String): SessionEntity? = sessionDao.getSession(sessionId)

    suspend fun getSamples(sessionId: String): List<SampleEntity> = sampleDao.getSamplesForSession(sessionId)

    suspend fun buildSummary(sessionId: String): SessionSummary? {
        val session = getSession(sessionId) ?: return null
        val samples = getSamples(sessionId)
        val signalValues = samples.mapNotNull { it.signalDbm }
        val endInstant = session.endedAtUtc?.let(Instant::parse) ?: Instant.now()
        val durationSeconds = Duration.between(Instant.parse(session.startedAtUtc), endInstant).seconds
        val generationShares = NetworkGeneration.entries.associateWith { generation ->
            if (samples.isEmpty()) {
                0.0
            } else {
                samples.count { it.networkGeneration == generation }.toDouble() / samples.size
            }
        }.filterValues { it > 0.0 }
        return SessionSummary(
            sessionId = session.sessionId,
            routeLabel = session.routeLabel,
            note = session.note,
            startedAtUtc = session.startedAtUtc,
            endedAtUtc = session.endedAtUtc,
            sampleCount = samples.size,
            durationSeconds = durationSeconds,
            averageSignalDbm = signalValues.takeIf { it.isNotEmpty() }?.average(),
            minSignalDbm = signalValues.minOrNull(),
            maxSignalDbm = signalValues.maxOrNull(),
            generationShares = generationShares,
        )
    }

    fun exportBaseDirectoryName(): String = "uconn_traffic_collector"
}
