import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getExhibits, getRooms, getTour } from "@/lib/exhibits";
import { RoomList } from "@/components/RoomList";
import { Guide } from "@/components/guide/Guide";

export default function Home() {
  const first = getTour()[0];
  const count = getExhibits().length;
  const rooms = getRooms();

  return (
    <div className="home">
      <section className="hero" aria-labelledby="titre">
        <div className="hero-light" aria-hidden="true" />
        <p className="eyebrow reveal" style={{ "--d": "0ms" } as React.CSSProperties}>
          2006 <span aria-hidden="true">→</span>
          <span className="sr-only">à</span> 2046
        </p>
        <h1 id="titre" className="hero-title reveal" style={{ "--d": "120ms" } as React.CSSProperties}>
          Le musée des <em>réussites</em> de l&apos;Humanité
        </h1>
        <p className="hero-lede reveal" style={{ "--d": "260ms" } as React.CSSProperties}>
          Quarante ans de découvertes qui ont rendu le monde meilleur, et quelques-unes que
          nous pouvons encore écrire.
        </p>
        <div className="hero-actions reveal" style={{ "--d": "400ms" } as React.CSSProperties}>
          <Link prefetch={false} href={`/visite/${first.id}`} className="btn btn-primary">
            Commencer la visite
            <ArrowRight aria-hidden="true" size={18} />
          </Link>
          <p className="hero-meta">
            {count} œuvres · {rooms.length} salles · 10 minutes
          </p>
        </div>
        <Guide exhibitId={first.id} exhibitTitle={first.title} featured />
      </section>

      <section className="rooms-section" aria-labelledby="salles">
        <h2 id="salles" className="section-title">
          Ou entrer par une salle
        </h2>
        <RoomList />
      </section>
    </div>
  );
}
