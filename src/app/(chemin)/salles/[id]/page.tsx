import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell, WINGS } from "@/chemin/Shell";

export function generateStaticParams() {
  return WINGS.map((w) => ({ id: w.id }));
}

export async function generateMetadata({ params }: PageProps<"/salles/[id]">): Promise<Metadata> {
  const { id } = await params;
  const w = WINGS.find((x) => x.id === id);
  return { title: `${w?.title ?? "Salle"} · Musée 2046` };
}

// One wing per page: scroll down, the route lights up through its works; «Salle suivante» at the end.
export default async function WingPage({ params }: PageProps<"/salles/[id]">) {
  const { id } = await params;
  const i = WINGS.findIndex((w) => w.id === id);
  if (i < 0) notFound();
  const next = WINGS[i + 1];

  return (
    <Shell
      page={{ kind: "wing", wing: id }}
      footer={
        next ? (
          <>
            <span className="chip">
              <i />
              Salle {i + 1} sur {WINGS.length}
            </span>
            <h2>
              Salle suivante : <em>{next.title}</em>
            </h2>
            <a className="cta" href={`/salles/${next.id}`}>
              Salle suivante →
            </a>
            <a className="cta ghost" href="/">
              Revenir au plan
            </a>
          </>
        ) : (
          <>
            <span className="chip">
              <i />
              Fin de la visite
            </span>
            <h2>
              Que ferons-nous pour que <br />
              le futur devienne <em>réel</em> ?
            </h2>
            <a className="cta" href="/">
              Revenir au plan
            </a>
          </>
        )
      }
    />
  );
}
