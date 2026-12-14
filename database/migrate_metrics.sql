-- Tabla de métricas de tokens y costos
-- Ejecutar en D1: wrangler d1 execute texto_a_sql --file=database/migrate_metrics.sql

CREATE TABLE IF NOT EXISTS "metrics" (
    "id" INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
    "session_id" TEXT NOT NULL,
    "timestamp" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "prompt_tokens" INTEGER NOT NULL DEFAULT 0,
    "completion_tokens" INTEGER NOT NULL DEFAULT 0,
    "total_tokens" INTEGER NOT NULL DEFAULT 0,
    "cost_input" REAL NOT NULL DEFAULT 0,
    "cost_output" REAL NOT NULL DEFAULT 0,
    "cost_total" REAL NOT NULL DEFAULT 0,
    "question" TEXT,
    "query" TEXT
);

CREATE INDEX IF NOT EXISTS "idx_metrics_session" ON "metrics" ("session_id");
CREATE INDEX IF NOT EXISTS "idx_metrics_timestamp" ON "metrics" ("timestamp");
CREATE INDEX IF NOT EXISTS "idx_metrics_type" ON "metrics" ("type");
