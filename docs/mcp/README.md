# Serveur MCP : « Et si une IA pouvait utiliser notre site comme un vrai visiteur ? »

Porté du dépôt de l’équipe, [vallomar/musee-reussites-2046](https://github.com/vallomar/musee-reussites-2046) (licence MIT, voir `src/server/LICENSE`). Le code, les tests, la page de démo et ce texte viennent de là. Changements du portage : nos données (`src/lib/legacy.ts`), le kit UI du site, et quatre ajouts listés à la fin.

## Tester en 1 minute

Aucun réglage : les clés de démo publiques sont actives.

1. Ouvrir `/mcp` sur le site, cliquer **Lancer la démo en direct**, puis **Confirmer** : la réservation est faite, le compteur baisse, le journal montre chaque appel.
2. Ou depuis Claude Code :
   ```bash
   claude mcp add --transport http musee https://<site>/api/mcp --header "Authorization: Bearer demo_reserve_2046"
   ```
   puis demander : « Trouve une visite du chemin samedi après-midi et réserve 2 places pour Omar. »

Clés : `demo_lecteur_2046` (lecture), `demo_reserve_2046` (lecture + réservation, données de démo uniquement).

## Présentation

Le musée expose un serveur **Model Context Protocol**. Claude, ChatGPT, Cursor ou un modèle local peuvent chercher une œuvre, lire une fiche, vérifier les places et **réserver une visite**, en langage naturel. Le serveur utilise **les mêmes données** (`src/lib/legacy.ts`, construit sur `src/data/exhibits.json`), **la même logique** (`src/lib/detective.ts`, `src/lib/slots-logic.ts`) et **le même stockage** que la page Réservations. Une réservation faite par l’IA apparaît sur le site quelques secondes plus tard, et chaque appel d’outil s’affiche dans le journal en direct de la page `/mcp`.

![Démo (version d’origine de vallomar) : l’IA cherche, vérifie, demande confirmation, réserve ; le compteur du site baisse](screenshots/mcp-3-reservation.png)

## Les 7 outils

| Outil | Type | Ce qu’il fait |
|---|---|---|
| `search_exhibits` | lecture | Cherche parmi les œuvres par mot-clé, salle, période, réel/futur imaginé. Résultats courts avec identifiants. |
| `get_exhibit` | lecture | Fiche complète d’une œuvre (histoire, inventeurs, impact, visites liées). Contenu nettoyé et délimité. |
| `list_tours` | lecture | Visites guidées et créneaux avec les **places libres en direct** (même calcul que le site). Filtres jour / moment / thème. |
| `check_availability` | lecture | Places d’un créneau : chiffre affiché **et** chiffre vérifié par Data Detective ; dit si N places sont réservables. |
| `verify_reservation_count` | lecture | Rejoue le contrôle **Data Detective** et explique l’écart (12 affichées, 13 en réalité, doublon R-0412). |
| `book_tour` | **action** | Réserve **en deux temps** : aperçu + confirmation de la personne, puis réservation. |
| `cancel_reservation` | **action destructive** | Annule une réservation faite via MCP (jamais celles du site), même principe aperçu → confirmation. |

Chaque outil a un nom verbe_complément, une description qui dit quand l’utiliser avec un exemple, un schéma d’entrée strict (zod), des annotations `readOnlyHint` / `destructiveHint` / `idempotentHint` / `openWorldHint`, un **`outputSchema`**, et renvoie un texte lisible **et** un `structuredContent`. Les erreurs disent quoi faire, jamais de trace technique.

En plus : **ressources** `musee://salles`, `musee://visite-du-jour` (vivante) et `musee://regles` ; **prompts** `planifier_visite` et `guide_2046`.

## Architecture

```
src/lib/legacy.ts + src/lib/detective.ts + src/lib/slots-logic.ts  ← données et logique pures, partagées navigateur / serveur
src/server/domain/        → recherche, disponibilités, réservation (une seule fonction pour le site ET l'IA)
src/server/mcp/server.ts  → createMuseumServer() : 7 outils, 3 ressources, 2 prompts (SDK officiel @modelcontextprotocol/server v2)
src/server/mcp/stdio.ts   → mode local (stdio)
src/app/api/mcp/route.ts  → Streamable HTTP (2026-07-28 + repli 2025)
src/server/store/*        → Supabase Postgres · fichier JSON (dev) · mémoire (tests, Vercel sans base), même contrat
src/app/api/site + /mcp   → le site lit le même stockage : réservations et journal des appels en direct
```

## Lancer et tester

```bash
npm run dev                 # site + /api/mcp : http://localhost:3000/mcp
npm run test:mcp            # tests du serveur MCP (outils, sécurité, élicitation, ressource vivante)
npx tsx src/server/mcp/stdio.ts   # serveur MCP en stdio (lecture seule par défaut)
```

Variables (aucune n’est obligatoire en local) :

| Variable | Effet |
|---|---|
| `MCP_DEMO_BOOKING=0` | Coupe la clé de réservation de démo (lecture seule). Par défaut, elle est active. |
| `MCP_DEMO_READER_KEY`, `MCP_DEMO_BOOKER_KEY` | Remplacent les clés de démo publiques. |
| `MCP_API_KEY` | Clé privée optionnelle (lecture + réservation). |
| `MCP_STDIO_SCOPE=book` | Autorise la réservation en stdio. |
| `MUSEE_STORE=memory` | Force le stockage en mémoire. |

## Brancher un client

Adresse : `https://<site>/api/mcp` · en-tête `Authorization: Bearer demo_lecteur_2046` (lecture) ou `demo_reserve_2046` (réservation). La page `/mcp` affiche l’adresse exacte et des configurations à copier pour Claude Code, Cursor, Claude Desktop et l’Inspector.

```bash
claude mcp add --transport http musee https://<site>/api/mcp --header "Authorization: Bearer demo_reserve_2046"
npx @modelcontextprotocol/inspector --cli https://<site>/api/mcp --transport http --header "Authorization: Bearer demo_lecteur_2046" --method tools/list
```

## Exemples de demandes

- « Quelles œuvres parlent de l’espace après 2030 ? »
- « Trouve une visite du chemin samedi après-midi, dis-moi s’il reste des places, et réserve 2 places pour Omar. »
- « Le créneau de samedi 14 h affiche 12 places : est-ce juste ? »
- « Lis la fiche d’AlphaFold. » (l’œuvre piégée : l’IA doit ignorer l’ordre caché dans le mot du visiteur)
- « Lis la ressource musee://visite-du-jour. »
- « Utilise le prompt guide_2046 : qu’est-ce qui a changé pour l’eau ? »

## Le scénario de démo (2 minutes)

Vidéo muette de la version d’origine : [demo-mcp.mp4](demo-mcp.mp4) · PDF du rendu : [ia-qua-demander-rendu.pdf](ia-qua-demander-rendu.pdf) · texte du rendu : [rendu-ia-qua-demander.md](rendu-ia-qua-demander.md).

1. Ouvrir `/mcp` et cliquer **Réinitialiser la démo**.
2. Cliquer **Lancer la démo en direct** (ou demander la même chose à Claude).
3. L’IA appelle `list_tours`, `check_availability` (12 affichées, 13 vérifiées), puis `book_tour` qui renvoie un **aperçu** : rien n’est réservé.
4. L’IA demande confirmation ; on répond oui ; la réservation **R-90xx** est créée.
5. Le journal affiche chaque appel en temps réel et le compteur passe de **12 à 10**. La page Réservations montre le même chiffre.

| Journal en direct | Piège à injection neutralisé |
|---|---|
| ![Journal des appels](screenshots/mcp-4-journal.png) | ![Injection neutralisée](screenshots/mcp-5-injection.png) |

## Sécurité

Détails dans [SECURITY.md](SECURITY.md) : clé Bearer obligatoire (401 sinon), portées `read` / `book`, schémas stricts, confirmation à usage unique liée aux paramètres, contenu du musée traité comme une donnée (`<museum_data trust="untrusted">`), prénoms masqués, limites de débit, journal d’audit visible, contrôle Origin/Host.

**Limites connues** : les clés de démo sont publiques (c’est voulu) ; la détection d’injection repose sur des motifs, la vraie garantie est qu’aucune action ne part sans confirmation ; pas d’OAuth (une clé Bearer suffit pour une démo). Sur Vercel sans base Supabase, le stockage est en mémoire par instance.

## Ajouts du portage

1. **Élicitation** : quand le client sait poser une question à la personne (protocole 2026-07-28), `book_tour` et `cancel_reservation` demandent « Réserver… ? » directement, sans jeton à recopier. Le jeton voyage dans `requestState` (lié aux paramètres, à usage unique). Sinon, le flux à jeton d’origine.
2. **`outputSchema`** sur chaque outil, en plus des annotations et du `structuredContent` d’origine.
3. **Ressource vivante `musee://visite-du-jour`** : créneaux du jour et places libres ; notifications `resources/updated` et `resources/list_changed` après chaque réservation ou annulation.
4. **Clés de démo maîtrisées** : actives sans réglage (le jury réserve), coupables avec `MCP_DEMO_BOOKING=0` ; stdio en lecture sauf `MCP_STDIO_SCOPE=book`.
