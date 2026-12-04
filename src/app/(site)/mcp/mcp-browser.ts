/**
 * Un vrai client MCP dans le navigateur (SDK officiel, chargé à la demande).
 * Porté de vallomar/src/lib/mcp-browser.ts, inchangé sauf l'adresse par défaut.
 * La page « Pour les IA » s'en sert pour lister les outils en direct et rejouer le scénario :
 * elle parle au même point d'entrée /api/mcp que Claude, Cursor ou l'Inspector.
 */
export const DEMO_READER_KEY = 'demo_lecteur_2046';
export const DEMO_BOOKER_KEY = 'demo_reserve_2046';
export const MCP_PATH = '/api/mcp';

export interface ToolInfo {
  name: string;
  title?: string;
  description?: string;
  annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean; idempotentHint?: boolean };
  inputSchema: { properties?: Record<string, { description?: string; type?: string }>; required?: string[] };
  outputSchema?: unknown;
}

export interface CallOutcome {
  text: string;
  data: Record<string, unknown>;
  isError: boolean;
  ms: number;
}

type ClientLike = {
  listTools: () => Promise<{ tools: ToolInfo[] }>;
  callTool: (p: { name: string; arguments: Record<string, unknown> }) => Promise<unknown>;
  close: () => Promise<void>;
};

const cache = new Map<string, Promise<ClientLike>>();

export function mcpClient(key: string): Promise<ClientLike> {
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      const { Client, StreamableHTTPClientTransport } = await import('@modelcontextprotocol/client');
      const transport = new StreamableHTTPClientTransport(new URL(MCP_PATH, window.location.origin), {
        requestInit: { headers: { Authorization: `Bearer ${key}` } },
      });
      const client = new Client({ name: 'concierge-ia-navigateur', version: '1.0.0' });
      await client.connect(transport);
      return client as unknown as ClientLike;
    })();
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

export async function callTool(key: string, name: string, args: Record<string, unknown>): Promise<CallOutcome> {
  const t0 = performance.now();
  const c = await mcpClient(key);
  const r = (await c.callTool({ name, arguments: args })) as { content?: Array<{ type: string; text?: string }>; structuredContent?: Record<string, unknown>; isError?: boolean };
  return {
    text: (r.content ?? []).map((x) => x.text ?? '').join('\n'),
    data: r.structuredContent ?? {},
    isError: !!r.isError,
    ms: Math.round(performance.now() - t0),
  };
}

export const endpointUrl = () => (typeof window === 'undefined' ? '/api/mcp' : `${window.location.origin}${MCP_PATH}`);
