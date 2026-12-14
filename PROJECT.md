# Proyecto: Worker IA D1 KV

## Descripción

Este proyecto es una aplicación Next.js desplegada en Cloudflare Workers que permite:
- Almacenar esquemas de base de datos en KV (Workers KV)
- Generar consultas SQL usando Workers AI
- Ejecutar consultas en D1 (base de datos SQLite de Cloudflare)

## Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                     Cloudflare Workers                      │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   Next.js (App)                      │   │
│  │  ┌─────────────┐  ┌──────────────┐  ┌────────────┐  │   │
│  │  │save-schema  │→ │generate-query│→ │execute-    │  │   │
│  │  │   (KV)      │  │    (AI)      │  │query (D1)  │  │   │
│  │  └─────────────┘  └──────────────┘  └────────────┘  │   │
│  └─────────────────────────────────────────────────────┘   │
│                          │                                   │
│    ┌──────────┐    ┌──────────┐    ┌──────────┐          │
│    │ KV (SCHEMA│    │ D1 (DB)  │    │   AI     │          │
│    │ _CACHE)   │    │          │    │          │          │
│    └──────────┘    └──────────┘    └──────────┘          │
└─────────────────────────────────────────────────────────────┘
```

## Tecnologías

| Componente | Tecnología |
|------------|------------|
| Framework | Next.js 16 |
| Deploy | OpenNext for Cloudflare |
| Cache | Workers KV |
| Base de datos | Workers D1 |
| AI | Workers AI (sqlcoder-7b-2) |
| Dev Environment | devenv (Nix) |

## Estructura del Proyecto

```
.
├── app/
│   ├── api/
│   │   ├── save-schema/     # Guarda esquema en KV
│   │   ├── generate-query/  # Genera SQL con AI
│   │   ├── execute-query/   # Ejecuta SQL en D1
│   │   └── query/           # Flujo completo
│   └── page.js              # Página principal
├── wrangler.toml           # Configuración de Cloudflare
├── open-next.config.ts     # Configuración de OpenNext
├── next.config.ts          # Configuración de Next.js
├── devenv.nix              # Configuración de devenv
├── env.ts                  # Utilidades de Cloudflare
└── package.json
```

## APIs

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/save-schema` | POST | Guarda el esquema en KV |
| `/api/generate-query` | POST | Genera SQL a partir de una pregunta |
| `/api/execute-query` | POST | Ejecuta SQL en D1 |
| `/api/query` | POST | Flujo completo (pregunta → SQL → resultado) |

## Comandos

```bash
# Desarrollo local
npm run dev

# Build para producción
npm run build
npx @opennextjs/cloudflare build

# Desplegar a Cloudflare
npm run deploy
# o
npx wrangler deploy
```

## Variables de Entorno

No se requieren variables de entorno adicionales. Los bindings se configuran en `wrangler.toml`:

```toml
# KV Namespace
[[kv_namespaces]]
binding = "SCHEMA_CACHE"
id = "TU_KV_NAMESPACE_ID"

# D1 Database
[[d1_databases]]
binding = "DB"
database_name = "tu_db"
database_id = "TU_D1_ID"

# AI
[ai]
binding = "AI"
```

## Notas Técnicas

- El proyecto usa el **runtime de Node.js** (no Edge) para mayor compatibilidad
- Las APIs deben usar `export const dynamic = 'force-dynamic'` para evitar errores
- Se usa `getCloudflareContext()` de `@opennextjs/cloudflare` para acceder a los bindings

## Estado del Proyecto

✅ Completado y desplegado en: `https://texto-a-sql-cloudflare.loaisigager.workers.dev`