// Los logs pueden traer SQL y URLs: leerlos o borrarlos pide el token de administración.
// Se configura con `npx wrangler secret put ADMIN_TOKEN`; si no existe, nadie entra.
export function esAdmin(request: Request, env: unknown): boolean {
  const esperado = (env as { ADMIN_TOKEN?: string } | undefined)?.ADMIN_TOKEN;
  const recibido = request.headers.get('x-admin-token');
  return Boolean(esperado) && recibido === esperado;
}

export const noAutorizado = () => Response.json({ error: 'No autorizado' }, { status: 403 });
