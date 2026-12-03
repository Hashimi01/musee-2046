# Musée 2046: les réussites de l'Humanité

Un musée en ligne des réussites de l'Humanité, de 2006 à 2046. On entre, on clique sur **Commencer la visite**, et l'on parcourt 25 œuvres réparties en 5 salles : Soigner, Explorer, Préserver, Comprendre et Partager.

- Les œuvres de 2006 à 2026 sont des faits réels, chacun avec sa source.
- Les œuvres de 2027 à 2046 portent l'étiquette **Futur imaginé**. Le musée ne présente jamais une invention comme un fait.

Nuit de l'Info 2026, équipe **maurinight**.

## Essayer en 1 minute

1. Ouvrir le site en ligne : _lien ajouté au déploiement_.
2. Cliquer sur **Commencer la visite**.
3. Avancer avec **Suivante**, ou avec les flèches ← et → du clavier.

## Le guide (Copilote responsable)

Sur l'accueil et sur chaque œuvre, la carte **Demandez au guide** répond à une question sur l'œuvre affichée. Elle dit quand elle n'est pas sûre, et la page `/copilote` explique son fonctionnement.

- La clé d'API reste sur le serveur. Pour activer l'IA, créer un fichier `.env.local` contenant `ANTHROPIC_API_KEY=…`.
- Sans clé, ou si l'IA ne répond pas, le guide répond à partir de la fiche de l'œuvre (« Réponse sans IA »). Le site reste entièrement utilisable.

## Lancer en local (3 commandes)

Prérequis : Node.js 20 ou plus.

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

## Accessibilité

- **Clavier :** tout le parcours se fait au clavier (Tab, Entrée, et les flèches ← → dans la visite). Un lien « Aller au contenu » apparaît à la première tabulation, et le focus est toujours visible.
- **Lecteurs d'écran :** structure sémantique (`header`, `nav`, `main`, `article`) et barre de progression ARIA. L'année est lue avec le titre de l'œuvre.
- **Lisibilité :** contraste AA sur fond sombre, page en `lang="fr"`, chiffres occidentaux.

## Structure

| Chemin | Rôle |
|---|---|
| `src/data/exhibits.json` | Les 5 salles et les 25 œuvres (le contenu) |
| `src/lib/exhibits.ts` | Accès aux données : `getExhibit(id)`, le type `Exhibit`, l'ordre de la visite |
| `src/app/page.tsx` | Accueil : ce qu'est le musée et un seul bouton |
| `src/app/visite/[id]` | Une œuvre de la visite guidée |
| `src/app/salles/[room]` | Une salle et ses œuvres |
| `src/app/tokens.css` | Toutes les couleurs, polices et rayons (thème) |

Toutes les pages sont générées à l'avance, ce qui donne un site statique, rapide et sobre.
