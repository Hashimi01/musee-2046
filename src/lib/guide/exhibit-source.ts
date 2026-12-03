// The ONLY file of the guide that knows the shape of an exhibit.
// Adapter onto the museum's contract (src/lib/exhibits.ts, owned by nuitdelinfo-cb).
import { getExhibit, getRoom, type Exhibit } from "@/lib/exhibits";

/** What the guide is allowed to know about one exhibit, and nothing more. */
export type GuideFacts = {
  id: string;
  title: string;
  year: number;
  room: string;
  summary: string;
  meaning: string | null;
  /** true for imagined exhibits (2027 to 2046), not historical. */
  imagined: boolean;
};

export function toGuideFacts(ex: Exhibit): GuideFacts {
  return {
    id: ex.id,
    title: ex.title,
    year: ex.year,
    room: getRoom(ex.room)?.title ?? ex.room,
    summary: ex.summary,
    meaning: ex.meaning || null,
    imagined: ex.speculative,
  };
}

export function findFacts(id: string | undefined): GuideFacts | null {
  if (!id) return null;
  const ex = getExhibit(id);
  return ex ? toGuideFacts(ex) : null;
}
