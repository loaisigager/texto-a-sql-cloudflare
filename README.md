# Texto a SQL en Cloudflare

[English version](README.en.md)

Una app de Next.js que corre en **Cloudflare Workers**: escribes una pregunta en español, **Workers AI** (Llama 3.3 70B) la convierte en SQL y la consulta se ejecuta en **D1** (SQLite en el borde). El esquema de la base se guarda en **Workers KV** para no leerlo en cada pregunta.

```mermaid
flowchart LR
    U["Pregunta en español"] --> Q["/api/query<br/>(Next.js en Workers)"]
    KV[("Workers KV<br/>esquema en caché")] --> Q
    Q --> AI["Workers AI<br/>Llama 3.3 70B<br/>vía AI Gateway"]
    AI --> F{"Filtro de solo lectura<br/>una sentencia SELECT / WITH"}
    F -- rechazada --> X["400: no se ejecuta"]
    F -- válida --> D1[("D1")]
    D1 --> R["Resultados + tokens y costo"]
```

## Qué tiene

- **Esquema en KV:** `/api/save-schema` lee las tablas de D1 (o recibe un JSON) y lo guarda en KV. Las preguntas reutilizan ese esquema.
- **Prompt con reglas del negocio:**
  - cómo se unen las tablas;
  - qué significa "venta" (dinero) y "cantidad vendida" (unidades);
  - la fecha de hoy, para resolver "este mes" o "el año pasado".
- **Limpieza del SQL generado:** quita los bloques de markdown, traduce nombres de tabla en inglés a los reales y corrige `strftime`.
- **Filtro de solo lectura** ([`app/lib/sql-seguro.ts`](app/lib/sql-seguro.ts)). D1 no tiene un modo de solo lectura, así que antes de ejecutar se exige:
  - una sola sentencia `SELECT` o `WITH`;
  - ninguna palabra de escritura (`DROP`, `PRAGMA`, `ATTACH`…) fuera de los textos;
  - ninguna tabla interna.

  Aplica también a `/api/execute-query`.
- **Tokens y costo por consulta:** cada respuesta trae los tokens de entrada, salida y caché, y el costo estimado. La pestaña de métricas los suma por sesión.
- **Logs en D1:** los errores del frontend y del backend se guardan en una tabla. Leerlos o borrarlos pide un token de administración (`ADMIN_TOKEN`).

## Datos

La base de la demo es **sintética**: [`database/seed.sql`](database/seed.sql) se genera con [`database/generar_seed.py`](database/generar_seed.py) a partir de la base inventada del proyecto [asistente-sql-rag](https://github.com/loaisigager/asistente-sql-rag), que imita una carnicería y distribuidora (categorías, productos, clientes, ventas y compras por lote).

## Correrlo

```bash
npm install
npm test                      # pruebas del filtro de SQL (node:test)
npx wrangler login
npx wrangler d1 create texto_a_sql            # y copiar el id en wrangler.toml
npx wrangler kv namespace create SCHEMA_CACHE # ídem
npx wrangler d1 execute texto_a_sql --remote --file=database/schema.sql
npx wrangler d1 execute texto_a_sql --remote --file=database/seed.sql
npx wrangler d1 execute texto_a_sql --remote --file=database/migrate_logs.sql
npx wrangler d1 execute texto_a_sql --remote --file=database/migrate_metrics.sql
npx wrangler secret put ADMIN_TOKEN
npm run deploy
```

## Stack

Next.js 16 · React 19 · OpenNext para Cloudflare · Workers AI · AI Gateway · D1 · Workers KV · TypeScript · Tailwind.

---

**German Ernesto Loáisiga Medina** · [github.com/loaisigager](https://github.com/loaisigager)
