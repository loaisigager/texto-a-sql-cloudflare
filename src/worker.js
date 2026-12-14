// src/worker.js
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const userId = url.searchParams.get('user_id') || 'default';
    const cacheKey = `schema:${userId}`;
    
    // Guardar esquema en KV
    if (request.method === 'POST' && url.searchParams.get('action') === 'save') {
      const schema = await request.json();
      
      await env.SCHEMA_CACHE.put(cacheKey, JSON.stringify(schema), {
        expirationTtl: 86400
      });
      
      return new Response(JSON.stringify({
        success: true,
        message: 'Esquema guardado',
        user_id: userId
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Generar consulta SQL con AI
    if (request.method === 'POST' && url.searchParams.get('action') === 'generate') {
      const cachedSchemaJson = await env.SCHEMA_CACHE.get(cacheKey);
      
      if (!cachedSchemaJson) {
        return new Response(JSON.stringify({
          error: 'No hay esquema guardado. Guarda el esquema primero.'
        }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      
      const cachedSchema = JSON.parse(cachedSchemaJson);
      const { query } = await request.json();
      
      const enrichedMessages = [
        {
          role: 'system',
          content: `You are a SQL expert. Use the following schema:\n\n${cachedSchema}\n\nGenerate a valid SQL query. Return ONLY the SQL query, no explanations.`
        },
        {
          role: 'user',
          content: query
        }
      ];
      
      const response = await env.AI.run('@cf/defog/sqlcoder-7b-2', {
        messages: enrichedMessages
      });
      
      const sqlQuery = response.response.trim();
      
      return new Response(JSON.stringify({
        query: sqlQuery
      }), {
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Ejecutar consulta en D1
    if (request.method === 'POST' && url.searchParams.get('action') === 'execute') {
      const { sql } = await request.json();
      
      try {
        const result = await env.DB.prepare(sql).all();
        
        return new Response(JSON.stringify({
          success: true,
          results: result.results,
          meta: result.meta
        }), {
          headers: { 'Content-Type': 'application/json' }
        });
      } catch (error) {
        return new Response(JSON.stringify({
          error: error.message
        }), {
          status: 400,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }
    
    return new Response(JSON.stringify({
      error: 'Acción no válida'
    }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};
