import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getExhibitsByRoom, getRoom, getRooms } from "@/lib/exhibits";
import { Emblem } from "@/components/Emblem";

export function generateStaticParams() {
  return getRooms().map((r) => ({ room: r.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/salles/[room]">): Promise<Metadata> {
  const { room } = await params;
  return { title: `${getRoom(room)?.title ?? "Salle"} · Musée 2046` };
}

export default async function RoomPage({ params }: PageProps<"/salles/[room]">) {
  const { room: id } = await params;
  const room = getRoom(id);
  if (!room) notFound();
  const items = getExhibitsByRoom(room.id);

  return (
    <div className="page">
      <header className="room-head">
        <Emblem room={room.id} size="sm" />
        <div>
          <p className="eyebrow">Salle</p>
          <h1 className="page-title">{room.title}</h1>
          <p className="page-lede">{room.tagline}</p>
        </div>
      </header>

      <ol className="exhibit-list">
        {items.map((ex) => (
          <li key={ex.id}>
            <Link prefetch={false} href={`/visite/${ex.id}`} className="exhibit-row">
              <span className="exhibit-year">{ex.year}</span>
              <span className="exhibit-title">{ex.title}</span>
              {ex.speculative && <span className="tag">Imaginé</span>}
              <ChevronRight className="room-chevron" aria-hidden="true" size={20} />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
