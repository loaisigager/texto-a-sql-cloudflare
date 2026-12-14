// app/api/generate-query/route.ts
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { addMetric } from "../metrics/route";
import { logError } from "../../lib/logger";

export const dynamic = 'force-dynamic';

const TYPE_MAP: Record<string, string> = { integer: 'int', varchar: 'str', text: 'str', numeric: 'num', date: 'date', datetime: 'date' };
const SKIP_COLUMNS = new Set(['created_at', 'updated_at']);

function compactSchema(schema: { tables: { name: string; columns: { name: string; type: string }[] }[] }): string {
  return schema.tables.map(t => {
    const cols = t.columns
      .filter(c => !SKIP_COLUMNS.has(c.name))
      .map(c => `${c.name}:${TYPE_MAP[c.type] || c.type}`)
      .join(', ');
    return `${t.name}(${cols})`;
  }).join('\n');
}

export async function POST(request: Request) {
  try {
    const { env } = getCloudflareContext();
    const url = new URL(request.url);
    const userId = url.searchParams.get('user_id') || 'default';
    const sessionId = url.searchParams.get('session_id') || userId;
    const cacheKey = `schema:${userId}`;

    if (!env || !env.SCHEMA_CACHE || !env.AI) {
      return Response.json(
        { error: 'Bindings not available', hasEnv: !!env },
        { status: 500 }
      );
    }

    const cachedSchemaJson = await env.SCHEMA_CACHE.get(cacheKey);

    if (!cachedSchemaJson) {
      return Response.json(
        { error: 'No hay esquema guardado. Usa primero /api/save-schema' },
        { status: 404 }
      );
    }

    const cachedSchema = JSON.parse(cachedSchemaJson);
    const { query } = (await request.json()) as { query: string };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ai = env.AI as any;
    const today = new Date().toISOString().split('T')[0];
    const currentYear = new Date().getFullYear();
    const currentMonth = String(new Date().getMonth() + 1).padStart(2, '0');

    const generateResponse = await ai.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages: [
        {
          role: 'system',
          content: `SQL expert for SQLite. Return ONLY raw SQL, no explanations.

RULES:
- Use table aliases (c, v, p, dv) for JOINs
- %Y for year (not %y), e.g. strftime('%Y', fecha)
- Spanish months: enero=01,feb=02,mar=03,abr=04,may=05,jun=06,jul=07,ago=08,sep=09,oct=10,nov=11,dic=12
- For specific month: use literal value from context (e.g. '2026-03'), NOT strftime('%Y-%m','now')
- For "este mes": use strftime('%Y-%m','now')

SCHEMA:
${compactSchema(cachedSchema)}

RELATIONS:
- ventas.customer_id→customers.id
- detalle_venta.venta_id→ventas.id
- detalle_venta.producto_id→products.producto_id
- products.categoria_id→categorias.id
- inventories.producto_id→products.producto_id

SEMANTICS: "venta/comprar"→SUM(ventas.total), "cantidad vendida"→SUM(detalle_venta.cantidad)
`
        },
        {
          role: 'user',
          content: `${today} (${currentYear}-${currentMonth})\n${query}`
        }
      ]
    }, {
      gateway: {
        id: 'mygateway'
      },
      headers: {
        'x-session-affinity': `ses_${sessionId}`
      }
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const resp = generateResponse as any;
    // llama-3.3 uses 'response' field directly
    const generatedSQL = resp.response?.trim() || '';
    const usage = resp.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
    const cachedTokens = usage.prompt_tokens_details?.cached_tokens || 0;

    // Log token usage with cached tokens
    console.log(JSON.stringify({
      type: 'ai_generate_query',
      session_id: sessionId,
      timestamp: new Date().toISOString(),
      prompt_tokens: usage.prompt_tokens,
      completion_tokens: usage.completion_tokens,
      total_tokens: usage.total_tokens,
      cached_tokens: cachedTokens,
      effective_prompt_tokens: usage.prompt_tokens - cachedTokens,
      cost: {
        input: ((usage.prompt_tokens - cachedTokens) / 1000000) * 0.66,
        output: (usage.completion_tokens / 1000000) * 1.00,
        total: ((usage.prompt_tokens / 1000000) * 0.66) + ((usage.completion_tokens / 1000000) * 1.00)
      },
      query: query.substring(0, 100)
    }));

    // Store metric
    addMetric({
      session_id: sessionId,
      timestamp: new Date().toISOString(),
      type: 'ai_generate_query',
      prompt_tokens: usage.prompt_tokens,
      completion_tokens: usage.completion_tokens,
      total_tokens: usage.total_tokens,
      cost: {
        input: (usage.prompt_tokens / 1000000) * 0.66,
        output: (usage.completion_tokens / 1000000) * 1.00,
        total: ((usage.prompt_tokens / 1000000) * 0.66) + ((usage.completion_tokens / 1000000) * 1.00)
      },
      query: query.substring(0, 100)
    });

    const cleanSQL = generatedSQL
      .replace(/```sql\s*/gi, '')
      .replace(/```\s*/g, '')
      .replace(/%y/gi, '%Y')
      .trim();

    return Response.json({
      query: cleanSQL,
      original_query: generatedSQL,
      tokens: {
        input: usage.prompt_tokens,
        output: usage.completion_tokens,
        total: usage.total_tokens
      }
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const url = new URL(request.url);
    await logError('api/generate-query', error, {
      request_url: request.url,
      request_method: request.method,
      user_id: url.searchParams.get('user_id') || 'default',
      session_id: url.searchParams.get('session_id') || undefined,
    });
    return Response.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
