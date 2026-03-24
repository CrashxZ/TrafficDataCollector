package edu.uconn.trafficcollector.data

import androidx.room.TypeConverter
import edu.uconn.trafficcollector.model.LocationQuality
import edu.uconn.trafficcollector.model.NetworkGeneration

class Converters {
    @TypeConverter
    fun toNetworkGeneration(value: String): NetworkGeneration = NetworkGeneration.valueOf(value)

    @TypeConverter
    fun fromNetworkGeneration(value: NetworkGeneration): String = value.name

    @TypeConverter
    fun toLocationQuality(value: String): LocationQuality = LocationQuality.valueOf(value)

    @TypeConverter
    fun fromLocationQuality(value: LocationQuality): String = value.name
}
