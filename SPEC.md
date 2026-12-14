# AI SQL Query Builder - Worker D1

## Descripción del Proyecto

Worker de Cloudflare Workers que permite generar y ejecutar consultas SQL usando AI (Cloudflare AI) en una base de datos D1 (SQLite).

## Arquitectura

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Cliente   │────▶│  Worker IA  │────▶│   D1 DB     │
│  (Frontend) │     │  (Next.js)  │     │  (SQLite)  │
└─────────────┘     └──────┬──────┘     └─────────────┘
                          │
                          ▼
                   ┌─────────────┐
                   │  KV Store   │
                   │ (SCHEMA_CACHE)
                   └─────────────┘
```

## Stack Tecnológico

- **Frontend**: Next.js 16 (App Router)
- **Deployment**: OpenNext para Cloudflare Workers
- **Base de Datos**: D1 (SQLite)
- **AI**: Cloudflare AI (@cf/defog/sqlcoder-7b-2)
- **Storage**: Workers KV (SCHEMA_CACHE)

## Endpoints API

### 1. `/api/save-schema`
Guarda el esquema de la base de datos en KV.

**Método**: POST

**Parámetros query**:
- `user_id`: Identificador del usuario (default: "default")
- `auto`: Si es "true", detecta el esquema automáticamente de la DB

**Body (sin auto)**:
```json
{
  "tables": [
    {
      "name": "products",
      "columns": [
        {"name": "id", "type": "integer"},
        {"name": "nombre", "type": "varchar"}
      ]
    }
  ]
}
```

**Respuesta**:
```json
{
  "success": true,
  "message": "Esquema guardado",
  "user_id": "database"
}
```

### 2. `/api/query`
Genera y ejecuta una consulta SQL basada en una pregunta en lenguaje natural.

**Método**: POST

**Parámetros query**:
- `user_id`: Identificador del usuario (debe tener esquema guardado en KV)

**Body**:
```json
{
  "question": "¿Cuántos productos hay?"
}
```

**Flujo**:
1. Obtiene el esquema desde KV (`schema:{user_id}`)
2. Envía el esquema + pregunta al AI (sqlcoder-7b-2)
3. Limpia el SQL generado (elimina aliases, mapea nombres de tablas)
4. Ejecuta la consulta en D1
5. Retorna resultados

**Respuesta exitosa**:
```json
{
  "sql": "SELECT COUNT(*) FROM products",
  "original_sql": "SELECT COUNT(*) FROM products p",
  "results": [{"COUNT(*)": 110}],
  "meta": {...}
}
```

**Respuesta error**:
```json
{
  "error": "D1_ERROR: no such table: category",
  "generated_sql": "SELECT * FROM category",
  "clean_sql": "SELECT * FROM categorias"
}
```

### 3. `/api/execute-query`
Ejecuta una consulta SQL directamente (sin AI).

**Método**: POST

**Body**:
```json
{
  "sql": "SELECT * FROM products LIMIT 5"
}
```

### 4. `/api/generate-query`
Solo genera la consulta SQL (sin ejecutar).

**Método**: POST

**Parámetros query**:
- `user_id`: Identificador del usuario

**Body**:
```json
{
  "query": "¿Cuántos productos hay?"
}
```

## Configuración de Bindings (wrangler.toml)

```toml
name = "worker-ia-d1-kv"
main = ".open-next/worker.js"
compatibility_date = "2026-03-30"

[assets]
directory = ".open-next/assets"
binding = "ASSETS"

# KV Namespace
[[kv_namespaces]]
binding = "SCHEMA_CACHE"
id = "PEGAR_AQUI_EL_ID_DEL_KV"

# D1 Database
[[d1_databases]]
binding = "DB"
database_name = "texto_a_sql"
database_id = "PEGAR_AQUI_EL_ID_DE_D1"

# AI Binding
[ai]
binding = "AI"
```

## Claves KV

| Clave | Descripción |
|-------|-------------|
| `schema:{user_id}` | Esquema de tablas del usuario |

## Esquema de la Base de Datos

### Tablas disponibles:

1. **categories** (categorias)
   - id, nombre, created_at, updated_at

2. **products**
   - id, producto_id, nombre, descripcion, precio_por_libraventa, tipo, categoria_id, tipo_producto, created_at, updated_at

3. **customers**
   - id, nombre, direccion, telefono, created_at, updated_at

4. **ventas**
   - id, fecha, total, created_at, updated_at, customer_id, payment_method, subtotal, tax_iva, tax_luxury, tax_municipality, tax_total, total_with_tax

5. **inventories**
   - id, producto_id, categoria_id, proveedores, factura_compra, fecha_compra, costo_compra, cantidad_libras, cantidad_paquetes, cantidad_unidades, peso_por_paquete, precio_por_paquete, precio_por_libra, existencia, created_at, updated_at

6. **detalle_venta**
   - id, venta_id, producto_id, cantidad, precio_unitario, pago, created_at, updated_at, descuento, motivo_descuento, inventory_id

## Mapeo de Tablas

El worker mapea automáticamente nombres en inglés a español:

| Input | Output |
|-------|--------|
| category, categories | categorias |
| product, products | products |
| sale, sales | ventas |
| customer, customers | customers |
| inventory, inventories | inventories |

## Limpieza de SQL

El worker aplica las siguientes transformaciones al SQL generado por el AI:
1. Elimina aliases de tabla (ej: `products p` → `products`)
2. Elimina prefijos de columna (ej: `p.nombre` → `nombre`)
3. Elimina `AS` en alias de columnas
4. Mapea nombres de tablas al español

## Deployment

```bash
./deploy.sh
# o
npm run build && npx @opennextjs/cloudflare build && npx wrangler deploy
```

## Frontend

El frontend en `/app/page.tsx` permite:
1. Ver/editar el esquema JSON
2. Guardar el esquema en KV
3. Escribir preguntas en lenguaje natural
4. Ver resultados de consultas

## URLs

- **Worker**: https://texto-a-sql-cloudflare.loaisigager.workers.dev
- **KV Namespace ID**: PEGAR_AQUI_EL_ID_DEL_KV
- **D1 Database**: texto_a_sql

## Notas

- El modelo AI (`@cf/defog/sqlcoder-7b-2`) a veces genera aliases aunque se le indique lo contrario
- El auto-detect de esquema (`?auto=true`) tiene problemas en producción y guarda `{}`
- Recomendación: guardar el esquema manualmente vía API