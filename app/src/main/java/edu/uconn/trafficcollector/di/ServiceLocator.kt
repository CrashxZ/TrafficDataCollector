package edu.uconn.trafficcollector.di

import android.content.Context
import edu.uconn.trafficcollector.data.AppDatabase
import edu.uconn.trafficcollector.data.SessionRepository
import edu.uconn.trafficcollector.export.ExportManager
import edu.uconn.trafficcollector.sensing.SampleAssembler
import edu.uconn.trafficcollector.sensing.SampleScheduler

object ServiceLocator {
    private lateinit var appContext: Context
    private lateinit var database: AppDatabase

    fun init(context: Context) {
        appContext = context.applicationContext
        database = AppDatabase.get(appContext)
    }

    val repository: SessionRepository by lazy {
        SessionRepository(
            sessionDao = database.sessionDao(),
            sampleDao = database.sampleDao(),
        )
    }

    val exportManager: ExportManager by lazy {
        ExportManager(appContext, repository)
    }

    val sampleAssembler: SampleAssembler by lazy {
        SampleAssembler()
    }

    val scheduler: SampleScheduler by lazy {
        SampleScheduler()
    }
}
