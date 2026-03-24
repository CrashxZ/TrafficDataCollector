package edu.uconn.trafficcollector

import android.Manifest
import android.os.Build
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.viewModels
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.Divider
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import edu.uconn.trafficcollector.data.SessionEntity
import edu.uconn.trafficcollector.model.CollectionState
import edu.uconn.trafficcollector.model.SessionSummary
import edu.uconn.trafficcollector.ui.AppViewModel
import edu.uconn.trafficcollector.ui.theme.UConnTrafficCollectorTheme
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private val viewModel by viewModels<AppViewModel>()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            UConnTrafficCollectorTheme(darkTheme = false) {
                CollectorApp(viewModel)
            }
        }
    }
}

@Composable
private fun CollectorApp(viewModel: AppViewModel) {
    val collectionState by viewModel.collectionState.collectAsStateWithLifecycle()
    val sessions by viewModel.sessions.collectAsStateWithLifecycle()
    val summary by viewModel.selectedSessionSummary.collectAsStateWithLifecycle()
    val exportArtifacts by viewModel.exportArtifacts.collectAsStateWithLifecycle()
    val snackbars = remember { SnackbarHostState() }
    val scope = rememberCoroutineScope()
    val context = LocalContext.current

    val permissions = buildList {
        add(Manifest.permission.ACCESS_FINE_LOCATION)
        add(Manifest.permission.ACCESS_COARSE_LOCATION)
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            add(Manifest.permission.READ_PHONE_STATE)
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            add(Manifest.permission.POST_NOTIFICATIONS)
        }
    }.toTypedArray()
    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions(),
    ) { results ->
        val denied = results.filterValues { granted -> !granted }.keys
        if (denied.isNotEmpty()) {
            scope.launch { snackbars.showSnackbar("Permissions missing: ${denied.joinToString()}") }
        } else {
            viewModel.startCollection()
        }
    }

    LaunchedEffect(exportArtifacts) {
        if (exportArtifacts.isNotEmpty()) {
            snackbars.showSnackbar("Exported ${exportArtifacts.size} files to Downloads/uconn_traffic_collector")
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(hostState = snackbars) },
    ) { padding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.surface)
                .padding(padding)
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            item {
                ControlCard(
                    state = collectionState,
                    onRouteLabelChange = { viewModel.updateDraft(routeLabel = it) },
                    onNoteChange = { viewModel.updateDraft(note = it) },
                    onIntervalChange = { viewModel.updateDraft(intervalSeconds = it) },
                    onStart = {
                        if (permissions.all { permission ->
                                ContextCompat.checkSelfPermission(context, permission) == android.content.pm.PackageManager.PERMISSION_GRANTED
                            }
                        ) {
                            viewModel.startCollection()
                        } else {
                            permissionLauncher.launch(permissions)
                        }
                    },
                    onStop = viewModel::stopCollection,
                )
            }
            item {
                PrivacyCard()
            }
            if (summary != null) {
                item {
                    SummaryCard(summary = summary!!)
                }
            }
            item {
                Text("Sessions", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            }
            items(sessions) { session ->
                SessionCard(
                    session = session,
                    onOpen = { viewModel.refreshSummary(session) },
                    onExport = { viewModel.exportSession(session.sessionId) },
                )
            }
        }
    }
}

@Composable
private fun ControlCard(
    state: CollectionState,
    onRouteLabelChange: (String) -> Unit,
    onNoteChange: (String) -> Unit,
    onIntervalChange: (Int) -> Unit,
    onStart: () -> Unit,
    onStop: () -> Unit,
) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text("Field Collector", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            Text(
                if (state.isCollecting) {
                    "Active session: ${state.activeSessionId}\nSamples recorded: ${state.activeSampleCount}"
                } else {
                    "Collector idle"
                },
                style = MaterialTheme.typography.bodyMedium,
            )
            OutlinedTextField(
                value = state.routeLabel,
                onValueChange = onRouteLabelChange,
                label = { Text("Route label") },
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = state.note,
                onValueChange = onNoteChange,
                label = { Text("Survey note") },
                modifier = Modifier.fillMaxWidth(),
            )
            IntervalPicker(
                selected = state.sampleIntervalSeconds,
                onSelected = onIntervalChange,
            )
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Button(onClick = onStart, enabled = !state.isCollecting) {
                    Text("Start")
                }
                OutlinedButton(onClick = onStop, enabled = state.isCollecting) {
                    Text("Stop")
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun IntervalPicker(selected: Int, onSelected: (Int) -> Unit) {
    var expanded by remember { mutableStateOf(false) }
    ExposedDropdownMenuBox(expanded = expanded, onExpandedChange = { expanded = !expanded }) {
        OutlinedTextField(
            value = "$selected seconds",
            onValueChange = {},
            readOnly = true,
            label = { Text("Sample interval") },
            trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = expanded) },
            modifier = Modifier
                .menuAnchor()
                .fillMaxWidth(),
        )
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            listOf(1, 3, 5).forEach { option ->
                DropdownMenuItem(
                    text = { Text("$option seconds") },
                    onClick = {
                        expanded = false
                        onSelected(option)
                    },
                )
            }
        }
    }
}

@Composable
private fun PrivacyCard() {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text("About & Privacy", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Text("Pilot scope: one-device Android field logging for predefined UConn Storrs routes.")
            Text("Local-first collection. No accounts, contacts, ad IDs, or personal identifiers are stored.")
            Text("Uploads are optional and only occur after explicit export or backend use.")
        }
    }
}

@Composable
private fun SummaryCard(summary: SessionSummary) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text("Session Summary", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            Text("Samples: ${summary.sampleCount}")
            Text("Duration: ${summary.durationSeconds}s")
            Text("Average signal: ${summary.averageSignalDbm?.let { "%.1f dBm".format(it) } ?: "n/a"}")
            Text("Min / max signal: ${summary.minSignalDbm ?: "n/a"} / ${summary.maxSignalDbm ?: "n/a"}")
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                summary.generationShares.forEach { (generation, share) ->
                    AssistChip(onClick = {}, label = { Text("${generation.name} ${(share * 100).toInt()}%") })
                }
            }
        }
    }
}

@Composable
private fun SessionCard(
    session: SessionEntity,
    onOpen: () -> Unit,
    onExport: () -> Unit,
) {
    Card(modifier = Modifier
        .fillMaxWidth()
        .clickable(onClick = onOpen)) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(session.routeLabel ?: "Unlabeled session", fontWeight = FontWeight.Bold)
            Text(session.sessionId, style = MaterialTheme.typography.bodySmall)
            Text("Started ${session.startedAtUtc}")
            Text("Ended ${session.endedAtUtc ?: "active"}")
            HorizontalDivider()
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                TextButton(onClick = onOpen) { Text("View summary") }
                TextButton(onClick = onExport) { Text("Export") }
            }
        }
    }
}
