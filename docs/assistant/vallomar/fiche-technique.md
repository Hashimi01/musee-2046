# Guide du musée : une IA frugale qui marche sans Internet

**Frugal AI Challenge 2026 (FST-UN)** · Nuit de l’Info 2026 · Équipe MAURINIGHT, FST, Université de Nouakchott
Démo : https://musee-reussites-2046.vercel.app/assistant · Code : https://github.com/vallomar/musee-reussites-2046

## 1. Besoin et réponse
Un visiteur du *Musée des réussites de l’Humanité 2006-2046* veut savoir quelles œuvres parlent d’un sujet, quoi voir en peu de temps ou comment réserver, souvent sur un téléphone modeste avec une connexion faible ou coupée. Le **Guide du musée** répond en **français, anglais ou arabe**, **sur l’appareil**, cite les **œuvres sources** (liens vers les vraies pages) et affiche sa **confiance**. Quand il ne sait pas, il le dit.

## 2. Architecture
- **Base locale** (`npm run build:kb`, déterministe) : 48 documents tirés des données du site (30 œuvres, 6 salles, 3 visites, 9 fiches pratiques), titres et résumés EN/AR écrits à la main, lexique FR/EN/AR et liste hassaniya. Le mot laissé par un visiteur sur un cartel (contenu non fiable) est exclu. **122 Ko brut, 33,6 Ko gzip.**
- **Recherche hybride dans le navigateur** : normalisation (accents, diacritiques arabes, variantes d’alif, ta marbuta), racinisation légère FR/AR, élargissement par le lexique et la liste hassaniya, correction des fautes par 3-grammes, puis **BM25** combiné à un **vecteur de 3-grammes hachés** (256 dimensions, int8). Aucun modèle à télécharger.
- **Composition extractive** : règles par intention (recherche, réservation, durée de visite, « qui a inventé », « quand ») et gabarits dans la langue détectée. Le texte vient toujours de la base : rien n’est généré.
- **Incertitude** : la confiance (élevée / moyenne / faible) dépend du score BM25 et de la part des mots de la question retrouvés. En confiance faible : « Je ne suis pas sûr… » + contenus les plus proches.
- **Hors ligne** : PWA ; `sw.js` généré au build précache la coquille, le guide, la base et les polices latines (15 fichiers, ≈ 431 Ko transférés une seule fois). `/api/*`, `/mcp` et le contrôle Data Detective restent **réseau seul**. Réservation hors ligne : message clair, rien en attente.

## 3. Technologies et modèles
Vite, React 19, TypeScript (site existant, aucun framework ajouté). Moteur maison sans dépendance (`src/assistant/`, ≈ 560 lignes). Web Speech API (dictée, lecture) si le navigateur la propose. **Aucun modèle de langage, aucune API payante, aucune clé.** Hébergement gratuit Vercel.

## 4. Pourquoi c’est frugal
- **Calcul** : quelques milliers d’opérations par question, moins de 5 ms au p95 avec un CPU ralenti 4 fois ; pas de GPU, pas de serveur d’inférence.
- **Mémoire** : base de 122 Ko ; tas JS de toute la page ≈ 7 Mo.
- **Réseau** : 0 octet par question, en ligne comme hors ligne (le guide suspend même la synchronisation des places du site). Code du guide chargé seulement sur `/assistant`.
- **Données** : les questions restent sur l’appareil ; pas de journal, pas de mesure d’audience.

## 5. Résultats mesurés
Chromium headless, Intel Xeon 2,3 GHz (2 cœurs), CPU ralenti 4×, Slow 3G puis réseau coupé (`npm run measure`, détails dans `docs/measurements.md`).

| Mesure | Résultat |
|---|---|
| Code du guide / base de connaissances (gzip) | 12,6 Ko / 33,6 Ko |
| Temps de réponse (150 essais, CPU 4×) | médiane 0,4 ms · p95 4,2 ms |
| Lecture + indexation de la base | 48 ms |
| Première réponse, chargement à froid en Slow 3G | 12,6 s (257 Ko pour la page) |
| Première réponse après rechargement hors ligne | 0,8 s |
| Réseau pour 10 questions (en ligne / hors ligne) | 0 octet / 0 octet (LLM hébergé : ≈ 40 à 120 Ko, estimation) |
| hit@1 / hit@3 sur 30 questions FR, EN, AR | 29/30 · 30/30 |
| Jeu de contrôle écrit après réglage (10 questions) | 8/10 · 10/10 |
| Questions hors sujet signalées « confiance faible » | 5/5 |
| Lighthouse `/assistant` (mobile) | Perf. 95 · Access. 100 · Bonnes pratiques 96 · installable |

## 6. Accessibilité et inclusion
Clavier complet, focus visible, région `aria-live` pour les réponses, contraste AA (axe-core : 0 violation en clair, sombre, arabe et zoom 200 %), cibles de 44 px, interface et réponses en arabe de droite à gauche, option « Texte simple », dictée et lecture à voix haute. Hassaniya : quelques mots (eau *amān*, école *maḥẓra*, médecin, marché *marṣa*, lait de chamelle…), signalés comme expérimentaux dans l’interface.

## 7. Limites
- Le guide retrouve et cite ; il ne raisonne pas et ne répond qu’à partir du contenu du musée.
- Textes complets en français ; résumés EN/AR traduits à la main.
- Vocabulaire hassaniya très limité, à valider par des locuteurs.
- Dictée et voix arabes selon le navigateur et le système ; la dictée peut demander Internet.
- Mesures sur une seule machine et un jeu de test écrit par l’équipe ; le temps « Prêt hors ligne » n’inclut pas le ralentissement du service worker.

## 8. Perspectives
Mode « IA locale » optionnel (petit modèle quantifié en WebAssembly/WebGPU, téléchargé seulement sur demande et jamais avec Save-Data) pour reformuler la réponse extractive ; enrichir le hassaniya avec des locuteurs ; tests sur de vrais téléphones d’entrée de gamme ; synthèse vocale arabe hors ligne.
