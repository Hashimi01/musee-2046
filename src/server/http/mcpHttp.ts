import { createMcpHandler, originValidationResponse } from '@modelcontextprotocol/server';
import { authenticate, extractKey, type Principal } from '../security/auth';
import { getStore } from '../store/index';
import { createMuseumServer, SERVER_INFO } from '../mcp/server';
import { SITE_URL } from '../domain/museum';

/**
 * Point d'entrée HTTP « Streamable HTTP » : POST /api/mcp.
 * Ordre des contrôles : Origin/Host → CORS → méthode → clé (401) → débit (429) → MCP.
 * Le SDK sert la révision 2026-07-28 et, en repli sans état, les clients 2025.
 */

export function allowedHostnames(env = process.env): string[] {
  const hosts = new Set(['localhost', '127.0.0.1', '[::1]', new URL(SITE_URL).hostname]);
  for (const v of [env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL, ...(env.MCP_ALLOWED_HOSTS ?? '').split(',')]) {
    if (v?.trim()) hosts.add(v.trim().replace(/^https?:\/\//, '').split('/')[0].split(':')[0]);
  }
  return [...hosts];
}

const CORS_HEADERS = 'Authorization, Content-Type, Accept, X-API-Key, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID';

function corsHeaders(request: Request, hosts: string[]): Record<string, string> {
  const origin = request.headers.get('origin');
  if (!origin) return {};
  try {
    if (!hosts.includes(new URL(origin).hostname)) return {};
  } catch {
    return {};
  }
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': CORS_HEADERS,
    'Access-Control-Expose-Headers': 'Mcp-Session-Id, WWW-Authenticate, Retry-After',
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

const jsonResponse = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });

export function clientIp(request: Request): string {
  return (request.headers.get('x-forwarded-for')?.split(',')[0] ?? request.headers.get('x-real-ip') ?? 'local').trim().slice(0, 64);
}

function withHeaders(res: Response, extra: Record<string, string>): Response {
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  h.set('X-Content-Type-Options', 'nosniff');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

export async function handleMcpRequest(request: Request): Promise<Response> {
  const hosts = allowedHostnames();
  // 1) Protection contre le DNS rebinding (recommandation de la spécification Streamable HTTP)
  const host = (request.headers.get('host') ?? new URL(request.url).host).split(':')[0].toLowerCase();
  const hostOk = hosts.includes(host) || (host.startsWith('[') && hosts.includes(host + ']'));
  if (!hostOk) return jsonResponse(403, { error: `Hôte non autorisé : ${host}` });
  const rejected = originValidationResponse(request, hosts);
  if (rejected) return rejected;
  const cors = corsHeaders(request, hosts);

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method === 'GET' && !(request.headers.get('accept') ?? '').includes('text/event-stream')) {
    return jsonResponse(200, {
      server: SERVER_INFO,
      transport: 'Streamable HTTP (POST)',
      auth: 'Authorization: Bearer <clé>. Clés de démo publiques dans le README.',
      docs: `${SITE_URL}/mcp`,
      repo: 'https://github.com/vallomar/musee-reussites-2046',
    }, cors);
  }

  const store = getStore();
  const ip = clientIp(request);

  // 2) Authentification
  const principal: Principal | null = authenticate(extractKey(request.headers));
  if (!principal) {
    const rl = await store.hit(`authfail:${ip}`, 20, 60).catch(() => ({ allowed: true, resetIn: 0 }));
    await store.audit({ channel: 'mcp', tool: 'auth', actor: 'inconnu', args: '', status: 'denied', summary: 'Clé absente ou invalide (401)', durationMs: 0 }).catch(() => undefined);
    if (!rl.allowed) return jsonResponse(429, { error: 'Trop de tentatives.' }, { ...cors, 'Retry-After': String(rl.resetIn) });
    return jsonResponse(401, { error: 'Clé API manquante ou invalide. Envoyez « Authorization: Bearer <clé> ». Clés de démo : voir le README.' }, {
      ...cors,
      'WWW-Authenticate': 'Bearer realm="musee-reussites-2046", error="invalid_token"',
    });
  }

  // 3) Limitation de débit globale par clé + IP (partagée entre instances via la base)
  const rl = await store.hit(`http:${principal.label}:${ip}`, 120, 60).catch(() => ({ allowed: true, resetIn: 0 }));
  if (!rl.allowed) return jsonResponse(429, { error: 'Trop de requêtes (120 par minute).' }, { ...cors, 'Retry-After': String(rl.resetIn) });

  // 4) Serveur MCP (une instance par requête : rien n'est partagé entre clients en mémoire)
  const handler = createMcpHandler(() => createMuseumServer({ store, principal, client: ip }), {
    maxRequestBodySize: 64 * 1024,
    onerror: (e) => console.error('[mcp]', e.message),
  });
  const res = await handler.fetch(request, { authInfo: { token: 'redacted', clientId: principal.label, scopes: principal.scopes } });
  return withHeaders(res, cors);
}
