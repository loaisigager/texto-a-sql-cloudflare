// Ejecutar: npm test (compila app/lib/sql-seguro.ts y corre estas pruebas con node:test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarSoloLectura, SqlNoPermitido } from '../.pruebas/sql-seguro.js';

for (const sql of [
  'SELECT nombre FROM products',
  'select updated_at, created_at from ventas;',
  "SELECT * FROM customers WHERE nombre = 'Delete Pérez'",
  'WITH t AS (SELECT 1 AS x) SELECT x FROM t',
]) {
  test(`deja pasar: ${sql}`, () => assert.ok(validarSoloLectura(sql)));
}

for (const sql of [
  'DELETE FROM ventas',
  'SELECT 1; DROP TABLE ventas',
  'PRAGMA table_list',
  "SELECT name FROM sqlite_master WHERE type = 'table'",
  'SELECT * FROM _cf_KV',
  'UPDATE products SET precio_por_libraventa = 0',
  'SELECT 1 /* ; */ ; DELETE FROM ventas',
]) {
  test(`bloquea: ${sql}`, () => assert.throws(() => validarSoloLectura(sql), SqlNoPermitido));
}
