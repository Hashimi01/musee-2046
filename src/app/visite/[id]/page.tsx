import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getExhibit, getRoom, getTour } from "@/lib/exhibits";
import { Emblem } from "@/components/Emblem";
import { TourNav } from "@/components/TourNav";
import { LazyGuide } from "@/components/LazyGuide";

export function generateStaticParams() {
  return getTour().map((e) => ({ id: e.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/visite/[id]">): Promise<Metadata> {
  const { id } = await params;
  const ex = getExhibit(id);
  return { title: ex ? `${ex.year} · ${ex.title} · Musée 2046` : "Musée 2046" };
}

export default async function ExhibitPage({ params }: PageProps<"/visite/[id]">) {
  const { id } = await params;
  const ex = getExhibit(id);
  if (!ex) notFound();

  const tour = getTour();
  const index = tour.findIndex((e) => e.id === ex.id);
  const prev = tour[index - 1];
  const next = tour[index + 1];
  const room = getRoom(ex.room)!;

  return (
    <article className="exhibit" aria-labelledby="oeuvre-titre">
      <div className="exhibit-stage">
        <Emblem room={ex.room} />
      </div>

      <div className="exhibit-body">
        <p className="eyebrow">
          <Link prefetch={false} href={`/salles/${room.id}`} className="eyebrow-link">
            Salle · {room.title}
          </Link>
          {ex.speculative && <span className="tag tag-accent">Futur imaginé</span>}
        </p>
        <p className="exhibit-bigyear" aria-hidden="true">
          {ex.year}
        </p>
        <h1 id="oeuvre-titre" className="exhibit-heading">
          <span className="sr-only">{ex.year}, </span>
          {ex.title}
        </h1>
        <p className="exhibit-summary">{ex.summary}</p>
        <p className="exhibit-meaning">{ex.meaning}</p>

        {ex.sources.length > 0 && (
          <p className="exhibit-source">
            <a href={ex.sources[0]} target="_blank" rel="noreferrer">
              Source
              <ExternalLink aria-hidden="true" size={14} />
              <span className="sr-only"> (nouvel onglet)</span>
            </a>
          </p>
        )}

        <LazyGuide exhibitId={ex.id} exhibitTitle={ex.title} />

        <TourNav
          position={index + 1}
          total={tour.length}
          prevHref={prev ? `/visite/${prev.id}` : null}
          nextHref={next ? `/visite/${next.id}` : null}
        />
      </div>
    </article>
  );
}
