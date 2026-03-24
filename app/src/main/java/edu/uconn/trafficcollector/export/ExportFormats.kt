package edu.uconn.trafficcollector.export

enum class ExportFormat(val extension: String, val mimeType: String) {
    CSV("csv", "text/csv"),
    GEOJSON("geojson", "application/geo+json"),
    JSON("json", "application/json"),
}
