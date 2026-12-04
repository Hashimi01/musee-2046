import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { MemoryStore, emptyData, type MemoryData } from './memory';

/**
 * Stockage local pour le développement : un fichier JSON relu avant chaque opération.
 * Le site lancé avec `npm run dev` et le serveur MCP stdio partagent ainsi les mêmes données :
 * une réservation faite par Claude Desktop en local apparaît sur http://localhost:5173.
 */
export class FileStore extends MemoryStore {
  override readonly kind = 'file' as const;
  constructor(private path: string) {
    super();
  }

  protected override load() {
    try {
      this.data = { ...emptyData(), ...(JSON.parse(readFileSync(this.path, 'utf8')) as MemoryData) };
    } catch {
      this.data = emptyData();
    }
  }

  protected override save() {
    mkdirSync(dirname(this.path), { recursive: true });
    const tmp = `${this.path}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(this.data));
    renameSync(tmp, this.path);
  }
}
