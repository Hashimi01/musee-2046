import { MotionToggle, Shell } from "@/chemin/Shell";

// Home: the museum map, the guide, and one button to start.
export default function Home() {
  return (
    <Shell page={{ kind: "home" }} footer={null}>
      <section className="map" id="carte" aria-labelledby="t-carte">
        <div className="map-text">
          <span className="chip">
            <i />
            Plan du musée · 7 ailes
          </span>
          <h1 id="t-carte">
            Le musée des <em>réussites</em>
            <br />
            de l&apos;Humanité
          </h1>
          {/* Hero line by our teammates (vallomar/musee-reussites-2046, team maurinight) */}
          <p className="hero-line">Nous avons vu 2046. Vite, avant d&apos;oublier…</p>
          <p>Commencez la visite : chaque salle a sa page, et un chemin lumineux vous guide en faisant défiler.</p>
          <div className="ctas">
            <a className="cta" href="/salles/accueil" id="start">
              Commencer la visite
            </a>
            <a className="cta ghost" href="/defis" id="go-defis">
              Nos défis
            </a>
          </div>
          <section className="home-guide" id="home-guide" aria-labelledby="t-hg" />
        </div>
        <div className="iso" id="iso">
          <div className="plan" id="plan" />
          <nav className="iso-labels" id="iso-labels" aria-label="Aller directement à une salle" />
        </div>
        <MotionToggle mini />
        <aside className="defis" id="defis" aria-labelledby="t-defis" />
        <aside className="ephemere" id="ephemere" aria-label="Exposition éphémère" />
      </section>
    </Shell>
  );
}
