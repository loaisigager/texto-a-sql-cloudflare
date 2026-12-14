// app/api/save-schema/route.ts
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { logError, logInfo } from "../../lib/logger";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { env } = getCloudflareContext();
    const url = new URL(request.url);
    const userId = url.searchParams.get('user_id') || 'default';
    const cacheKey = `schema:${userId}`;
    
    if (!env || !env.SCHEMA_CACHE) {
      return Response.json(
        { error: 'KV binding not available', hasEnv: !!env },
        { status: 500 }
      );
    }
    
    const schemaJson = await env.SCHEMA_CACHE.get(cacheKey);
    
    if (!schemaJson) {
      return Response.json(
        { error: 'No hay esquema guardado para este usuario', user_id: userId },
        { status: 404 }
      );
    }
    
    const schema = JSON.parse(schemaJson);
    
    return Response.json({
      success: true,
      user_id: userId,
      schema: schema,
      tables: schema.tables?.length || 0
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const url = new URL(request.url);
    await logError('api/save-schema[GET]', error, {
      request_url: request.url,
      request_method: 'GET',
      user_id: url.searchParams.get('user_id') || 'default',
    });
    return Response.json(
      { error: errorMessage, name: error instanceof Error ? error.name : 'Unknown' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { env } = getCloudflareContext();
    const url = new URL(request.url);
    const userId = url.searchParams.get('user_id') || 'default';
    const auto = url.searchParams.get('auto') === 'true';
    const cacheKey = `schema:${userId}`;
    
    if (!env || !env.SCHEMA_CACHE) {
      return Response.json(
        { error: 'KV binding not available', hasEnv: !!env },
        { status: 500 }
      );
    }
    
    let schema: object;
    let bodyText = '';
    
    try {
      bodyText = await request.text();
    } catch {
      bodyText = '';
    }
    
    if (auto) {
      if (!env.DB) {
        return Response.json(
          { error: 'DB binding not available for auto-detect' },
          { status: 500 }
        );
      }
      
      try {
        const tablesResult = await env.DB.prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'"
        ).all();
        
        const tables: { name: string; columns: { name: string; type: string }[] }[] = [];
        
        if (tablesResult.results && tablesResult.results.length > 0) {
          const tableNames = (tablesResult.results as { name: string }[]).map(row => row.name);

          const columnPromises = tableNames.map(tableName =>
            env.DB.prepare(`PRAGMA table_info("${tableName}")`).all()
              .then(columnsResult => ({
                name: tableName,
                columns: (columnsResult.results as { name: string; type: string }[]).map(col => ({
                  name: col.name,
                  type: col.type || 'text'
                }))
              }))
          );

          const tablesData = await Promise.all(columnPromises);
          tables.push(...tablesData);
        }
        
        schema = { tables };
      } catch (dbError: unknown) {
        const errorMessage = dbError instanceof Error ? dbError.message : 'Unknown error';
        await logError('api/save-schema[POST]', dbError, {
          request_url: request.url,
          request_method: 'POST',
          user_id: userId,
          metadata: { auto_detect: true },
        });
        return Response.json(
          { error: 'Error detecting schema: ' + errorMessage },
          { status: 500 }
        );
      }
    } else {
      if (!bodyText.trim()) {
        return Response.json(
          { error: 'No schema provided in request body' },
          { status: 400 }
        );
      }
      schema = JSON.parse(bodyText);
    }
    
    await env.SCHEMA_CACHE.put(cacheKey, JSON.stringify(schema), {
      expirationTtl: 86400
    });

    await logInfo('api/save-schema[POST]', auto ? 'Schema auto-detected and saved' : 'Schema saved', {
      request_url: request.url,
      request_method: 'POST',
      user_id: userId,
      metadata: { tables: auto ? (schema as { tables: unknown[] }).tables.length : undefined },
    });

    return Response.json({
      success: true,
      message: auto ? 'Esquema auto-detectado y guardado' : 'Esquema guardado',
      user_id: userId,
      schema: auto ? schema : undefined,
      tables: auto ? (schema as { tables: unknown[] }).tables.length : undefined
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const url = new URL(request.url);
    await logError('api/save-schema[POST]', error, {
      request_url: request.url,
      request_method: 'POST',
      user_id: url.searchParams.get('user_id') || 'default',
    });
    return Response.json(
      { error: errorMessage, name: error instanceof Error ? error.name : 'Unknown' },
      { status: 500 }
    );
  }
}