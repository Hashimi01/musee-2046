import data from "@/data/exhibits.json";

/** A museum room (thematic gallery). */
export type RoomId = "sante" | "espace" | "climat" | "savoir" | "humain";

export interface Room {
  id: RoomId;
  title: string;
  /** One sentence shown under the room title. */
  tagline: string;
}

/**
 * One object in the museum: a human achievement between 2006 and 2046.
 * Contract shared with the guide (nuitdelinfo-8a): keep these fields stable.
 */
export interface Exhibit {
  id: string;
  room: RoomId;
  /** Year of the achievement (2006 to 2046). */
  year: number;
  title: string;
  /** Two short sentences: what happened. */
  summary: string;
  /** One sentence: why it matters to the visitor ("et pour toi ?"). */
  meaning: string;
  /** true for 2027 to 2046: an imagined future, always labelled as such. */
  speculative: boolean;
  /** Public sources for real facts (empty for speculative exhibits). */
  sources: string[];
  /** Path under /public, or null when the card uses its drawn emblem. */
  image: string | null;
  imageAlt: string;
}

const rooms = data.rooms as Room[];
const exhibits = data.exhibits as Exhibit[];

export function getRooms(): Room[] {
  return rooms;
}

export function getRoom(id: string): Room | undefined {
  return rooms.find((r) => r.id === id);
}

export function getExhibits(): Exhibit[] {
  return exhibits;
}

export function getExhibitsByRoom(room: string): Exhibit[] {
  return exhibits.filter((e) => e.room === room).sort((a, b) => a.year - b.year);
}

/** Returns the exhibit, or undefined when the id is unknown. */
export function getExhibit(id: string): Exhibit | undefined {
  return exhibits.find((e) => e.id === id);
}

/** Guided-tour order: chronological across every room. */
export function getTour(): Exhibit[] {
  return [...exhibits].sort((a, b) => a.year - b.year);
}
