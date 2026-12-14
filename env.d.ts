export interface CloudflareEnv {
  SCHEMA_CACHE: KVNamespace;
  DB: D1Database;
  AI: AI;
}

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      SCHEMA_CACHE: KVNamespace;
      DB: D1Database;
      AI: AI;
    }
  }
}

interface KVNamespace {
  get(key: string, options?: { type?: string; cacheTtl?: number }): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number; expiration?: number }): Promise<void>;
  delete(key: string): Promise<void>;
  list(options?: { prefix?: string; limit?: number; cursor?: string }): Promise<{ keys: { name: string }[]; list_complete: boolean; cursor?: string }>;
}

interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  exec(sql: string): Promise<void>;
}

interface D1PreparedStatement {
  bind(...values: any[]): D1PreparedStatement;
  all(): Promise<{ results: any[]; meta: any }>;
  first(): Promise<any>;
  run(): Promise<{ meta: any }>;
}

interface AI {
  run(model: string, inputs: any): Promise<{ response: string }>;
}

export {};