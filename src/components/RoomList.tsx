import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getExhibitsByRoom, getRooms } from "@/lib/exhibits";
import { RoomIcon } from "@/components/Emblem";

/** Rooms as a list: label at the start, count at the end. */
export function RoomList() {
  return (
    <ol className="room-list">
      {getRooms().map((room, i) => {
        const items = getExhibitsByRoom(room.id);
        return (
          <li key={room.id}>
            <Link prefetch={false} href={`/salles/${room.id}`} className="room-row">
              <span className="room-index" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="room-icon">
                <RoomIcon room={room.id} />
              </span>
              <span className="room-text">
                <span className="room-title">{room.title}</span>
                <span className="room-tagline">{room.tagline}</span>
              </span>
              <span className="room-count">
                {items.length} œuvres
              </span>
              <ChevronRight className="room-chevron" aria-hidden="true" size={20} />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
