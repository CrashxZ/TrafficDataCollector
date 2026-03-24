package edu.uconn.trafficcollector.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface SampleDao {
    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insert(sample: SampleEntity): Long

    @Query("SELECT * FROM samples WHERE session_id = :sessionId ORDER BY sample_time_utc ASC")
    suspend fun getSamplesForSession(sessionId: String): List<SampleEntity>

    @Query("SELECT * FROM samples WHERE session_id = :sessionId ORDER BY sample_time_utc ASC")
    fun observeSamplesForSession(sessionId: String): Flow<List<SampleEntity>>
}
