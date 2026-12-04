#!/usr/bin/env node
/**
 * Mode local (stdio) : `npm run mcp:stdio`.
 * Même fabrique de serveur, mêmes outils, même stockage que le site en local (.data/musee.json),
 * ou la base partagée si SUPABASE_URL et SUPABASE_KEY sont définis.
 * Rien n'est écrit sur stdout en dehors du protocole : les journaux vont sur stderr.
 */
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { stdioPrincipal } from '../security/auth';
import { getStore } from '../store/index';
import { createMuseumServer } from './server';

const store = getStore();
serveStdio(() => createMuseumServer({ store, principal: stdioPrincipal(), client: 'local' }), {
  onerror: (error) => console.error('[musee-mcp]', error),
});
console.error(`Serveur MCP du musée prêt (stdio, stockage : ${store.kind}).`);
