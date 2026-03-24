package edu.uconn.trafficcollector.export

import android.content.Context
import android.content.ContentValues
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import androidx.core.content.FileProvider
import edu.uconn.trafficcollector.data.SampleEntity
import edu.uconn.trafficcollector.data.SessionEntity
import edu.uconn.trafficcollector.data.SessionRepository
import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import java.io.File
import java.io.IOException

@OptIn(ExperimentalSerializationApi::class)
class ExportManager(
    private val context: Context,
    private val repository: SessionRepository,
) {
    private val json = Json { prettyPrint = true; explicitNulls = true }

    suspend fun exportSession(sessionId: String): List<ExportArtifact> {
        val session = repository.getSession(sessionId) ?: return emptyList()
        val samples = repository.getSamples(sessionId)
        val outputs = mutableListOf<ExportArtifact>()

        ExportFormat.entries.forEach { format ->
            val displayName = "$sessionId.${format.extension}"
            val content = render(format, session, samples)
            outputs += if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                exportToMediaStore(
                    sessionId = sessionId,
                    displayName = displayName,
                    format = format,
                    content = content,
                )
            } else {
                exportToPublicDownloadsLegacy(
                    sessionId = sessionId,
                    displayName = displayName,
                    format = format,
                    content = content,
                )
            }
        }
        return outputs
    }

    private fun render(format: ExportFormat, session: SessionEntity, samples: List<SampleEntity>): String =
        when (format) {
            ExportFormat.CSV -> renderCsv(samples)
            ExportFormat.GEOJSON -> renderGeoJson(session, samples)
            ExportFormat.JSON -> renderJson(session, samples)
        }

    private fun renderCsv(samples: List<SampleEntity>): String {
        val header = listOf(
            "session_id",
            "sample_time_utc",
            "latitude",
            "longitude",
            "horizontal_accuracy_m",
            "speed_mps",
            "heading_deg",
            "network_generation",
            "radio_technology_raw",
            "signal_dbm",
            "signal_asu",
            "signal_level_0_to_4",
            "rssi",
            "rsrp",
            "rsrq",
            "sinr",
            "timing_advance",
            "pci",
            "arfcn",
            "nr_mode",
            "is_nr_secondary_present",
            "carrier_name",
            "is_roaming",
            "device_model",
            "os_version",
            "app_version",
            "notes",
            "location_quality",
        ).joinToString(",")

        val rows = samples.map { sample ->
            listOf(
                sample.sessionId,
                sample.sampleTimeUtc,
                sample.latitude,
                sample.longitude,
                sample.horizontalAccuracyM,
                sample.speedMps,
                sample.headingDeg,
                sample.networkGeneration.name,
                sample.radioTechnologyRaw,
                sample.signalDbm,
                sample.signalAsu,
                sample.signalLevel0To4,
                sample.rssi,
                sample.rsrp,
                sample.rsrq,
                sample.sinr,
                sample.timingAdvance,
                sample.pci,
                sample.arfcn,
                sample.nrMode,
                sample.isNrSecondaryPresent,
                sample.carrierName,
                sample.isRoaming,
                sample.deviceModel,
                sample.osVersion,
                sample.appVersion,
                sample.notes,
                sample.locationQuality.name,
            ).joinToString(",") { value -> escapeCsv(value) }
        }
        return buildString {
            appendLine(header)
            rows.forEach(::appendLine)
        }
    }

    private fun renderGeoJson(session: SessionEntity, samples: List<SampleEntity>): String {
        val features = buildJsonArray {
            samples.forEach { sample ->
                val geometry = if (sample.latitude != null && sample.longitude != null) {
                    buildJsonObject {
                        put("type", "Point")
                        put(
                            "coordinates",
                            buildJsonArray {
                                add(JsonPrimitive(sample.longitude))
                                add(JsonPrimitive(sample.latitude))
                            },
                        )
                    }
                } else {
                    JsonNull
                }
                add(
                    buildJsonObject {
                        put("type", "Feature")
                        put("geometry", geometry)
                        put(
                            "properties",
                            buildJsonObject {
                                put("session_id", sample.sessionId)
                                put("sample_time_utc", sample.sampleTimeUtc)
                                putNullable("horizontal_accuracy_m", sample.horizontalAccuracyM)
                                putNullable("speed_mps", sample.speedMps)
                                putNullable("heading_deg", sample.headingDeg)
                                put("network_generation", sample.networkGeneration.name)
                                putNullable("radio_technology_raw", sample.radioTechnologyRaw)
                                putNullable("signal_dbm", sample.signalDbm)
                                putNullable("signal_asu", sample.signalAsu)
                                putNullable("signal_level_0_to_4", sample.signalLevel0To4)
                                putNullable("rssi", sample.rssi)
                                putNullable("rsrp", sample.rsrp)
                                putNullable("rsrq", sample.rsrq)
                                putNullable("sinr", sample.sinr)
                                putNullable("timing_advance", sample.timingAdvance)
                                putNullable("pci", sample.pci)
                                putNullable("arfcn", sample.arfcn)
                                putNullable("nr_mode", sample.nrMode)
                                putNullable("is_nr_secondary_present", sample.isNrSecondaryPresent)
                                putNullable("carrier_name", sample.carrierName)
                                putNullable("is_roaming", sample.isRoaming)
                                put("device_model", sample.deviceModel)
                                put("os_version", sample.osVersion)
                                put("app_version", sample.appVersion)
                                putNullable("notes", sample.notes ?: session.note)
                                put("location_quality", sample.locationQuality.name)
                            },
                        )
                    },
                )
            }
        }
        return json.encodeToString(
            buildJsonObject {
                put("type", "FeatureCollection")
                put("session_id", session.sessionId)
                putNullable("route_label", session.routeLabel)
                put("started_at_utc", session.startedAtUtc)
                putNullable("ended_at_utc", session.endedAtUtc)
                put("features", features)
            },
        )
    }

    private fun renderJson(session: SessionEntity, samples: List<SampleEntity>): String =
        json.encodeToString(
            buildJsonObject {
                put("session_id", session.sessionId)
                putNullable("route_label", session.routeLabel)
                putNullable("note", session.note)
                put("started_at_utc", session.startedAtUtc)
                putNullable("ended_at_utc", session.endedAtUtc)
                put(
                    "samples",
                    buildJsonArray {
                        samples.forEach { sample ->
                                add(
                                    buildJsonObject {
                                        put("session_id", sample.sessionId)
                                        put("sample_time_utc", sample.sampleTimeUtc)
                                        putNullable("latitude", sample.latitude)
                                        putNullable("longitude", sample.longitude)
                                        putNullable("horizontal_accuracy_m", sample.horizontalAccuracyM)
                                        putNullable("speed_mps", sample.speedMps)
                                        putNullable("heading_deg", sample.headingDeg)
                                        put("network_generation", sample.networkGeneration.name)
                                        putNullable("radio_technology_raw", sample.radioTechnologyRaw)
                                        putNullable("signal_dbm", sample.signalDbm)
                                        putNullable("signal_asu", sample.signalAsu)
                                        putNullable("signal_level_0_to_4", sample.signalLevel0To4)
                                        putNullable("rssi", sample.rssi)
                                        putNullable("rsrp", sample.rsrp)
                                        putNullable("rsrq", sample.rsrq)
                                        putNullable("sinr", sample.sinr)
                                        putNullable("timing_advance", sample.timingAdvance)
                                        putNullable("pci", sample.pci)
                                        putNullable("arfcn", sample.arfcn)
                                        putNullable("nr_mode", sample.nrMode)
                                        putNullable("is_nr_secondary_present", sample.isNrSecondaryPresent)
                                        putNullable("carrier_name", sample.carrierName)
                                        putNullable("is_roaming", sample.isRoaming)
                                        put("device_model", sample.deviceModel)
                                        put("os_version", sample.osVersion)
                                        put("app_version", sample.appVersion)
                                        putNullable("notes", sample.notes)
                                        put("location_quality", sample.locationQuality.name)
                                    },
                                )
                        }
                    },
                )
            },
        )

    private fun escapeCsv(value: Any?): String {
        val raw = value?.toString().orEmpty()
        return "\"${raw.replace("\"", "\"\"")}\""
    }

    private fun exportToMediaStore(
        sessionId: String,
        displayName: String,
        format: ExportFormat,
        content: String,
    ): ExportArtifact {
        val relativePath = "${Environment.DIRECTORY_DOWNLOADS}/${repository.exportBaseDirectoryName()}/$sessionId"
        val values = ContentValues().apply {
            put(MediaStore.MediaColumns.DISPLAY_NAME, displayName)
            put(MediaStore.MediaColumns.MIME_TYPE, format.mimeType)
            put(MediaStore.MediaColumns.RELATIVE_PATH, relativePath)
            put(MediaStore.MediaColumns.IS_PENDING, 1)
        }
        val resolver = context.contentResolver
        val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
            ?: throw IOException("Unable to create export for $displayName")

        resolver.openOutputStream(uri)?.bufferedWriter()?.use { writer ->
            writer.write(content)
        } ?: throw IOException("Unable to write export for $displayName")

        values.clear()
        values.put(MediaStore.MediaColumns.IS_PENDING, 0)
        resolver.update(uri, values, null, null)

        return ExportArtifact(
            format = format,
            displayName = displayName,
            uri = uri,
        )
    }

    private fun exportToPublicDownloadsLegacy(
        sessionId: String,
        displayName: String,
        format: ExportFormat,
        content: String,
    ): ExportArtifact {
        val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
        val sessionDir = File(downloadsDir, "${repository.exportBaseDirectoryName()}/$sessionId").apply {
            mkdirs()
        }
        val file = File(sessionDir, displayName)
        file.writeText(content)
        return ExportArtifact(
            format = format,
            displayName = displayName,
            uri = FileProvider.getUriForFile(
                context,
                "${context.packageName}.fileprovider",
                file,
            ),
        )
    }

    private fun kotlinx.serialization.json.JsonObjectBuilder.putNullable(key: String, value: Any?) {
        put(key, value.toJsonElement())
    }

    private fun Any?.toJsonElement(): JsonElement =
        when (this) {
            null -> JsonNull
            is String -> JsonPrimitive(this)
            is Number -> JsonPrimitive(this)
            is Boolean -> JsonPrimitive(this)
            else -> JsonPrimitive(toString())
        }
}

data class ExportArtifact(
    val format: ExportFormat,
    val displayName: String,
    val uri: Uri,
)
