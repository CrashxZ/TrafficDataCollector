package edu.uconn.trafficcollector.data

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "sessions")
data class SessionEntity(
    @PrimaryKey @ColumnInfo(name = "session_id") val sessionId: String,
    @ColumnInfo(name = "started_at_utc") val startedAtUtc: String,
    @ColumnInfo(name = "ended_at_utc") val endedAtUtc: String? = null,
    @ColumnInfo(name = "route_label") val routeLabel: String? = null,
    @ColumnInfo(name = "note") val note: String? = null,
    @ColumnInfo(name = "sample_interval_seconds") val sampleIntervalSeconds: Int,
    @ColumnInfo(name = "device_model") val deviceModel: String,
    @ColumnInfo(name = "os_version") val osVersion: String,
    @ColumnInfo(name = "app_version") val appVersion: String,
)
