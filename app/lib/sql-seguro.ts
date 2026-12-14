// Barrera antes de D1: solo deja pasar UNA consulta de lectura.
// D1 no tiene un modo de solo lectura, así que este filtro es lo que impide que una
// pregunta (o un SQL enviado a mano a /api/execute-query) borre o cambie datos.

const PROHIBIDAS = [
  'INSERT', 'UPDATE', 'DELETE', 'DROP', 'ALTER', 'TRUNCATE', 'CREATE', 'REPLACE',
  'ATTACH', 'DETACH', 'PRAGMA', 'VACUUM', 'REINDEX', 'ANALYZE',
];
const RE_PROHIBIDAS = new RegExp(`\\b(${PROHIBIDAS.join('|')})\\b`, 'i');
const RE_TEXTOS = /'(?:[^']|'')*'/g;
const RE_COMENTARIOS = /--[^\n]*|\/\*[\s\S]*?\*\//g;
const TABLAS_INTERNAS = /\b(sqlite_\w+|_cf_\w+|d1_\w+)\b/i;

export class SqlNoPermitido extends Error {}

export function validarSoloLectura(sql: string): string {
  const sinTextos = sql.replace(RE_TEXTOS, "''").replace(RE_COMENTARIOS, ' ');
  const cuerpo = sinTextos.trim().replace(/;\s*$/, '').trim();
  if (!/^(SELECT|WITH)\b/i.test(cuerpo)) {
    throw new SqlNoPermitido('Solo se permiten consultas SELECT o WITH');
  }
  if (cuerpo.includes(';')) {
    throw new SqlNoPermitido('Solo se permite una sentencia');
  }
  const prohibida = cuerpo.match(RE_PROHIBIDAS);
  if (prohibida) {
    throw new SqlNoPermitido(`No se permite ${prohibida[1].toUpperCase()}`);
  }
  if (TABLAS_INTERNAS.test(cuerpo)) {
    throw new SqlNoPermitido('No se permiten tablas internas');
  }
  return sql.trim().replace(/;\s*$/, '');
}
