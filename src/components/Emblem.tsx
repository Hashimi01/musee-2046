import { HeartPulse, Orbit, Sprout, Atom, Users, type LucideIcon } from "lucide-react";
import type { RoomId } from "@/lib/exhibits";

const ICONS: Record<RoomId, LucideIcon> = {
  sante: HeartPulse,
  espace: Orbit,
  climat: Sprout,
  savoir: Atom,
  humain: Users,
};

/** The «lit object»: the room's emblem on a plinth, under a spotlight. */
export function Emblem({ room, size = "lg" }: { room: RoomId; size?: "lg" | "sm" }) {
  const Icon = ICONS[room];
  return (
    <div className={`emblem emblem-${size}`} aria-hidden="true">
      <div className="emblem-light" />
      <div className="emblem-object">
        <Icon strokeWidth={1} />
      </div>
      <div className="emblem-plinth" />
    </div>
  );
}

export function RoomIcon({ room }: { room: RoomId }) {
  const Icon = ICONS[room];
  return <Icon aria-hidden="true" strokeWidth={1.25} />;
}
