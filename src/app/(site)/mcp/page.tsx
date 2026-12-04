import type { Metadata } from 'next';
import Concierge from './Concierge';

export const metadata: Metadata = {
  title: 'Pour les IA (MCP) | Musée 2046',
  description: 'Le musée parle le Model Context Protocol : une IA peut chercher une œuvre, vérifier les places et réserver une visite, avec confirmation.',
};

export default function McpPage() {
  return <Concierge />;
}
