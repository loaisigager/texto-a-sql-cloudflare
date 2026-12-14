// app/lib/logger.ts
import { getCloudflareContext } from "@opennextjs/cloudflare";

type LogLevel = 'error' | 'warn' | 'info' | 'debug';

interface LogEntry {
  level: LogLevel;
  source: string;
  message: string;
  stack_trace?: string;
  request_url?: string;
  request_method?: string;
  user_id?: string;
  session_id?: string;
  metadata?: Record<string, unknown>;
}

async function writeLog(entry: LogEntry): Promise<void> {
  try {
    const { env } = getCloudflareContext();
    if (!env?.DB) return;

    await env.DB.prepare(
      `INSERT INTO logs (timestamp, level, source, message, stack_trace, request_url, request_method, user_id, session_id, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      new Date().toISOString(),
      entry.level,
      entry.source,
      entry.message,
      entry.stack_trace || null,
      entry.request_url || null,
      entry.request_method || null,
      entry.user_id || null,
      entry.session_id || null,
      entry.metadata ? JSON.stringify(entry.metadata) : null
    ).run();

    // Also log to console for wrangler dev visibility
    const prefix = `[${entry.level.toUpperCase()}] [${entry.source}]`;
    if (entry.level === 'error') {
      console.error(`${prefix} ${entry.message}`, entry.stack_trace || '');
    } else if (entry.level === 'warn') {
      console.warn(`${prefix} ${entry.message}`);
    } else {
      console.log(`${prefix} ${entry.message}`);
    }
  } catch {
    // Silently fail - don't break the app for logging errors
  }
}

export async function logError(
  source: string,
  error: unknown,
  context?: {
    request_url?: string;
    request_method?: string;
    user_id?: string;
    session_id?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  const message = error instanceof Error ? error.message : String(error);
  const stack_trace = error instanceof Error ? error.stack : undefined;

  await writeLog({
    level: 'error',
    source,
    message,
    stack_trace,
    ...context,
  });
}

export async function logWarn(
  source: string,
  message: string,
  context?: {
    request_url?: string;
    request_method?: string;
    user_id?: string;
    session_id?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await writeLog({
    level: 'warn',
    source,
    message,
    ...context,
  });
}

export async function logInfo(
  source: string,
  message: string,
  context?: {
    request_url?: string;
    request_method?: string;
    user_id?: string;
    session_id?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await writeLog({
    level: 'info',
    source,
    message,
    ...context,
  });
}

export async function logDebug(
  source: string,
  message: string,
  context?: {
    request_url?: string;
    request_method?: string;
    user_id?: string;
    session_id?: string;
    metadata?: Record<string, unknown>;
  }
): Promise<void> {
  await writeLog({
    level: 'debug',
    source,
    message,
    ...context,
  });
}
