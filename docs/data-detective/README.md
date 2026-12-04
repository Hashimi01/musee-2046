# Data Detective (défi BGH Experts & Conseils), porté dans Musée 2046

Travail de l'équipe dans [vallomar/musee-reussites-2046](https://github.com/vallomar/musee-reussites-2046) (MIT), commit `3f22979`, porté tel quel dans ce site : même logique, mêmes données, mêmes tests.

**Ce que le port change (et rien d'autre) :**
- Pages : `/reservations` et `/reservations/S-2030-SAM-14/verifier`, avec le kit d'interface du musée (`src/components/ui`), des icônes lucide au lieu des emoji, et le bouton «animations» du site au lieu de `prefers-reduced-motion`.
- Parcours : ceux de notre musée (`src/lib/legacy.ts`). Les identifiants de créneaux, les capacités et les réservations sont inchangés. Le créneau démo «Les inventions de 2030, samedi 14:00» s'appelle ici **«Le chemin : toute la visite, samedi 14:00»**, et «Sahara vert, samedi 10:00» s'appelle **«Préserver, samedi 10:00»**. Le «Mode démo jury» est en haut de la page Réservations.
- Tests : `src/lib/detective.test.ts` est le fichier d'origine, inchangé (Vitest). `src/lib/detective-port.test.ts` ajoute les contrôles du port.
- Ajouts : la comparaison avant/après montre le chiffre qui change et la **trace de sa cause** (par exemple «−1 place réservée : R-0412 comptée deux fois, ligne L06 retirée»), et chaque décision a une **ligne d'audit exportable** en CSV (qui, quand, quoi, pourquoi, effet) : `src/lib/detective-audit.ts`.
- Sans serveur `/api/site`, les réservations restent dans le navigateur, et la page ne relance plus de requête toutes les 3 s.

Rendu du défi : [data-detective-rendu.pdf](data-detective-rendu.pdf). Captures d'origine (site vallomar) : [screenshots/](screenshots/).

---

*Section «Data Detective» du README d'origine, recopiée sans modification :*

## Data Detective : « Peut-on faire confiance à ce résultat ? »

### Où trouver le contrôle

**Réservations → « Les inventions de 2030, samedi 14:00 » → bouton « Vérifier ce résultat »**
(ou le lien « Mode démo jury » sur l’accueil, ou directement `/reservations/S-2030-SAM-14/verifier`).

### Le résultat vérifié

Le nombre de **places libres** d’un créneau de visite guidée, affiché sur la page Réservations (et sur la page Visites guidées).

- **Règle :** `places libres = capacité − somme des places réservées`
- **Données sources :** la table des réservations du créneau (ligne, référence, visiteur, places, horodatage), affichée en entier dans le panneau.

### L’anomalie volontaire

Le créneau compte 10 réservations réelles pour **27 places**, sur une capacité de **40**. La réservation **R-0412** (Mariem, 1 place, 29/11/2026 14:31:07) a été **enregistrée deux fois** (lignes L04 et L06). Le calcul affiché compte donc 28 places et annonce **12 places libres au lieu de 13**.

Un second créneau (« Sahara vert, samedi 10:00 ») contient une **valeur manquante** (R-0609 sans nombre de places, comptée 0) : le contrôle estime au moins 1 place, soit **13 → 12** (estimation signalée comme telle).

### Comment rejouer le cas

1. Ouvrir le contrôle (chemin ci-dessus) : le panneau affiche « 12 places libres » et le badge « Anomalie détectée, non vérifiée ».
2. **① D’où vient ce chiffre ?** : règle de calcul, `40 − 28 = 12`, table des réservations ; les lignes L04 et L06 sont surlignées **et** libellées (« Original (gardé) », « Doublon de L04 : à retirer »).
3. **② Rejouer le cas** : le contrôle s’exécute pas à pas (résultat initial → détection → recalcul → estimation) et affiche **Avant 12 / Après correction 13 / écart +1**, avec la phrase d’explication.
4. **③ Votre décision** : « Accepter la correction » ou « Laisser à vérifier », avec un **motif obligatoire** et un pseudonyme facultatif.
5. **④ Journal des décisions** : identifiant, statut (Corrigé / À vérifier), date, auteur, motif, valeurs avant/après. La décision reste visible **après rechargement** et sur la carte du créneau (badge + motif).
6. **Réinitialiser la démo** remet les données d’origine et vide le journal, pour rejouer autant de fois que nécessaire.

### Conception

- `src/lib/detective.ts` : fonctions **pures** et déterministes (aucune IA) :
  - `computeFree(capacity, reservations)` : le calcul tel qu’affiché (une valeur manquante compte 0) ;
  - `detectAnomalies(reservations, capacity)` : doublons (même référence ; ou même visiteur + même horodatage + mêmes places sous deux références = doublon *probable*), valeurs manquantes, valeurs incohérentes (≤ 0, non entières, > capacité) ;
  - `applyCorrections()` et `runCheck()` : résultat initial, anomalies, jeu corrigé et résultat estimé.
- Les données brutes ne sont **jamais modifiées** : la correction acceptée est appliquée par-dessus, et la décision est rattachée à l’ensemble exact d’anomalies détectées. Les phrases d’explication sont **générées à partir des données** : si un visiteur réserve sur le créneau, tous les chiffres restent justes.
- Persistance : les décisions Data Detective restent dans le navigateur (`localStorage`, clé `musee-2046:v1`). Les nouvelles réservations sont partagées avec le serveur (voir « Serveur MCP »), avec un repli local si le serveur ne répond pas.

### Tests

```bash
npm test
```

`src/lib/detective.test.ts` (Vitest), 10 tests : cas normal, valeur manquante comptée 0, créneau démo **12 → 13** (27 réservées sur 40), détection exacte de R-0412 (L04/L06), **rejeu répété** identique et sans effet de bord, idempotence de la correction, valeur manquante (13 → 12 estimé), valeurs incohérentes, doublon probable, réservation ajoutée par un visiteur (9 → 10).
