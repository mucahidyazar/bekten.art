# Historical PostgreSQL migrations

These 17 SQL files were applied before Bekten moved to Drizzle. The migration
command verifies their recorded checksums when adopting an existing database.
Apply new migrations through `drizzle/`. The baseline includes the constraints,
indexes and immutable-row triggers created by this history.
