package edu.uconn.trafficcollector.data

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey
import edu.uconn.trafficcollector.model.LocationQuality
import edu.uconn.trafficcollector.model.NetworkGeneration

@Entity(
    tableName = "samples",
    foreignKeys = [
        ForeignKey(
            entity = SessionEntity::class,
            parentColumns = ["session_id"],
            childColumns = ["session_id"],
            onDelete = ForeignKey.CASCADE,
        ),
    ],
    indices = [
        Index(value = ["session_id"]),
        Index(value = ["session_id", "sample_time_utc"], unique = true),
    ],
)
data class SampleEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    @ColumnInfo(name = "session_id") val sessionId: String,
    @ColumnInfo(name = "sample_time_utc") val sampleTimeUtc: String,
    @ColumnInfo(name = "latitude") val latitude: Double?,
    @ColumnInfo(name = "longitude") val longitude: Double?,
    @ColumnInfo(name = "horizontal_accuracy_m") val horizontalAccuracyM: Float?,
    @ColumnInfo(name = "speed_mps") val speedMps: Float?,
    @ColumnInfo(name = "heading_deg") val headingDeg: Float?,
    @ColumnInfo(name = "network_generation") val networkGeneration: NetworkGeneration,
    @ColumnInfo(name = "radio_technology_raw") val radioTechnologyRaw: String?,
    @ColumnInfo(name = "signal_dbm") val signalDbm: Int?,
    @ColumnInfo(name = "signal_asu") val signalAsu: Int?,
    @ColumnInfo(name = "signal_level_0_to_4") val signalLevel0To4: Int?,
    @ColumnInfo(name = "rssi") val rssi: Float?,
    @ColumnInfo(name = "rsrp") val rsrp: Float?,
    @ColumnInfo(name = "rsrq") val rsrq: Float?,
    @ColumnInfo(name = "sinr") val sinr: Float?,
    @ColumnInfo(name = "timing_advance") val timingAdvance: Int?,
    @ColumnInfo(name = "pci") val pci: Int?,
    @ColumnInfo(name = "arfcn") val arfcn: Int?,
    @ColumnInfo(name = "nr_mode") val nrMode: String?,
    @ColumnInfo(name = "is_nr_secondary_present") val isNrSecondaryPresent: Boolean?,
    @ColumnInfo(name = "carrier_name") val carrierName: String?,
    @ColumnInfo(name = "is_roaming") val isRoaming: Boolean?,
    @ColumnInfo(name = "device_model") val deviceModel: String,
    @ColumnInfo(name = "os_version") val osVersion: String,
    @ColumnInfo(name = "app_version") val appVersion: String,
    @ColumnInfo(name = "notes") val notes: String?,
    @ColumnInfo(name = "location_quality") val locationQuality: LocationQuality,
)
