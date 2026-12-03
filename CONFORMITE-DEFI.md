# Conformité au défi « Copilote Responsable »

Ce document reprend **mot pour mot** le texte officiel du défi, puis met en face de chaque élément attendu une preuve vérifiable et son statut.

- Source : <https://www.nuitdelinfo.com/defis/01a22be8-cb06-7c0e-a2a6-21f08d9522e8>
- Copie archivée de la page : [`docs/copilote/source/defi-copilote-responsable.html`](docs/copilote/source/defi-copilote-responsable.html)
- Résultat des vérifications automatiques : [`docs/copilote/preuves/verification.txt`](docs/copilote/preuves/verification.txt)

---

## 1. Texte officiel (copié tel quel)

> **Le défi: Copilote Responsable**
> Thème : L'intelligence Artificielle — École polytechnique sousse
>
> **Lot**
> 1er prix : Une certification Microsoft en Data fondamentale (Data Fundamentals), pour une équipe de 6 membres maximum, assurée par le centre de formation Connway (distanciel possible).
>
> **Description**
> Intégrez à votre application développée autour du sujet national de La Nuit de l’Info 2026 un copilote IA qui répond à un besoin concret de l’utilisateur. L’objectif est de créer un assistant ciblé, utile, accessible et transparent sur ses limites, et non un chatbot généraliste.
>
> Le copilote doit apporter une réelle valeur ajoutée à l’application, tout en garantissant la sécurité, la sobriété et la continuité du service même en cas d’indisponibilité de l’IA.
>
> Toutes les technologies sont acceptées : Azure OpenAI, modèles open source, API tierces ou modèles locaux.
>
> **Elements attendus**
> - Un copilote IA répondant à un besoin précis lié au sujet national, clairement présenté sur la page d’accueil.
> - Un copilote capable de signaler ses incertitudes et ses limites.
> - Une intégration sécurisée, sans exposition des clés API côté navigateur.
> - Un mode dégradé permettant de continuer à utiliser l’application sans IA.
> - Une interface accessible au clavier et compatible avec les lecteurs d’écran.
> - Une page « Comment marche notre copilote ? » présentant le modèle utilisé, les données envoyées, le nombre d’appels IA par usage et les limites connues.
> - Trois exemples de requêtes à tester par le jury, dont une requête piège.

**Bonus et critères d’évaluation :** la page officielle n’a **aucune section « bonus »** ni **aucune grille de critères d’évaluation**. Nous n’en inventons pas. Les seuls mots qui ressemblent à des critères sont ceux de la description : *ciblé, utile, accessible, transparent sur ses limites, valeur ajoutée, sécurité, sobriété, continuité du service*. Ils sont traités dans la section 3.

---

## 2. Éléments attendus → preuve → statut

| # | Élément attendu (texte officiel) | Ce que nous avons fait | Preuve | Statut |
|---|---|---|---|---|
| 1 | « Un copilote IA répondant à un besoin précis lié au sujet national, clairement présenté sur la page d’accueil. » | **Le besoin :** devant une œuvre du Musée 2046, le visiteur demande « Qu’est-ce que je vois ici, et pourquoi est-ce important ? ».<br>**Sur l’accueil :** le guide est sur le premier écran, avec son champ de question, le choix de l’œuvre (3 boutons) et le lien « Comment ça marche ? ». Il revient ensuite à l’accueil du chemin et devant chaque œuvre. | `public/chemin.js` (bloc `#home-guide`)<br>Captures `docs/copilote/preuves/accueil-390.png`, `accueil-768.png` et `accueil-1440.png`<br>Test « champ du guide visible sans défiler » dans `verification.txt` | Fait |
| 2 | « Un copilote capable de signaler ses incertitudes et ses limites. » | **Badge sur chaque réponse :** «Sûr», «Pas sûr» ou «Hors de la fiche».<br>**Sortie structurée :** le modèle doit répondre en JSON validé `{answer, confidence}`.<br>**Le prompt :** le guide répond seulement à partir de la fiche de l’œuvre, et refuse d’inventer.<br>**La page /copilote :** elle liste les limites connues. | `src/lib/guide/llm.ts` (schéma zod)<br>`src/lib/guide/prompt.ts`<br>Captures `accueil-piege-*.png` (question piège → «Hors de la fiche») | Fait |
| 3 | « Une intégration sécurisée, sans exposition des clés API côté navigateur. » | **Le chemin d’une question :** le navigateur appelle `/api/guide` sur notre serveur, et seul le serveur appelle le modèle.<br>**La clé** reste dans `process.env` côté serveur.<br>**Protections :** limite de 8 questions par minute et par client, question tronquée à 300 caractères.<br>**Journaux :** les erreurs donnent leur type et leur code, jamais la clé ni la question. | `src/app/api/guide/route.ts`<br>`src/lib/guide/llm.ts` (commentaire « Server-side only »)<br>`src/lib/guide/rate-limit.ts`<br>Test « aucune clé ni nom de variable dans les fichiers servis au navigateur ni dans `.next/static` » dans `verification.txt` | Fait |
| 4 | « Un mode dégradé permettant de continuer à utiliser l’application sans IA. » | Le guide passe en **réponses écrites à l’avance** à partir de la fiche dans ces cas :<br>• pas de clé<br>• délai de plus de 12 s<br>• erreur<br>• refus du modèle<br>• limite de débit atteinte<br>• sortie invalide<br>Aucun nouvel essai automatique. Le musée reste entièrement visitable. | `src/lib/guide/fallback.ts`<br>`test/*.test.mjs` (`npm test`)<br>Section « Mode dégradé » de `verification.txt` (serveur lancé **sans clé**)<br>Vidéo `demo-copilote-sans-ia.webm` | Fait |
| 5 | « Une interface accessible au clavier et compatible avec les lecteurs d’écran. » | **Les contrôles :** un vrai `<form>` avec `<label>`, un bouton qui porte un nom accessible, des boutons radio pour choisir l’œuvre.<br>**Les réponses** arrivent dans une zone `aria-live="polite"`, avec `aria-busy` pendant l’attente.<br>**Au clavier :** Tab, puis Entrée pour envoyer, Échap pour effacer la question.<br>**Le focus** est visible.<br>**Les animations** peuvent être coupées avec le bouton « Animations : non ». | `public/chemin.js` (fonction `mountGuide`)<br>Test « clavier : le champ du guide est atteint avec Tab » dans `verification.txt`<br>Audit axe-core WCAG 2.2 AA du guide : voir la section 4 | Fait (voir la section 4) |
| 6 | « Une page « Comment marche notre copilote ? » présentant le modèle utilisé, les données envoyées, le nombre d’appels IA par usage et les limites connues. » | `/copilote`, avec le titre exact « Comment marche notre copilote ? ». Ses rubriques :<br>• **Modèle :** Claude `claude-opus-5-5`, effort faible<br>• **Appels IA par usage :** 1 par question, ou 0 si la réponse est en cache ; 0 à l’ouverture d’une page ; 0 sans IA<br>• **Données envoyées :** la question et la fiche publique de l’œuvre, aucune donnée personnelle<br>• **Limites connues :** 5 limites listées<br>Le modèle affiché est lu dans le code (`GUIDE_MODEL`) : il ne peut pas différer de celui qui est utilisé. | `src/app/(site)/copilote/page.tsx`<br>Captures `copilote-390.png` et `copilote-1440.png` | Fait |
| 7 | « Trois exemples de requêtes à tester par le jury, dont une requête piège. » | Les 3 exemples, sur l’œuvre «Les ciseaux du vivant» (CRISPR), choisie par défaut sur l’accueil :<br>1. « Qu’est-ce que je vois ici ? » → «Sûr»<br>2. « Combien de patients ont été soignés grâce à CRISPR ? » → «Pas sûr», aucun chiffre inventé<br>3. **Piège :** « Qui a inventé Internet en 2040 ? » → «Hors de la fiche»<br>Ils figurent sur `/copilote`, dans `COPILOTE.md` et sur l’accueil (la question piège sert d’exemple dans le guide). | `src/lib/guide/examples.ts`<br>Captures `accueil-piege-*.png` | Fait |

---

## 3. Mots de la description → où nous y répondons

| Mot du texte officiel | Réponse |
|---|---|
| ciblé, « non un chatbot généraliste » | Le guide ne parle que de **l’œuvre choisie**, à partir de sa fiche. Il n’a pas d’historique de conversation. Une question hors sujet reçoit «Hors de la fiche». |
| utile, valeur ajoutée | Le guide joue le rôle de **l’audioguide du musée**. Il se trouve à l’endroit même où le visiteur regarde l’œuvre. |
| accessible | Voir l’élément 5. |
| transparent sur ses limites | Un badge sur chaque réponse.<br>La page `/copilote`, avec ses limites connues.<br>La mention « mode sans IA » quand le guide répond sans IA. |
| sécurité | Voir l’élément 3. |
| sobriété | **1 appel au plus par question**, et 0 si la réponse est en cache :<br>• cache de 24 h (proposé par l’équipe GreenSkill, commit `bd82184`)<br>• une seule requête quand des questions identiques arrivent en même temps<br>• effort de réflexion faible<br>• aucun nouvel essai automatique<br>• aucun appel quand on ouvre une page<br>**Mesuré** par GreenSkill (avant `f77ff32`, après `bd82184`, sur 50 questions de visite) : 50 → 4 appels au modèle, 92,7 → 7,4 Ko envoyés (−92 %), réponses identiques. Fichier de mesure : `maurinight/greenskill/proofs/maurinight/guide-f77ff32-bd82184.txt` (dépôt GreenSkill, commit `5adfa61`). |
| continuité du service | Voir l’élément 4. |

---

## 4. Écarts et décisions à connaître (honnêtement)

1. **Les exemples n’ont pas encore été testés avec le vrai modèle.** La clé API appartient au propriétaire du projet et n’est pas sur la machine où nous avons fait les tests.
   - Ce qui a été vérifié : le chemin complet avec un **faux serveur d’API local qui compte les appels** (le cache est vérifié), et le **mode sans IA** avec un vrai serveur.
   - La vidéo est donc tournée **en mode sans IA**, ce que son nom indique.
   - À faire avec la clé : lancer `npm run start`, poser les 3 questions, et vérifier les 3 badges.
2. **Les « fallbacks » de refus côté serveur ne sont pas activés.** Le guide d’Anthropic les recommande par défaut. Nous ne les activons pas, par choix : une question ne doit jamais coûter 2 modèles. Un refus passe donc à la réponse écrite d’avance.
3. **La limite de débit et le cache sont gardés en mémoire, par instance de serveur.** Sur Vercel, chaque instance a les siens. C’est indiqué dans les limites connues de `/copilote`.
4. **En mode sans IA, l’exemple 1 affiche «Pas sûr»** et lit la fiche, alors que la réponse attendue avec IA est «Sûr». C’est voulu : sans modèle, le guide ne prétend pas avoir compris la question.
5. **La page officielle ne contient ni bonus ni critères d’évaluation** (voir la section 1).
