// app/api/execute-query/route.ts
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { logError, logInfo } from "../../lib/logger";
import { SqlNoPermitido, validarSoloLectura } from "../../lib/sql-seguro";

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { env } = getCloudflareContext();
    const { sql } = (await request.json()) as { sql: string };
    
    if (!env || !env.DB) {
      return Response.json(
        { error: 'DB binding not available' },
        { status: 500 }
      );
    }
    
    let consulta: string;
    try {
      consulta = validarSoloLectura(sql ?? '');
    } catch (e) {
      if (e instanceof SqlNoPermitido) {
        return Response.json({ error: e.message }, { status: 400 });
      }
      throw e;
    }

    const result = await env.DB.prepare(consulta).all();

    await logInfo('api/execute-query', 'Query executed', {
      request_url: request.url,
      request_method: request.method,
      metadata: { sql: sql.substring(0, 200) },
    });

    return Response.json({
      success: true,
      results: result.results,
      meta: result.meta
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    await logError('api/execute-query', error, {
      request_url: request.url,
      request_method: request.method,
    });
    return Response.json(
      { error: errorMessage },
      { status: 400 }
    );
  }
}