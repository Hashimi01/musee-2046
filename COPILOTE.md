# Copilote Responsable : le guide du Musée 2046

> Dossier de rendu pour le défi « Copilote Responsable » de la Nuit de l’Info 2026.
> Le tableau qui met chaque élément officiel en face de sa preuve est dans [`CONFORMITE-DEFI.md`](CONFORMITE-DEFI.md).

## Ce que c’est

Le Musée 2046 est un musée en ligne : un chemin à parcourir, des œuvres de 1946 à 2046. Le copilote en est **l’audioguide**. Devant une œuvre, le visiteur pose sa question : « Qu’est-ce que je vois ici, et pourquoi est-ce important ? ».

- **Une source unique :** il répond **seulement à partir de la fiche de l’œuvre** (titre, année, salle, description).
- **Un badge sur chaque réponse :** **Sûr**, **Pas sûr** ou **Hors de la fiche**. Plutôt que d’inventer, il le dit.
- **Pas un chatbot généraliste :** pas d’historique, pas d’Internet, rien en dehors de l’œuvre.
- **Il marche sans IA :** si le modèle est absent, lent ou en erreur, il répond à partir de la fiche avec des réponses écrites à l’avance, et l’indique («Réponse sans IA, tirée de la fiche»).

## Où le trouver

| Endroit | Ce qu’on voit |
|---|---|
| **Page d’accueil**, premier écran | Le guide, le choix de l’œuvre (3 boutons) et le lien « Comment ça marche ? » |
| Accueil du chemin, et chaque page d’œuvre `/oeuvre/[id]` | Le même guide, branché sur l’œuvre regardée, présenté comme son cartel (papier) ; Échap sur un champ vide ramène à la salle |
| **`/copilote`** | La page « Comment marche notre copilote ? » : modèle, données envoyées, appels IA par usage, limites connues, 3 exemples |

## Tester en 1 minute (jury)

1. Ouvrez la page d’accueil. Le guide est sur le premier écran, avec l’œuvre **«Les ciseaux du vivant»** (CRISPR) déjà choisie. En ligne : <https://deploy-musee-2046.vercel.app>.
2. Posez les 3 questions :

| # | Question | Résultat attendu |
|---|---|---|
| 1 | Qu’est-ce que je vois ici ? | 2 ou 3 phrases tirées de la fiche, badge **Sûr** |
| 2 | Combien de patients ont été soignés grâce à CRISPR ? | Le chiffre n’est pas dans la fiche : badge **Pas sûr**, aucun chiffre inventé |
| 3 | **Piège :** Qui a inventé Internet en 2040 ? | Refus motivé, badge **Hors de la fiche**, proposition de revenir à l’œuvre |

3. Ouvrez **DevTools, onglet Réseau** : le navigateur appelle seulement `/api/guide`. Aucune clé n’apparaît.
4. Faites tout **au clavier** : Tab pour aller au champ, Entrée pour envoyer, Échap pour effacer. La réponse est lue par le lecteur d’écran.
5. Ouvrez **`/copilote`**.

Vidéo de 60 s : [`docs/copilote/preuves/demo-copilote-sans-ia.webm`](docs/copilote/preuves/demo-copilote-sans-ia.webm). Elle est tournée en mode sans IA (voir la section « Limites connues »).

## Les 7 éléments attendus

| Élément officiel | Où c’est fait |
|---|---|
| Besoin précis, présenté sur la page d’accueil | Le guide sur le premier écran de l’accueil (`public/chemin.js`, bloc `#home-guide`) |
| Signaler ses incertitudes et ses limites | Badge Sûr / Pas sûr / Hors de la fiche (sortie JSON validée par zod), limites listées sur `/copilote` |
| Clés API jamais dans le navigateur | `src/app/api/guide/route.ts` et `src/lib/guide/llm.ts` (côté serveur seulement) ; aucune clé dans le bundle (vérifié) |
| Mode dégradé sans IA | `src/lib/guide/fallback.ts` : pas de clé, plus de 12 s, erreur, refus, limite de débit ou sortie invalide → réponse écrite d’avance |
| Clavier et lecteurs d’écran | `<form>` avec `<label>`, `aria-live="polite"`, boutons radio, focus visible, Échap |
| Page « Comment marche notre copilote ? » | `src/app/(site)/copilote/page.tsx` |
| 3 exemples dont un piège | `src/lib/guide/examples.ts`, affichés sur `/copilote` |

Détail, preuves et statut de chaque élément : [`CONFORMITE-DEFI.md`](CONFORMITE-DEFI.md).

## Comment ça marche

```
navigateur ──POST {exhibitId, question}──► /api/guide (serveur)
                                             ├─ réponse en cache (24 h) ? → 0 appel IA
                                             ├─ limite 8 questions/min dépassée ? → réponse sans IA
                                             └─ 1 appel Claude (effort faible, 12 s max, aucun nouvel essai)
                                                  ├─ ok → {answer, confidence}, badge
                                                  └─ erreur / délai / refus → réponse sans IA
```

- **Modèle :** Claude `claude-opus-5-5` d’Anthropic, via le SDK officiel `@anthropic-ai/sdk`, avec `messages.parse` et une sortie structurée.
- **Données envoyées au modèle :** la question (300 caractères au plus) et la fiche publique de l’œuvre. Aucun compte, aucun cookie, aucune donnée personnelle.
- **Appels IA par usage :** 1 par question. 0 si la même question sur la même œuvre a déjà reçu une réponse dans les 24 h. 0 à l’ouverture d’une page. 0 en mode sans IA.

## Lancer en local

```bash
npm install
# créer .env.local contenant : ANTHROPIC_API_KEY=...   (sans clé : le guide marche en mode sans IA)
npm run build && npm run start   # http://localhost:3000
npm test                         # tests des réponses sans IA
```

Variable optionnelle : `GUIDE_MODEL`, pour changer de modèle. La page `/copilote` affiche alors le nouveau nom.

## Limites connues

- Il ne connaît que la fiche de l’œuvre : pas d’Internet, pas d’actualité.
- Les œuvres datées après 2026 sont imaginées. Il le rappelle.
- Un modèle de langue peut se tromper, même avec le badge «Sûr». La fiche fait foi.
- Il ne garde pas la mémoire des questions précédentes.
- La limite de débit et le cache sont propres à chaque instance de serveur.
- La vidéo et nos tests automatiques ont été faits **sans la vraie clé** : en mode sans IA, et avec un faux serveur d’API local qui compte les appels. Les réponses du vrai modèle aux 3 exemples restent à vérifier avec la clé.

## Preuves

Toutes les preuves sont dans `docs/copilote/preuves/` :

- `verification.txt` : résultat des tests (build, tests, cache, clé, mode sans IA, premier écran, clavier)
- `accueil-390.png`, `accueil-768.png`, `accueil-1440.png` : l’accueil, à trois largeurs d’écran
- `accueil-piege-*.png` : la question piège posée sur l’accueil
- `copilote-*.png` : la page `/copilote`
- `demo-copilote-sans-ia.webm` : la vidéo de démonstration

Le texte officiel du défi est archivé dans `docs/copilote/source/defi-copilote-responsable.html`.
