package edu.uconn.trafficcollector.sensing

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import com.google.android.gms.location.CurrentLocationRequest
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationServices
import com.google.android.gms.tasks.CancellationTokenSource
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withTimeoutOrNull

class LocationClient(context: Context) {
    private val fusedClient: FusedLocationProviderClient =
        LocationServices.getFusedLocationProviderClient(context)

    @SuppressLint("MissingPermission")
    suspend fun getCurrentLocation(): Location? {
        val cancellation = CancellationTokenSource()
        val request = CurrentLocationRequest.Builder()
            .setMaxUpdateAgeMillis(5_000)
            .build()
        val current = withTimeoutOrNull(8_000) {
            runCatching { fusedClient.getCurrentLocation(request, cancellation.token).await() }.getOrNull()
        }
        if (current != null) return current
        cancellation.cancel()
        return withTimeoutOrNull(2_000) {
            runCatching { fusedClient.lastLocation.await() }.getOrNull()
        }
    }
}
