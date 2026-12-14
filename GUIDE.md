# Guía de Uso - AI SQL Query Builder

## Cómo Usar la Interfaz

### URL del Proyecto
**Production:** https://texto-a-sql-cloudflare.loaisigager.workers.dev/

**Local Development:** `npm run dev` luego ir a http://localhost:3000

---

## Paso 1: Guardar el Esquema

El esquema define la estructura de tu base de datos (tablas y columnas). La aplicación ya incluye un esquema de ejemplo que puedes usar directamente.

### Schema de Ejemplo (ya incluido en la UI)
```json
{
  "tables": [
    {
      "name": "users",
      "columns": [
        { "name": "id", "type": "integer" },
        { "name": "name", "type": "varchar" },
        { "name": "email", "type": "varchar" }
      ]
    },
    {
      "name": "products",
      "columns": [
        { "name": "producto_id", "type": "integer" },
        { "name": "nombre", "type": "varchar" }
      ]
    },
    {
      "name": "ventas",
      "columns": [
        { "name": "id", "type": "integer" },
        { "name": "total", "type": "numeric" },
        { "name": "fecha", "type": "date" }
      ]
    }
  ]
}
```

### Cómo Guardar:
1. Ve a la pestaña **Schema**
2. Verás el esquema de ejemplo cargado
3. Opcional: Click en "Cargar Ejemplo" si lo borraste
4. Click en **"Guardar Esquema en KV"**

---

## Paso 2: Hacer una Consulta

1. Ve a la pestaña **Consulta**
2. Escribe tu pregunta en lenguaje natural, por ejemplo:
   - "Dame los primeros 5 usuarios"
   - "Cuántos productos hay"
   - "Total de ventas por cliente"

3. También puedes usar las preguntas de ejemplo que aparecen debajo

4. Click en **"Generar SQL y Ejecutar"**

---

## Paso 3: Ver Resultados

1. Se mostrará automáticamente la pestaña **Resultados**
2. Verás:
   - **SQL Generado**: La consulta SQL que el AI creó
   - **Resultados**: Los datos devueltos por la base de datos

---

## Estructura del JSON de Esquema

Si quieres crear tu propio esquema:

```json
{
  "tables": [
    {
      "name": "nombre_tabla",
      "columns": [
        { "name": "nombre_columna", "type": "tipo_dato" }
      ]
    }
  ]
}
```

### Tipos de datos soportados:
- `integer` - Números enteros
- `numeric` - Números decimales
- `varchar` - Texto corto
- `text` - Texto largo
- `date` - Fechas
- `boolean` - true/false
- `datetime` - Fecha y hora

---

## Deployment

```bash
# Desarrollo
npm run dev

# Build + Deploy
npm run build
npx @opennextjs/cloudflare build
npx wrangler deploy
```

---

## APIs Disponibles

| Endpoint | Descripción |
|----------|-------------|
| `POST /api/save-schema` | Guarda el esquema en KV |
| `POST /api/query` | Flujo completo (pregunta → SQL → resultado) |
| `POST /api/generate-query` | Solo genera el SQL |
| `POST /api/execute-query` | Solo ejecuta SQL |

### Ejemplo de uso de API:
```bash
# Guardar esquema
curl -X POST "https://texto-a-sql-cloudflare.loaisigager.workers.dev/api/save-schema?user_id=test" \
  -H "Content-Type: application/json" \
  -d '{"tables":[{"name":"users","columns":[{"name":"id"}]}]}'

# Hacer consulta
curl -X POST "https://texto-a-sql-cloudflare.loaisigager.workers.dev/api/query?user_id=test" \
  -H "Content-Type: application/json" \
  -d '{"question": "Dame los primeros 5 usuarios"}'
```