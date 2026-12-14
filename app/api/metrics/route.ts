// app/api/metrics/route.ts
import { getCloudflareContext } from "@opennextjs/cloudflare";

export const dynamic = 'force-dynamic';

interface RequestMetric {
  session_id: string;
  timestamp: string;
  type: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  cost: {
    input: number;
    output: number;
    total: number;
  };
  question?: string;
  query?: string;
}

export async function GET(request: Request) {
  try {
    const { env } = getCloudflareContext();
    const url = new URL(request.url);
    const sessionId = url.searchParams.get('session_id');
    const download = url.searchParams.get('download') === 'true';

    if (!env?.DB) {
      return Response.json({ error: 'DB binding not available' }, { status: 500 });
    }

    let query = 'SELECT * FROM metrics WHERE 1=1';
    const params: string[] = [];

    if (sessionId) {
      query += ' AND session_id = ?';
      params.push(sessionId);
    }

    query += ' ORDER BY timestamp DESC';

    let stmt = env.DB.prepare(query);
    if (params.length > 0) {
      stmt = stmt.bind(...params);
    }

    const result = await stmt.all();
    const metrics = result.results as {
      id: number;
      session_id: string;
      timestamp: string;
      type: string;
      prompt_tokens: number;
      completion_tokens: number;
      total_tokens: number;
      cost_input: number;
      cost_output: number;
      cost_total: number;
      question: string | null;
      query: string | null;
    }[];

    const totalQuery = sessionId
      ? 'SELECT COUNT(*) as count, SUM(total_tokens) as total_tokens, SUM(cost_total) as total_cost FROM metrics WHERE session_id = ?'
      : 'SELECT COUNT(*) as count, SUM(total_tokens) as total_tokens, SUM(cost_total) as total_cost FROM metrics';

    let totalStmt = env.DB.prepare(totalQuery);
    if (sessionId) {
      totalStmt = totalStmt.bind(sessionId);
    }
    const totals = await totalStmt.first() as { count: number; total_tokens: number; total_cost: number } | null;

    const sessionsQuery = sessionId
      ? 'SELECT COUNT(DISTINCT session_id) as sessions FROM metrics WHERE session_id = ?'
      : 'SELECT COUNT(DISTINCT session_id) as sessions FROM metrics';
    let sessionsStmt = env.DB.prepare(sessionsQuery);
    if (sessionId) {
      sessionsStmt = sessionsStmt.bind(sessionId);
    }
    const sessionsResult = await sessionsStmt.first() as { sessions: number } | null;

    const sessionMap = new Map<string, typeof metrics>();
    for (const m of metrics) {
      if (!sessionMap.has(m.session_id)) {
        sessionMap.set(m.session_id, []);
      }
      sessionMap.get(m.session_id)!.push(m);
    }

    const sessionStats = Array.from(sessionMap.entries()).map(([sid, requests]) => {
      const first = requests[requests.length - 1];
      const subsequent = requests.slice(0, -1);
      const avgSubsequent = subsequent.length > 0
        ? subsequent.reduce((sum, r) => sum + r.total_tokens, 0) / subsequent.length
        : first.total_tokens;
      const savingsPercent = first.total_tokens > 0 && subsequent.length > 0
        ? ((first.total_tokens - avgSubsequent) / first.total_tokens) * 100
        : 0;

      return {
        session_id: sid,
        request_count: requests.length,
        first_request_tokens: first.total_tokens,
        avg_tokens: Math.round(avgSubsequent),
        total_cost: requests.reduce((sum, r) => sum + r.cost_total, 0),
        savings_percent: Math.round(savingsPercent * 100) / 100,
      };
    });

    if (download) {
      let text = `=== TOKEN METRICS EXPORT ===\n`;
      text += `Date: ${new Date().toISOString()}\n`;
      text += `Total Requests: ${totals?.count || 0}\n`;
      text += `Total Tokens: ${totals?.total_tokens || 0}\n`;
      text += `Total Cost: $${((totals?.total_cost || 0)).toFixed(6)}\n`;
      text += `${'='.repeat(50)}\n\n`;

      for (const m of metrics) {
        text += `[${m.timestamp}] [${m.type}] [${m.session_id}]\n`;
        text += `  Tokens: ${m.prompt_tokens} in + ${m.completion_tokens} out = ${m.total_tokens}\n`;
        text += `  Cost: $${m.cost_input.toFixed(6)} in + $${m.cost_output.toFixed(6)} out = $${m.cost_total.toFixed(6)}\n`;
        if (m.question) text += `  Question: ${m.question}\n`;
        if (m.query) text += `  Query: ${m.query}\n`;
        text += '\n';
      }

      return new Response(text, {
        headers: {
          'Content-Type': 'text/plain',
          'Content-Disposition': `attachment; filename="metrics-${new Date().toISOString().slice(0, 10)}.log"`,
        },
      });
    }

    return Response.json({
      summary: {
        total_sessions: sessionsResult?.sessions || 0,
        total_requests: totals?.count || 0,
        total_tokens: totals?.total_tokens || 0,
        total_cost_usd: Math.round((totals?.total_cost || 0) * 1000000) / 1000000,
        avg_cost_per_request: (totals?.count || 0) > 0
          ? Math.round(((totals?.total_cost || 0) / totals!.count) * 1000000) / 1000000
          : 0,
      },
      sessions: sessionStats.slice(0, 20),
      recent_requests: metrics.slice(0, 50),
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return Response.json({ error: errorMessage }, { status: 500 });
  }
}

// Helper function to add metrics (called from other routes)
export async function addMetric(metric: RequestMetric) {
  try {
    const { env } = getCloudflareContext();
    if (env?.DB) {
      await env.DB.prepare(
        `INSERT INTO metrics (session_id, timestamp, type, prompt_tokens, completion_tokens, total_tokens, cost_input, cost_output, cost_total, question, query)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        metric.session_id,
        metric.timestamp,
        metric.type,
        metric.prompt_tokens,
        metric.completion_tokens,
        metric.total_tokens,
        metric.cost.input,
        metric.cost.output,
        metric.cost.total,
        metric.question || null,
        metric.query || null
      ).run();
    }
  } catch {
    // Silently fail - don't break the app for metrics errors
  }
}
