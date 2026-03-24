package edu.uconn.trafficcollector.ui

import android.app.Application
import android.content.Intent
import androidx.core.content.ContextCompat
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import edu.uconn.trafficcollector.data.SessionEntity
import edu.uconn.trafficcollector.di.ServiceLocator
import edu.uconn.trafficcollector.export.ExportArtifact
import edu.uconn.trafficcollector.model.CollectionState
import edu.uconn.trafficcollector.model.SessionSummary
import kotlinx.coroutines.Job
import edu.uconn.trafficcollector.service.CollectionService
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class AppViewModel(application: Application) : AndroidViewModel(application) {
    val sessions = ServiceLocator.repository.observeSessions()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    private val _collectionState = MutableStateFlow(CollectionState())
    val collectionState: StateFlow<CollectionState> = _collectionState.asStateFlow()

    private val _selectedSessionSummary = MutableStateFlow<SessionSummary?>(null)
    val selectedSessionSummary: StateFlow<SessionSummary?> = _selectedSessionSummary.asStateFlow()

    private val _exportArtifacts = MutableStateFlow<List<ExportArtifact>>(emptyList())
    val exportArtifacts: StateFlow<List<ExportArtifact>> = _exportArtifacts.asStateFlow()

    private var summaryWatchJob: Job? = null

    fun updateDraft(routeLabel: String? = null, note: String? = null, intervalSeconds: Int? = null) {
        _collectionState.value = _collectionState.value.copy(
            routeLabel = routeLabel ?: _collectionState.value.routeLabel,
            note = note ?: _collectionState.value.note,
            sampleIntervalSeconds = intervalSeconds ?: _collectionState.value.sampleIntervalSeconds,
        )
    }

    fun startCollection() {
        viewModelScope.launch {
            val state = _collectionState.value
            val session = ServiceLocator.repository.createSession(
                routeLabel = state.routeLabel,
                note = state.note,
                sampleIntervalSeconds = state.sampleIntervalSeconds,
            )
            _collectionState.value = state.copy(
                isCollecting = true,
                activeSessionId = session.sessionId,
                activeSampleCount = 0,
            )
            val intent = Intent(getApplication(), CollectionService::class.java).apply {
                action = CollectionService.ACTION_START
                putExtra(CollectionService.EXTRA_SESSION_ID, session.sessionId)
                putExtra(CollectionService.EXTRA_NOTE, state.note)
                putExtra(CollectionService.EXTRA_INTERVAL_SECONDS, state.sampleIntervalSeconds)
            }
            ContextCompat.startForegroundService(getApplication(), intent)
            watchSummary(session.sessionId)
        }
    }

    fun stopCollection() {
        val activeSessionId = _collectionState.value.activeSessionId
        val intent = Intent(getApplication(), CollectionService::class.java).apply {
            action = CollectionService.ACTION_STOP
        }
        getApplication<Application>().startService(intent)
        _collectionState.value = _collectionState.value.copy(isCollecting = false)
        if (activeSessionId != null) {
            refreshSummary(activeSessionId)
        }
    }

    fun refreshSummary(session: SessionEntity) = watchSummary(session.sessionId)

    fun refreshSummary(sessionId: String) {
        viewModelScope.launch {
            _selectedSessionSummary.value = ServiceLocator.repository.buildSummary(sessionId)
        }
    }

    fun exportSession(sessionId: String) {
        viewModelScope.launch {
            _exportArtifacts.value = ServiceLocator.exportManager.exportSession(sessionId)
            refreshSummary(sessionId)
        }
    }

    private fun watchSummary(sessionId: String) {
        summaryWatchJob?.cancel()
        summaryWatchJob = viewModelScope.launch {
            ServiceLocator.repository.observeSamples(sessionId).collect { samples ->
                _collectionState.value = _collectionState.value.copy(
                    activeSampleCount = if (_collectionState.value.activeSessionId == sessionId) samples.size else _collectionState.value.activeSampleCount,
                )
                _selectedSessionSummary.value = ServiceLocator.repository.buildSummary(sessionId)
            }
        }
        refreshSummary(sessionId)
    }
}
