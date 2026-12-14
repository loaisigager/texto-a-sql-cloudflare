import '@opennextjs/cloudflare';
import './worker-configuration.d.ts';

declare global {
  interface CloudflareEnv {
    SCHEMA_CACHE: KVNamespace;
    DB: D1Database;
    AI: Ai;
  }
}

interface KVNamespace {
  get: (key: string) => Promise<string | null>;
  put: (key: string, value: string, options?: { expirationTtl?: number }) => Promise<void>;
}

interface D1PreparedStatement {
  bind: (...values: unknown[]) => D1PreparedStatement;
  all: () => Promise<{ results: unknown[]; meta: unknown }>;
  run: () => Promise<{ results: unknown[]; meta: unknown }>;
  first: () => Promise<unknown>;
}

interface D1Database {
  prepare: (sql: string) => D1PreparedStatement;
  exec: (sql: string) => Promise<void>;
}

interface AiGatewayOptions {
  id: string;
  cacheTtl?: number;
  skipCache?: boolean;
}

interface AiRunOptions {
  messages: { role: string; content: string }[];
}

interface Ai {
  run: (model: string, options: AiRunOptions, extra?: { gateway?: AiGatewayOptions; headers?: Record<string, string> }) => Promise<{ response: string; usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number; prompt_tokens_details?: { cached_tokens: number } } }>;
}

export {};