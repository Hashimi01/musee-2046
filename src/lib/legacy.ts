// Adapter: the vallomar modules (MCP, Data Detective, offline assistant) run unchanged on OUR data.
// Single source of truth: src/data/exhibits.json (+ src/data/who.json for «qui l'a fait»).
// Shapes copied from vallomar/src/data/{rooms,exhibits,tours}.ts; ids are ours (RoomId is a plain string).
import { getExhibits, getExhibitsByRoom, getRooms, type Exhibit as OurExhibit } from "@/lib/exhibits";
import who from "@/data/who.json";

export type RoomId = string;

export interface Room {
  id: RoomId;
  name: string;
  emoji: string; // always "": the museum uses no emoji
  color: string;
  intro: string;
  floor: string;
}

export interface Exhibit {
  id: string;
  title: string;
  year: number;
  room: RoomId;
  emoji: string; // always ""
  description: string;
  inventor: string;
  country: string; // not in our data: ""
  impact: string;
  tags: string[];
  /** true = real fact (before 2026), false = imagined future */
  real: boolean;
  visitorNote?: string;
}

export interface TourStep {
  exhibitId: string;
  narration: string;
}

export interface Tour {
  id: string;
  title: string;
  emoji: string;
  duration: string;
  audience: string;
  pitch: string;
  guide: string;
  steps: TourStep[];
}

// Room accents on the dark museum background (same family as the site's route colours).
const COLORS: Record<string, string> = { sante: "#ff9f8a", espace: "#7fd6ff", climat: "#8fe0a8", savoir: "#c9b2ff", humain: "#ffb46b" };
const WHO = who as unknown as Record<string, [string, string]>;

export const rooms: Room[] = getRooms().map((r, i, all) => ({
  id: r.id,
  name: r.title,
  emoji: "",
  color: COLORS[r.id] ?? "#ffb46b",
  intro: r.tagline,
  floor: `Étape ${i + 3} / 9`, // the 5 rooms are stops 3 to 7 of the 9-stop walk
}));

export function toLegacyExhibit(e: OurExhibit): Exhibit {
  return {
    id: e.id,
    title: e.title,
    year: e.year,
    room: e.room,
    emoji: "",
    description: e.summary,
    inventor: WHO[e.id]?.[1] ?? (e.speculative ? "Futur imaginé" : ""),
    country: "",
    impact: e.meaning,
    tags: [rooms.find((r) => r.id === e.room)?.name ?? e.room, e.speculative ? "futur imaginé" : "fait réel"],
    real: !e.speculative,
  };
}

export const exhibits: Exhibit[] = getExhibits().map(toLegacyExhibit);

// Tours: the whole walk, then one per room. Narration = the cartel's «pourquoi ça compte».
const step = (e: OurExhibit): TourStep => ({ exhibitId: e.id, narration: e.meaning });
export const tours: Tour[] = [
  {
    id: "le-chemin",
    title: "Le chemin : toute la visite",
    emoji: "",
    duration: "45 min",
    audience: "Tout public",
    pitch: "Les cinq salles dans l'ordre du musée, de 2006 à 2046.",
    guide: "Le guide du musée",
    steps: getRooms().flatMap((r) => getExhibitsByRoom(r.id).map(step)),
  },
  ...getRooms().map((r) => ({
    id: `salle-${r.id}`,
    title: r.title,
    emoji: "",
    duration: "10 min",
    audience: "Tout public",
    pitch: r.tagline,
    guide: "Le guide du musée",
    steps: getExhibitsByRoom(r.id).map(step),
  })),
];

export const getRoom = (id: string) => rooms.find((r) => r.id === id);
export const getExhibit = (id: string) => exhibits.find((e) => e.id === id);
export const getTourById = (id: string) => tours.find((t) => t.id === id);
