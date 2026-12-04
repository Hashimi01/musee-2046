import { MotionToggle, Shell } from "@/chemin/Shell";
import { WINGS } from "@/chemin/wings";

// The museum: one walk on one page. The map first, then scroll down: a lit route through 9 wings,
// the works open in a close-up, and each challenge is a place on the walk (Billetterie, Le Guide,
// Salle des machines, Coulisses). public/chemin.js builds the wings.
export default function Home() {
  return (
    <Shell
      page={{ kind: "all" }}
      footer={
        <>
          <span className="chip">
            <i />
            Fin du chemin
          </span>
          <h2>
            Que ferons-nous pour que <br />
            le futur devienne <em>réel</em> ?
          </h2>
          <a className="cta" href="#carte">
            Revenir au plan
          </a>
        </>
      }
    >
      <section className="map" id="carte" aria-labelledby="t-carte">
        <div className="map-text">
          <span className="chip">
            <i />
            Plan du musée · 9 ailes
          </span>
          <h1 id="t-carte">
            Le musée des <em>réussites</em>
            <br />
            de l&apos;Humanité
          </h1>
          {/* Hero line by our teammates (vallomar/musee-reussites-2046, team maurinight) */}
          <p className="hero-line">Nous avons vu 2046. Vite, avant d&apos;oublier…</p>
          <div className="ctas">
            <a className="cta cta-big" href="#w-billetterie" id="start">
              Visite guidée · 5 min
            </a>
          </div>
          {/* The short way: every stop by name, open on the plan */}
          <nav className="quick" id="plan-rapide" aria-labelledby="t-quick">
            <h2 id="t-quick">Plan rapide · {WINGS.length} étapes</h2>
            <ol>
              {WINGS.map((w) => (
                <li key={w.id}>
                  <a href={`#w-${w.id}`} data-nav-wing={w.id}>
                    <span className="sr-only">Étape </span>
                    <span className="n">{w.n}</span>
                    <span className="sr-only"> — </span>
                    <span className="nm">{w.name}</span>
                    {w.defi && (
                      <>
                        <span className="sr-only"> — </span>
                        <small>défi {w.defi}</small>
                      </>
                    )}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <section className="home-guide" id="home-guide" aria-labelledby="t-hg" />
        </div>
        <div className="iso" id="iso">
          <div className="plan" id="plan" />
          <nav className="iso-labels" id="iso-labels" aria-label="Aller directement à une aile" />
        </div>
        <MotionToggle mini />
        <aside className="defis" id="defis" aria-labelledby="t-defis" />
        <aside className="ephemere" id="ephemere" aria-label="Exposition éphémère" />
      </section>
    </Shell>
  );
}
