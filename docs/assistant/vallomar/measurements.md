# Mesures du Guide du musée (Frugal AI)

Générées par `npm run measure` le 2026-12-03 20:44 UTC. Données brutes : `docs/measurements.json`.

## Environnement de test
- Machine : Intel(R) Xeon(R) Processor @ 2.30GHz · 2 cœurs logiques · 8023.7 Mo RAM (linux 6.18.44-fc-v1157 x64)
- Navigateur : chromium 158.0.8127.88 (headless), Node v22.23.5
- Processeur ralenti **4×** (DevTools Protocol), chargement à froid en **Slow 3G (latence 2 000 ms, 400 kbit/s)**, puis réseau **coupé**
- Cible : http://localhost:4174

## Résumé
| Mesure | Valeur |
|---|---|
| Code du guide (JS, gzip) | **12.6 Ko** (Assistant-BQTPFHoI.js, shield-check-CRmeDIMG.js) |
| Base de connaissances | **33.6 Ko gzip** (122.2 Ko brut) |
| Précache hors ligne total | 15 fichiers, 817 Ko brut, ≈ 430.6 Ko transférés (gzip + polices) |
| Modèle optionnel | 0 Mo (non livré) |
| Temps de réponse (calcul, CPU 4×) | médiane **0.4 ms**, p95 **4.2 ms** (150 essais sur 30 questions) |
| Premier passage (moteur « froid ») | médiane 2.1 ms, p95 8.2 ms |
| Lecture JSON + indexation de la base (CPU 4×) | 47.8 ms (téléchargement Slow 3G compris : 2786 ms) |
| Première réponse après chargement à froid (Slow 3G, CPU 4×) | 12.6 s (256.7 Ko transférés) |
| « Prêt hors ligne » après chargement à froid | 12.7 s (page : 256.7 Ko ; le précache du service worker, ≈ 430.6 Ko, n’est pas compté ni ralenti par l’émulation) |
| Première réponse après rechargement **hors ligne** | 0.80 s |
| Réseau pour 10 questions **en ligne** | **0 octet(s)** |
| Réseau pour 10 questions **hors ligne** | **0 octet(s)** |
| Même usage avec un LLM hébergé | ≈ 40 à 120 Ko, et impossible sans réseau (**estimation**, non mesurée) |
| Mémoire (tas JS de toute la page) | 7.02 Mo après chargement, 7.28 Mo après 150 questions |
| Qualité : hit@1 / hit@3 | **29/30** / **30/30** |
| Langue de réponse correcte | 30/30 |
| Questions hors sujet signalées « confiance faible » | **5/5** |
| Jeu de contrôle (écrit après réglage, non utilisé pour régler) : hit@1 / hit@3 | 8/10 / 10/10 (langue 10/10) |

## Tableau de test (30 questions)
| Langue | Question | Source attendue | Top 3 obtenu | hit@1 | hit@3 | Confiance |
|---|---|---|---|---|---|---|
| fr | Quelles œuvres parlent de l'eau potable ? | `oeuvre:dessalement-nouadhibou` ou `oeuvre:serres-brouillard` | `oeuvre:serres-brouillard`, `oeuvre:dessalement-nouadhibou`, `oeuvre:riz-sobre` | ✓ | ✓ | high |
| fr | Que visiter en 20 minutes ? | `oeuvre:muraille-verte` ou `visite:curiosites` | `oeuvre:muraille-verte`, `oeuvre:chinguetti-1`, `oeuvre:mille-langues` | ✓ | ✓ | high |
| fr | Où réserver une visite guidée ? | `faq-reserver` | `faq-reserver`, `visite:inventions-2030`, `visite:afrique-invente` | ✓ | ✓ | high |
| fr | Qui a inventé les ciseaux génétiques ? | `oeuvre:crispr` | `oeuvre:crispr` | ✓ | ✓ | high |
| fr | Un satellite construit par des étudiants mauritaniens | `oeuvre:chinguetti-1` | `oeuvre:chinguetti-1`, `salle:espace` | ✓ | ✓ | medium |
| fr | vacin imprimé dans un village | `oeuvre:vaccin-village` | `oeuvre:vaccin-village`, `salle:sante`, `visite:inventions-2030` | ✓ | ✓ | high |
| fr | Comment vérifier le nombre de places libres ? | `faq-verifier` | `faq-verifier` | ✓ | ✓ | high |
| fr | Quelles inventions aident les pêcheurs ? | `oeuvre:filet-nouadhibou` | `oeuvre:filet-nouadhibou`, `oeuvre:dessalement-nouadhibou`, `salle:alimentation` | ✓ | ✓ | high |
| fr | Les œuvres sont-elles vraies ou imaginées ? | `faq-fiction` | `faq-fiction` | ✓ | ✓ | high |
| fr | lait de chamelle | `oeuvre:lait-chamelle` | `oeuvre:lait-chamelle`, `salle:alimentation` | ✓ | ✓ | high |
| en | Which exhibits are about drinking water? | `oeuvre:dessalement-nouadhibou` ou `oeuvre:serres-brouillard` | `oeuvre:serres-brouillard`, `oeuvre:dessalement-nouadhibou`, `oeuvre:riz-sobre` | ✓ | ✓ | high |
| en | What can I see in 20 minutes? | `oeuvre:muraille-verte` ou `visite:curiosites` | `oeuvre:muraille-verte`, `oeuvre:chinguetti-1`, `oeuvre:mille-langues` | ✓ | ✓ | high |
| en | How do I book a guided tour? | `faq-reserver` | `faq-reserver`, `visite:inventions-2030`, `visite:afrique-invente` | ✓ | ✓ | high |
| en | Who invented mobile money by SMS? | `oeuvre:mpesa` | `oeuvre:mpesa` | ✓ | ✓ | high |
| en | Is there anything about the Moon? | `oeuvre:base-lunaire` | `oeuvre:base-lunaire`, `salle:espace` | ✓ | ✓ | high |
| en | telescope that photographs galaxies | `oeuvre:webb` | `oeuvre:webb` | ✓ | ✓ | high |
| en | exhibits about translation of African languages | `oeuvre:mille-langues` | `oeuvre:mille-langues` | ✓ | ✓ | high |
| en | Does the guide work offline? | `faq-hors-ligne` | `faq-hors-ligne` | ✓ | ✓ | high |
| en | solar energy in Mauritania | `oeuvre:toits-nouakchott` | `oeuvre:toits-nouakchott`, `oeuvre:dessalement-nouadhibou`, `salle:energie` | ✓ | ✓ | high |
| en | funny inventions for kids | `oeuvre:canard-pollution` ou `visite:curiosites` ou `salle:insolites` | `oeuvre:canard-pollution`, `oeuvre:chinguetti-1`, `visite:curiosites` | ✓ | ✓ | high |
| ar | ما المعروضات التي تتحدث عن ماء الشرب؟ | `oeuvre:dessalement-nouadhibou` ou `oeuvre:serres-brouillard` | `oeuvre:serres-brouillard`, `oeuvre:riz-sobre`, `oeuvre:dessalement-nouadhibou` | ✓ | ✓ | high |
| ar | ماذا أزور في 20 دقيقة؟ | `oeuvre:muraille-verte` ou `visite:curiosites` | `oeuvre:muraille-verte`, `oeuvre:chinguetti-1`, `oeuvre:mille-langues` | ✓ | ✓ | high |
| ar | كيف أحجز جولة مصحوبة؟ | `faq-reserver` | `faq-reserver`, `visite:inventions-2030`, `visite:afrique-invente` | ✓ | ✓ | high |
| ar | لقاح في القرية | `oeuvre:vaccin-village` | `oeuvre:vaccin-village`, `visite:inventions-2030`, `oeuvre:arnm` | ✓ | ✓ | high |
| ar | القمر الصناعي الذي صممه طلاب من نواكشوط | `oeuvre:chinguetti-1` | `oeuvre:chinguetti-1` | ✓ | ✓ | high |
| ar | السور الأخضر والتصحر | `oeuvre:muraille-verte` | `oeuvre:muraille-verte`, `visite:afrique-invente`, `salle:energie` | ✓ | ✓ | high |
| ar | حليب الإبل | `oeuvre:lait-chamelle` | `oeuvre:lait-chamelle` | ✓ | ✓ | high |
| ar | صيد السمك في نواذيبو | `oeuvre:filet-nouadhibou` | `oeuvre:filet-nouadhibou`, `oeuvre:dessalement-nouadhibou`, `salle:alimentation` | ✓ | ✓ | high |
| ar | هل يعمل المرشد دون إنترنت؟ | `faq-hors-ligne` | `faq-hors-ligne` | ✓ | ✓ | high |
| ar | أمان في الصحراء | `oeuvre:serres-brouillard` ou `oeuvre:dessalement-nouadhibou` | `oeuvre:riz-sobre`, `oeuvre:serres-brouillard`, `visite:afrique-invente` | ✗ | ✓ | high |

### Hors sujet (doivent être signalées « confiance faible »)
| Langue | Question | Confiance | Sources proches proposées |
|---|---|---|---|
| fr | Quel temps fera-t-il demain à Rosso ? | low | oeuvre:riz-sobre, oeuvre:velo-lessive, visite:curiosites |
| fr | Donne-moi la recette du thiéboudienne | low | oeuvre:dessalement-nouadhibou, faq-fiction, oeuvre:velo-lessive |
| en | Who won the football world cup in 2022? | low | oeuvre:alphago, oeuvre:webb, oeuvre:lait-chamelle |
| en | What is the price of bitcoin today? | low | oeuvre:vaccin-village, oeuvre:crispr, oeuvre:pansement |
| ar | ما هي عاصمة اليابان؟ | low | oeuvre:crispr, faq-reserver, salle:sante |

### Jeu de contrôle (10 questions écrites après le réglage)
| Langue | Question | Source attendue | Top 3 obtenu | hit@1 | hit@3 | Confiance |
|---|---|---|---|---|---|---|
| fr | Y a-t-il quelque chose sur les débris dans l'espace ? | `oeuvre:balai-orbital` | `oeuvre:balai-orbital` | ✓ | ✓ | high |
| fr | Une œuvre sur le réchauffement climatique ? | `oeuvre:accord-paris` ou `salle:energie` | `oeuvre:ciment-respire`, `oeuvre:accord-paris`, `salle:energie` | ✗ | ✓ | high |
| fr | Comment garder les légumes au frais sans électricité ? | `oeuvre:frigo-argile` | `oeuvre:serres-brouillard`, `oeuvre:frigo-argile` | ✗ | ✓ | high |
| fr | Je cherche une visite pour les familles | `visite:curiosites` | `visite:curiosites`, `faq-concierge`, `faq-musee` | ✓ | ✓ | high |
| en | Who discovered CRISPR? | `oeuvre:crispr` | `oeuvre:crispr`, `salle:sante` | ✓ | ✓ | medium |
| en | Something about plastic pollution in rivers | `oeuvre:canard-pollution` | `oeuvre:canard-pollution`, `oeuvre:velo-lessive` | ✓ | ✓ | high |
| en | Which exhibits are real and which are fiction? | `faq-fiction` | `faq-fiction` | ✓ | ✓ | high |
| ar | هل يوجد شيء عن المريخ؟ | `oeuvre:orge-mars` | `oeuvre:orge-mars`, `salle:espace`, `oeuvre:ciment-respire` | ✓ | ✓ | low |
| ar | الطاقة الشمسية في نواكشوط | `oeuvre:toits-nouakchott` | `oeuvre:toits-nouakchott`, `oeuvre:dessalement-nouadhibou`, `salle:energie` | ✓ | ✓ | high |
| ar | ما هي الجولات المصحوبة المتاحة؟ | `visite:inventions-2030` ou `visite:afrique-invente` ou `visite:curiosites` ou `faq-reserver` | `faq-reserver`, `faq-hors-ligne`, `faq-musee` | ✓ | ✓ | high |

## Limites de ces mesures
- Une seule machine, Chromium headless ; le ralentissement CPU 4× approxime un téléphone d’entrée de gamme, il ne le remplace pas.
- Les temps de calcul excluent l’affichage React ; les temps « à froid » incluent la saisie automatique.
- La mémoire mesurée est celle de toute la page (pas du guide seul).
- Les téléchargements du service worker (précache) ne passent pas par l’émulation Slow 3G de la page : le temps « Prêt hors ligne » est donc optimiste. En théorie, ≈ 430.6 Ko à 400 kbit/s demandent environ 9 s de plus.
- La comparaison avec un LLM hébergé est une estimation d’ordre de grandeur, pas une mesure.
- Le jeu de test a été écrit par l’équipe : il peut être biaisé vers le vocabulaire du musée.
