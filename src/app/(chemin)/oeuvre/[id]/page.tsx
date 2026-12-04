import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getExhibit, getExhibits } from "@/lib/exhibits";
import { GS_WORKS, Shell } from "@/chemin/Shell";

export function generateStaticParams() {
  return [...getExhibits().map((e) => ({ id: e.id })), ...GS_WORKS.map((id) => ({ id }))];
}

export async function generateMetadata({ params }: PageProps<"/oeuvre/[id]">): Promise<Metadata> {
  const { id } = await params;
  const ex = getExhibit(id);
  return { title: `${ex ? `${ex.year} · ${ex.title}` : "GreenSkill"} · Musée 2046`, description: ex?.summary };
}

// One work, seen up close: the picture, its cartel, the guide. ← → change work, Échap goes back to the room.
export default async function OeuvrePage({ params }: PageProps<"/oeuvre/[id]">) {
  const { id } = await params;
  if (!getExhibit(id) && !GS_WORKS.includes(id)) notFound();
  return (
    <Shell page={{ kind: "oeuvre", oeuvre: id }}>
      <div id="oeuvre" className="sheet sheet-page" />
    </Shell>
  );
}
