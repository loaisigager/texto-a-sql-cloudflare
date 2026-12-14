-- Tabla de logs del sistema
-- Ejecutar en D1: wrangler d1 execute texto_a_sql --file=database/migrate_logs.sql

CREATE TABLE IF NOT EXISTS "logs" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    "timestamp" TEXT NOT NULL,
    "level" TEXT NOT NULL CHECK ("level" IN ('error', 'warn', 'info', 'debug')),
    "source" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "stack_trace" TEXT,
    "request_url" TEXT,
    "request_method" TEXT,
    "user_id" TEXT,
    "session_id" TEXT,
    "metadata" TEXT
);

CREATE INDEX IF NOT EXISTS "idx_logs_timestamp" ON "logs" ("timestamp");
CREATE INDEX IF NOT EXISTS "idx_logs_level" ON "logs" ("level");
CREATE INDEX IF NOT EXISTS "idx_logs_source" ON "logs" ("source");
