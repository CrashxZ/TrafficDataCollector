package edu.uconn.trafficcollector.data

import android.content.Context
import androidx.room.migration.Migration
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters
import androidx.sqlite.db.SupportSQLiteDatabase

@Database(
    entities = [SessionEntity::class, SampleEntity::class],
    version = 2,
    exportSchema = false,
)
@TypeConverters(Converters::class)
abstract class AppDatabase : RoomDatabase() {
    abstract fun sessionDao(): SessionDao
    abstract fun sampleDao(): SampleDao

    companion object {
        @Volatile
        private var instance: AppDatabase? = null

        fun get(context: Context): AppDatabase =
            instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context,
                    AppDatabase::class.java,
                    "traffic_collector.db",
                )
                    .addMigrations(MIGRATION_1_2)
                    .build().also { instance = it }
            }

        private val MIGRATION_1_2 = object : Migration(1, 2) {
            override fun migrate(database: SupportSQLiteDatabase) {
                database.execSQL("ALTER TABLE samples ADD COLUMN rssi REAL")
                database.execSQL("ALTER TABLE samples ADD COLUMN rsrp REAL")
                database.execSQL("ALTER TABLE samples ADD COLUMN rsrq REAL")
                database.execSQL("ALTER TABLE samples ADD COLUMN sinr REAL")
                database.execSQL("ALTER TABLE samples ADD COLUMN timing_advance INTEGER")
                database.execSQL("ALTER TABLE samples ADD COLUMN pci INTEGER")
                database.execSQL("ALTER TABLE samples ADD COLUMN arfcn INTEGER")
                database.execSQL("ALTER TABLE samples ADD COLUMN nr_mode TEXT")
                database.execSQL("ALTER TABLE samples ADD COLUMN is_nr_secondary_present INTEGER")
            }
        }
    }
}
