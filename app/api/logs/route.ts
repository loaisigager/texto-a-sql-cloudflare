// app/api/logs/route.ts
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { esAdmin, noAutorizado } from "../../lib/admin";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { env } = getCloudflareContext();
    if (!esAdmin(request, env)) return noAutorizado();
    const url = new URL(request.url);

    if (!env?.DB) {
      return Response.json({ error: 'DB binding not available' }, { status: 500 });
    }

    // Check if download mode
    const download = url.searchParams.get('download') === 'true';

    // Query params for filtering
    const level = url.searchParams.get('level');
    const source = url.searchParams.get('source');
    const limit = parseInt(url.searchParams.get('limit') || '100');
    const offset = parseInt(url.searchParams.get('offset') || '0');
    const since = url.searchParams.get('since'); // ISO date string

    // Build query
    let query = 'SELECT * FROM logs WHERE 1=1';
    const params: string[] = [];

    if (level) {
      query += ' AND level = ?';
      params.push(level);
    }
    if (source) {
      query += ' AND source LIKE ?';
      params.push(`%${source}%`);
    }
    if (since) {
      query += ' AND timestamp >= ?';
      params.push(since);
    }

    query += ' ORDER BY timestamp DESC';

    if (!download) {
      query += ' LIMIT ? OFFSET ?';
      params.push(String(limit), String(offset));
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let stmt = env.DB.prepare(query) as any;
    if (params.length > 0) {
      stmt = stmt.bind(...params);
    }

    const result = await stmt.all();

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM logs WHERE 1=1';
    const countParams: string[] = [];
    if (level) {
      countQuery += ' AND level = ?';
      countParams.push(level);
    }
    if (source) {
      countQuery += ' AND source LIKE ?';
      countParams.push(`%${source}%`);
    }
    if (since) {
      countQuery += ' AND timestamp >= ?';
      countParams.push(since);
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let countStmt = env.DB.prepare(countQuery) as any;
    if (countParams.length > 0) {
      countStmt = countStmt.bind(...countParams);
    }
    const countResult = await countStmt.first();

    if (download) {
      // Return as plain text for download
      const logs = result.results as {
        timestamp: string;
        level: string;
        source: string;
        message: string;
        stack_trace: string | null;
        request_url: string | null;
        request_method: string | null;
        user_id: string | null;
        session_id: string | null;
        metadata: string | null;
      }[];

      let text = `=== LOGS EXPORT ===\n`;
      text += `Date: ${new Date().toISOString()}\n`;
      text += `Total entries: ${logs.length}\n`;
      text += `${'='.repeat(50)}\n\n`;

      for (const log of logs) {
        text += `[${log.timestamp}] [${log.level.toUpperCase()}] [${log.source}]\n`;
        text += `  Message: ${log.message}\n`;
        if (log.request_url) text += `  URL: ${log.request_method} ${log.request_url}\n`;
        if (log.user_id) text += `  User: ${log.user_id}\n`;
        if (log.session_id) text += `  Session: ${log.session_id}\n`;
        if (log.stack_trace) text += `  Stack: ${log.stack_trace}\n`;
        if (log.metadata) text += `  Metadata: ${log.metadata}\n`;
        text += '\n';
      }

      return new Response(text, {
        headers: {
          'Content-Type': 'text/plain',
          'Content-Disposition': `attachment; filename="app-${new Date().toISOString().slice(0, 10)}.log"`,
        },
      });
    }

    // Return as JSON
    return Response.json({
      logs: result.results,
      total: (countResult as { total: number })?.total || 0,
      limit,
      offset,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return Response.json({ error: errorMessage }, { status: 500 });
  }
}

// POST endpoint to receive logs from frontend
export async function POST(request: Request) {
  try {
    const { env } = getCloudflareContext();

    if (!env?.DB) {
      return Response.json({ error: 'DB binding not available' }, { status: 500 });
    }

    const body = await request.json() as {
      level?: string;
      source?: string;
      message?: string;
      stack_trace?: string;
      metadata?: Record<string, unknown>;
    };

    if (!body.message) {
      return Response.json({ error: 'message is required' }, { status: 400 });
    }

    const level = ['error', 'warn', 'info', 'debug'].includes(body.level || '')
      ? body.level!
      : 'error';

    await env.DB.prepare(
      `INSERT INTO logs (timestamp, level, source, message, stack_trace, request_url, request_method, metadata)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      new Date().toISOString(),
      level,
      body.source || 'frontend',
      body.message,
      body.stack_trace || null,
      request.url,
      request.method,
      body.metadata ? JSON.stringify(body.metadata) : null
    ).run();

    return Response.json({ success: true });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return Response.json({ error: errorMessage }, { status: 500 });
  }
}

// DELETE endpoint to clear logs
export async function DELETE(request: Request) {
  try {
    const { env } = getCloudflareContext();
    if (!esAdmin(request, env)) return noAutorizado();
    const url = new URL(request.url);
    const olderThan = url.searchParams.get('older_than'); // ISO date string

    if (!env?.DB) {
      return Response.json({ error: 'DB binding not available' }, { status: 500 });
    }

    if (olderThan) {
      await env.DB.prepare('DELETE FROM logs WHERE timestamp < ?').bind(olderThan).run();
    } else {
      await env.DB.prepare('DELETE FROM logs').run();
    }

    return Response.json({ success: true, message: 'Logs deleted' });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return Response.json({ error: errorMessage }, { status: 500 });
  }
}
