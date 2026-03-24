package edu.uconn.trafficcollector.sensing

import android.location.Location
import android.os.Build
import edu.uconn.trafficcollector.BuildConfig
import edu.uconn.trafficcollector.data.SampleEntity
import edu.uconn.trafficcollector.model.LocationQuality
import edu.uconn.trafficcollector.model.SignalSnapshot
import java.time.Instant

class SampleAssembler {
    fun buildSample(
        sessionId: String,
        note: String?,
        location: Location?,
        signal: SignalSnapshot,
    ): SampleEntity {
        val timestamp = Instant.now().toString()
        val quality = determineLocationQuality(location?.accuracy)
        return SampleEntity(
            sessionId = sessionId,
            sampleTimeUtc = timestamp,
            latitude = location?.latitude,
            longitude = location?.longitude,
            horizontalAccuracyM = location?.accuracy,
            speedMps = location?.takeIf { it.hasSpeed() }?.speed,
            headingDeg = location?.takeIf { it.hasBearing() }?.bearing,
            networkGeneration = signal.networkGeneration,
            radioTechnologyRaw = signal.radioTechnologyRaw,
            signalDbm = signal.signalDbm,
            signalAsu = signal.signalAsu,
            signalLevel0To4 = signal.signalLevel0To4,
            rssi = signal.rssi,
            rsrp = signal.rsrp,
            rsrq = signal.rsrq,
            sinr = signal.sinr,
            timingAdvance = signal.timingAdvance,
            pci = signal.pci,
            arfcn = signal.arfcn,
            nrMode = signal.nrMode,
            isNrSecondaryPresent = signal.isNrSecondaryPresent,
            carrierName = signal.carrierName,
            isRoaming = signal.isRoaming,
            deviceModel = Build.MODEL.orEmpty(),
            osVersion = Build.VERSION.RELEASE.orEmpty(),
            appVersion = BuildConfig.VERSION_NAME,
            notes = note,
            locationQuality = quality,
        )
    }

    companion object {
        const val LOW_ACCURACY_THRESHOLD_METERS = 30f

        fun determineLocationQuality(horizontalAccuracyM: Float?): LocationQuality =
            when {
                horizontalAccuracyM == null -> LocationQuality.MISSING
                horizontalAccuracyM > LOW_ACCURACY_THRESHOLD_METERS -> LocationQuality.LOW_ACCURACY
                else -> LocationQuality.GOOD
            }
    }
}
