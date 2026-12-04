# Musée 2046: les réussites de l'Humanité

Un musée en ligne des réussites de l'Humanité, de 2006 à 2046. L'accueil est le plan du musée. En faisant défiler la page vers le bas, un chemin lumineux mène d'aile en aile, à travers 25 œuvres en 5 salles (Soigner, Explorer, Préserver, Comprendre, Partager) et deux ailes consacrées à nos défis.

- Les œuvres de 2006 à 2026 sont des faits réels, chacun avec sa source, et le cartel dit qui a fait la réussite.
- Les œuvres de 2027 à 2046 portent l'étiquette **Futur imaginé** et forment l'exposition éphémère « Souvenirs du futur ». Le musée ne présente jamais une invention comme un fait.

Nuit de l'Info 2026, équipe **maurinight**.

Phrase d'accueil « Nous avons vu 2046. Vite, avant d'oublier… » : nos coéquipiers ([vallomar/musee-reussites-2046](https://github.com/vallomar/musee-reussites-2046), MIT).

## Essayer en 1 minute

1. Ouvrir le site en ligne : _lien ajouté au déploiement_.
2. Sur l'accueil, poser une question au guide, à côté du plan.
3. Faire défiler vers le bas : le chemin s'allume. Cliquer sur une œuvre pour l'ouvrir en grand (Échap pour revenir, ← → pour changer d'œuvre).

## Le guide (Copilote responsable)

Sur l'accueil, à l'accueil du chemin et sur chaque œuvre, le guide répond à une question sur l'œuvre choisie, à partir de son cartel. Il dit quand il n'est pas sûr. La page `/copilote` explique son fonctionnement.

- La clé d'API reste sur le serveur (`/api/guide`). Pour activer l'IA, créer un fichier `.env.local` contenant `ANTHROPIC_API_KEY=…`.
- Sans clé, ou si l'IA ne répond pas, le guide répond à partir de la fiche de l'œuvre (« Réponse sans IA »). Le site reste entièrement utilisable.

## Lancer en local (3 commandes)

Prérequis : Node.js 22 ou plus.

```bash
npm install
npm run build
npm start
```

Le site s'ouvre ensuite sur http://localhost:3000.

## Vérifier

```bash
npm test         # cohérence des 25 œuvres : années, salles, sources, futur étiqueté
npx tsc --noEmit # types
npm run lint     # ESLint
```

## Déployer sur Vercel

- Framework : **Next.js** (détecté seul). Commande de build `npm run build`, rien d'autre à régler.
- Variables d'environnement, toutes facultatives :
  - `ANTHROPIC_API_KEY` : active les réponses IA du guide. Sans elle, le guide répond sans IA.
  - `GUIDE_MODEL` : le modèle du guide (par défaut `claude-opus-5-5`).

## Accessibilité

- **Clavier :** tout se fait au clavier. Un lien « Aller au début de la visite » apparaît à la première tabulation, les ailes s'atteignent depuis le plan, et la vue d'une œuvre garde le focus (Tab), se ferme avec Échap et rend le focus à l'œuvre.
- **Animations :** un bouton « Animations : oui / non » (sous le plan et en fin de chemin) arrête le chemin animé et la parallaxe.
- **Lecteurs d'écran :** structure sémantique, aile courante annoncée, textes alternatifs sur chaque image.
- **Lisibilité :** page en `lang="fr"`, chiffres occidentaux.

## Structure

| Chemin | Rôle |
|---|---|
| `src/app/(chemin)/` | Les pages du chemin : `/` (plan + guide), `/salles/[id]` (une aile par page, « Salle suivante »), `/oeuvre/[id]` (une œuvre de près), `/defis` |
| `public/chemin.js`, `src/chemin/*.css` | Le plan, les ailes, le chemin et le guide. **Générés** depuis le prototype par `node scripts/sync-chemin.mjs` |
| `src/app/(site)/` | `/copilote` (anciennes adresses `/visite/[id]` redirigées vers `/oeuvre/[id]`) |
| `src/app/api/guide` | Le guide : la seule route serveur, qui garde la clé |
| `src/data/exhibits.json` | Les 5 salles et les 25 œuvres (le contenu) |
| `public/promenade/img`, `public/env`, `public/futur/web` | Les images (crédits : `CREDITS-IMAGES.md`) |

Toutes les pages sont générées à l'avance, sauf la route du guide : le site est statique, rapide et sobre.
