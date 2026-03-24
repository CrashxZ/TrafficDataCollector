package edu.uconn.trafficcollector.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import edu.uconn.trafficcollector.R
import edu.uconn.trafficcollector.di.ServiceLocator
import edu.uconn.trafficcollector.sensing.LocationClient
import edu.uconn.trafficcollector.sensing.TelephonySnapshotReader
import edu.uconn.trafficcollector.model.NetworkGeneration
import edu.uconn.trafficcollector.model.SignalSnapshot
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class CollectionService : Service() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private lateinit var locationClient: LocationClient
    private lateinit var telephonyReader: TelephonySnapshotReader
    private var sessionId: String? = null
    private var note: String? = null
    private var sampleIntervalSeconds: Int = 3
    private var collectionJob: Job? = null

    override fun onCreate() {
        super.onCreate()
        locationClient = LocationClient(this)
        telephonyReader = TelephonySnapshotReader(this)
        createNotificationChannel()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_START -> startCollection(
                sessionId = intent.getStringExtra(EXTRA_SESSION_ID).orEmpty(),
                note = intent.getStringExtra(EXTRA_NOTE),
                sampleIntervalSeconds = intent.getIntExtra(EXTRA_INTERVAL_SECONDS, 3),
            )
            ACTION_STOP -> stopCollection()
        }
        return START_STICKY
    }

    private fun startCollection(sessionId: String, note: String?, sampleIntervalSeconds: Int) {
        if (sessionId.isBlank()) return
        this.sessionId = sessionId
        this.note = note
        this.sampleIntervalSeconds = sampleIntervalSeconds
        ServiceLocator.scheduler.reset()
        startForeground(NOTIFICATION_ID, buildNotification("Collecting every ${sampleIntervalSeconds}s"))
        collectionJob?.cancel()
        collectionJob = scope.launch {
            while (isActive) {
                runCatching { sampleOnce() }
                delay(sampleIntervalSeconds * 1_000L)
            }
        }
    }

    private suspend fun sampleOnce() {
        val activeSessionId = sessionId ?: return
        val location = runCatching { locationClient.getCurrentLocation() }.getOrNull()
        val signal = runCatching { telephonyReader.read() }
            .getOrElse { SignalSnapshot(networkGeneration = NetworkGeneration.UNKNOWN) }
        val sample = ServiceLocator.sampleAssembler.buildSample(
            sessionId = activeSessionId,
            note = note,
            location = location,
            signal = signal,
        )
        if (ServiceLocator.scheduler.shouldAccept(sample.sampleTimeUtc)) {
            ServiceLocator.repository.insertSample(sample)
        }
    }

    private fun stopCollection() {
        collectionJob?.cancel()
        sessionId?.let {
            scope.launch {
                ServiceLocator.repository.endSession(it)
            }
        }
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun buildNotification(content: String): Notification =
        NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_name)
            .setContentTitle("UConn Traffic Collector")
            .setContentText(content)
            .setOngoing(true)
            .build()

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                "Collection",
                NotificationManager.IMPORTANCE_LOW,
            )
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
        }
    }

    companion object {
        const val ACTION_START = "edu.uconn.trafficcollector.START"
        const val ACTION_STOP = "edu.uconn.trafficcollector.STOP"
        const val EXTRA_SESSION_ID = "session_id"
        const val EXTRA_NOTE = "note"
        const val EXTRA_INTERVAL_SECONDS = "interval_seconds"
        private const val CHANNEL_ID = "collector"
        private const val NOTIFICATION_ID = 1001
    }
}
