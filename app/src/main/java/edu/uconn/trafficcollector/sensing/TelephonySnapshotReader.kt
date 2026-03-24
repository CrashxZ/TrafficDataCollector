package edu.uconn.trafficcollector.sensing

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.telephony.CellInfo
import android.telephony.CellInfoCdma
import android.telephony.CellInfoGsm
import android.telephony.CellInfoLte
import android.telephony.CellInfoNr
import android.telephony.CellInfoTdscdma
import android.telephony.CellInfoWcdma
import android.telephony.TelephonyManager
import androidx.core.content.ContextCompat
import edu.uconn.trafficcollector.model.NetworkGeneration
import edu.uconn.trafficcollector.model.SignalSnapshot

class TelephonySnapshotReader(
    private val context: Context,
) {
    private val telephonyManager: TelephonyManager? =
        context.getSystemService(TelephonyManager::class.java)

    fun read(): SignalSnapshot {
        val manager = telephonyManager ?: return SignalSnapshot(networkGeneration = NetworkGeneration.NONE)
        val carrierName = manager.networkOperatorName?.takeIf { it.isNotBlank() }
        val roaming = runCatching { manager.isNetworkRoaming }.getOrNull()
        if (!hasLocationPermission()) {
            return SignalSnapshot(
                networkGeneration = NetworkGeneration.UNKNOWN,
                carrierName = carrierName,
                isRoaming = roaming,
            )
        }

        val cells = runCatching { manager.allCellInfo.orEmpty() }.getOrNull().orEmpty()
        val nrCell = cells.filterIsInstance<CellInfoNr>().firstOrNull(CellInfo::isRegistered)
            ?: cells.filterIsInstance<CellInfoNr>().firstOrNull()
        if (nrCell != null) {
            return nrCell.toSignalSnapshot(
                carrierName = carrierName,
                roaming = roaming,
                radioTechnologyRaw = if (nrCell.isRegistered) "NR" else "NR_NSA",
            )
        }
        val registered = cells.firstOrNull(CellInfo::isRegistered) ?: cells.firstOrNull()
        return registered?.toSignalSnapshot(carrierName, roaming)
            ?: SignalSnapshot(
                networkGeneration = when (manager.dataNetworkType) {
                    TelephonyManager.NETWORK_TYPE_LTE -> NetworkGeneration.LTE
                    TelephonyManager.NETWORK_TYPE_NR -> NetworkGeneration.NR
                    TelephonyManager.NETWORK_TYPE_UMTS,
                    TelephonyManager.NETWORK_TYPE_HSPA,
                    TelephonyManager.NETWORK_TYPE_HSPAP,
                    TelephonyManager.NETWORK_TYPE_HSDPA,
                    TelephonyManager.NETWORK_TYPE_HSUPA,
                    TelephonyManager.NETWORK_TYPE_TD_SCDMA,
                    -> NetworkGeneration.WCDMA
                    TelephonyManager.NETWORK_TYPE_GPRS,
                    TelephonyManager.NETWORK_TYPE_EDGE,
                    -> NetworkGeneration.GSM
                    TelephonyManager.NETWORK_TYPE_CDMA,
                    TelephonyManager.NETWORK_TYPE_1xRTT,
                    TelephonyManager.NETWORK_TYPE_EVDO_0,
                    TelephonyManager.NETWORK_TYPE_EVDO_A,
                    TelephonyManager.NETWORK_TYPE_EVDO_B,
                    -> NetworkGeneration.CDMA
                    TelephonyManager.NETWORK_TYPE_UNKNOWN -> NetworkGeneration.NONE
                    else -> NetworkGeneration.UNKNOWN
                },
                radioTechnologyRaw = networkTypeName(manager.dataNetworkType),
                carrierName = carrierName,
                isRoaming = roaming,
            )
    }

    private fun CellInfo.toSignalSnapshot(
        carrierName: String?,
        roaming: Boolean?,
        radioTechnologyRaw: String? = null,
    ): SignalSnapshot =
        when (this) {
            is CellInfoNr -> SignalSnapshot(
                networkGeneration = NetworkGeneration.NR,
                radioTechnologyRaw = radioTechnologyRaw ?: "NR",
                signalDbm = cellSignalStrength.dbm,
                signalAsu = cellSignalStrength.asuLevel,
                signalLevel0To4 = cellSignalStrength.level,
                carrierName = carrierName,
                isRoaming = roaming,
            )
            is CellInfoLte -> SignalSnapshot(
                networkGeneration = NetworkGeneration.LTE,
                radioTechnologyRaw = "LTE",
                signalDbm = cellSignalStrength.dbm,
                signalAsu = cellSignalStrength.asuLevel,
                signalLevel0To4 = cellSignalStrength.level,
                carrierName = carrierName,
                isRoaming = roaming,
            )
            is CellInfoWcdma -> SignalSnapshot(
                networkGeneration = NetworkGeneration.WCDMA,
                radioTechnologyRaw = "WCDMA",
                signalDbm = cellSignalStrength.dbm,
                signalAsu = cellSignalStrength.asuLevel,
                signalLevel0To4 = cellSignalStrength.level,
                carrierName = carrierName,
                isRoaming = roaming,
            )
            is CellInfoTdscdma -> SignalSnapshot(
                networkGeneration = NetworkGeneration.WCDMA,
                radioTechnologyRaw = "TD_SCDMA",
                signalDbm = cellSignalStrength.dbm,
                signalAsu = cellSignalStrength.asuLevel,
                signalLevel0To4 = cellSignalStrength.level,
                carrierName = carrierName,
                isRoaming = roaming,
            )
            is CellInfoGsm -> SignalSnapshot(
                networkGeneration = NetworkGeneration.GSM,
                radioTechnologyRaw = "GSM",
                signalDbm = cellSignalStrength.dbm,
                signalAsu = cellSignalStrength.asuLevel,
                signalLevel0To4 = cellSignalStrength.level,
                carrierName = carrierName,
                isRoaming = roaming,
            )
            is CellInfoCdma -> SignalSnapshot(
                networkGeneration = NetworkGeneration.CDMA,
                radioTechnologyRaw = "CDMA",
                signalDbm = cellSignalStrength.dbm,
                signalAsu = cellSignalStrength.asuLevel,
                signalLevel0To4 = cellSignalStrength.level,
                carrierName = carrierName,
                isRoaming = roaming,
            )
            else -> SignalSnapshot(
                networkGeneration = NetworkGeneration.UNKNOWN,
                radioTechnologyRaw = this.javaClass.simpleName,
                carrierName = carrierName,
                isRoaming = roaming,
            )
        }

    private fun hasLocationPermission(): Boolean =
        ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED

    private fun networkTypeName(networkType: Int): String =
        when (networkType) {
            TelephonyManager.NETWORK_TYPE_NR -> "NR"
            TelephonyManager.NETWORK_TYPE_LTE -> "LTE"
            TelephonyManager.NETWORK_TYPE_UMTS -> "UMTS"
            TelephonyManager.NETWORK_TYPE_HSPA -> "HSPA"
            TelephonyManager.NETWORK_TYPE_HSPAP -> "HSPAP"
            TelephonyManager.NETWORK_TYPE_HSDPA -> "HSDPA"
            TelephonyManager.NETWORK_TYPE_HSUPA -> "HSUPA"
            TelephonyManager.NETWORK_TYPE_TD_SCDMA -> "TD_SCDMA"
            TelephonyManager.NETWORK_TYPE_GPRS -> "GPRS"
            TelephonyManager.NETWORK_TYPE_EDGE -> "EDGE"
            TelephonyManager.NETWORK_TYPE_GSM -> "GSM"
            TelephonyManager.NETWORK_TYPE_CDMA -> "CDMA"
            TelephonyManager.NETWORK_TYPE_1xRTT -> "1xRTT"
            TelephonyManager.NETWORK_TYPE_EVDO_0 -> "EVDO_0"
            TelephonyManager.NETWORK_TYPE_EVDO_A -> "EVDO_A"
            TelephonyManager.NETWORK_TYPE_EVDO_B -> "EVDO_B"
            TelephonyManager.NETWORK_TYPE_UNKNOWN -> "UNKNOWN"
            else -> "TYPE_$networkType"
        }

    companion object {
        fun requiresPhoneStatePermission(): Boolean = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
    }
}
