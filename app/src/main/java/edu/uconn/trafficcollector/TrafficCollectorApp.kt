package edu.uconn.trafficcollector

import android.app.Application
import edu.uconn.trafficcollector.di.ServiceLocator

class TrafficCollectorApp : Application() {
    override fun onCreate() {
        super.onCreate()
        ServiceLocator.init(this)
    }
}
