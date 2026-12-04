# Mesures de l'assistant hors ligne (Frugal AI)

Générées par `node scripts/assistant-measure.mjs` (porté de vallomar) le 2026-12-04 01:03 UTC. Données brutes : `docs/assistant/measurements.json`. Les mesures d'origine de vallomar, sur leurs données, sont gardées dans `docs/assistant/vallomar/`.

## Environnement de test
- Machine : 13th Gen Intel(R) Core(TM) i7-1355U · 12 cœurs logiques · 16095.1 Mo RAM (win32 10.0.26200 x64)
- Navigateur : chromium 159.0.8154.6 (headless), Node v22.14.0
- Processeur ralenti **4×** (DevTools Protocol), chargement à froid en **Slow 3G (latence 2 000 ms, 400 kbit/s)**, puis réseau **coupé**
- Cible : http://localhost:4174

## Résumé
| Mesure | Valeur |
|---|---|
| Code du guide (JS, gzip) | **17.3 Ko** (2633bi876g9ej.js, 1mofjp1y4hakx.js) |
| Base de connaissances | **29.1 Ko gzip** (112.7 Ko brut) |
| Précache hors ligne total | 27 fichiers, 964.2 Ko brut, ≈ 964.2 Ko transférés (gzip + polices) |
| Modèle optionnel | 0 Mo (non livré) |
| Temps de réponse (calcul, CPU 4×) | médiane **2.3 ms**, p95 **7.2 ms** (150 essais sur 30 questions) |
| Premier passage (moteur « froid ») | médiane 3.2 ms, p95 11.9 ms |
| Lecture JSON + indexation de la base (CPU 4×) | 156.4 ms (téléchargement Slow 3G compris : 2832.8 ms) |
| Première réponse après chargement à froid (Slow 3G, CPU 4×) | 15.5 s (295.4 Ko transférés) |
| « Prêt hors ligne » après chargement à froid | 15.6 s (page : 295.4 Ko ; le précache du service worker, ≈ 964.2 Ko, n’est pas compté ni ralenti par l’émulation) |
| Première réponse après rechargement **hors ligne** | 1.46 s |
| Réseau pour 10 questions **en ligne** | **0 octet(s)** |
| Réseau pour 10 questions **hors ligne** | **0 octet(s)** |
| Même usage avec un LLM hébergé | ≈ 40 à 120 Ko, et impossible sans réseau (**estimation**, non mesurée) |
| Mémoire (tas JS de toute la page) | 7.54 Mo après chargement, 7.05 Mo après 150 questions |
| Qualité : hit@1 / hit@3 | **29/30** / **30/30** |
| Langue de réponse correcte | 30/30 |
| Questions hors sujet signalées « confiance faible » | **5/5** |
| Jeu de contrôle (écrit après réglage, non utilisé pour régler) : hit@1 / hit@3 | 10/10 / 10/10 (langue 9/10) |

## Tableau de test (30 questions)
| Langue | Question | Source attendue | Top 3 obtenu | hit@1 | hit@3 | Confiance |
|---|---|---|---|---|---|---|
| fr | Quelles œuvres parlent de l'eau potable ? | `oeuvre:droit-eau` | `oeuvre:droit-eau`, `salle:humain`, `oeuvre:curiosity` | ✓ | ✓ | high |
| fr | Que visiter en 20 minutes ? | `visite:salle-sante` ou `visite:salle-espace` ou `visite:salle-climat` ou `visite:salle-savoir` ou `visite:salle-humain` | `visite:salle-humain` | ✓ | ✓ | high |
| fr | Où réserver une visite guidée ? | `faq-reserver` | `faq-reserver`, `visite:le-chemin`, `visite:salle-sante` | ✓ | ✓ | high |
| fr | Qui a inventé les ciseaux génétiques ? | `oeuvre:crispr` | `oeuvre:crispr` | ✓ | ✓ | high |
| fr | Un robot qui roule sur Mars | `oeuvre:curiosity` | `oeuvre:curiosity` | ✓ | ✓ | high |
| fr | vacin contre le paludisme | `oeuvre:vaccin-paludisme` | `oeuvre:vaccin-paludisme`, `salle:sante`, `visite:salle-sante` | ✓ | ✓ | high |
| fr | Comment vérifier le nombre de places libres ? | `faq-verifier` | `faq-verifier` | ✓ | ✓ | high |
| fr | Quelle œuvre parle de l'école des filles ? | `oeuvre:malala` | `oeuvre:malala`, `salle:humain`, `visite:salle-humain` | ✓ | ✓ | high |
| fr | Les œuvres sont-elles vraies ou imaginées ? | `faq-fiction` | `faq-fiction`, `oeuvre:sahel-reverdi`, `oeuvre:pas-sur-mars` | ✓ | ✓ | high |
| fr | la couche d'ozone | `oeuvre:couche-ozone` | `oeuvre:couche-ozone`, `salle:climat`, `visite:salle-climat` | ✓ | ✓ | high |
| en | Which exhibits are about drinking water? | `oeuvre:droit-eau` | `oeuvre:droit-eau`, `salle:humain` | ✓ | ✓ | high |
| en | What can I see in 20 minutes? | `visite:salle-sante` ou `visite:salle-espace` ou `visite:salle-climat` ou `visite:salle-savoir` ou `visite:salle-humain` | `visite:salle-humain` | ✓ | ✓ | high |
| en | How do I book a guided tour? | `faq-reserver` | `faq-reserver`, `visite:le-chemin`, `visite:salle-sante` | ✓ | ✓ | high |
| en | Who won the Nobel Peace Prize for microcredit? | `oeuvre:microcredit` | `oeuvre:microcredit`, `oeuvre:malala` | ✓ | ✓ | high |
| en | Is there anything about a black hole? | `oeuvre:trou-noir` | `oeuvre:trou-noir`, `oeuvre:ondes-gravitationnelles`, `salle:espace` | ✓ | ✓ | high |
| en | telescope that photographs the first galaxies | `oeuvre:james-webb` | `oeuvre:trou-noir`, `oeuvre:james-webb` | ✗ | ✓ | high |
| en | vaccines made during the Covid pandemic | `oeuvre:vaccins-arn` | `oeuvre:vaccins-arn`, `oeuvre:vaccin-hpv` | ✓ | ✓ | medium |
| en | Does the guide work offline? | `faq-hors-ligne` | `faq-hors-ligne` | ✓ | ✓ | high |
| en | Is there an exhibit about cheap solar electricity? | `oeuvre:solaire-abordable` | `oeuvre:solaire-abordable`, `oeuvre:fusion-ignition` | ✓ | ✓ | high |
| en | Which exhibits imagine the end of hunger? | `oeuvre:faim-zero` | `oeuvre:faim-zero`, `oeuvre:objectifs-2030`, `faq-fiction` | ✓ | ✓ | high |
| ar | ما المعروضات التي تتحدث عن ماء الشرب؟ | `oeuvre:droit-eau` | `oeuvre:droit-eau` | ✓ | ✓ | high |
| ar | ماذا أزور في 20 دقيقة؟ | `visite:salle-sante` ou `visite:salle-espace` ou `visite:salle-climat` ou `visite:salle-savoir` ou `visite:salle-humain` | `visite:salle-humain` | ✓ | ✓ | high |
| ar | كيف أحجز جولة مصحوبة؟ | `faq-reserver` | `faq-reserver`, `visite:le-chemin`, `visite:salle-sante` | ✓ | ✓ | high |
| ar | لقاح ضد الملاريا | `oeuvre:vaccin-paludisme` | `oeuvre:vaccin-paludisme`, `oeuvre:vaccin-hpv`, `oeuvre:paludisme-recul` | ✓ | ✓ | high |
| ar | أول صورة لثقب أسود | `oeuvre:trou-noir` | `oeuvre:trou-noir` | ✓ | ✓ | high |
| ar | السور الأخضر والتصحر | `oeuvre:grande-muraille-verte` | `oeuvre:grande-muraille-verte`, `oeuvre:sahel-reverdi`, `salle:climat` | ✓ | ✓ | high |
| ar | طبقة الأوزون | `oeuvre:couche-ozone` | `oeuvre:couche-ozone` | ✓ | ✓ | high |
| ar | تعليم البنات | `oeuvre:malala` | `oeuvre:malala` | ✓ | ✓ | high |
| ar | هل يعمل المرشد دون إنترنت؟ | `faq-hors-ligne` | `faq-hors-ligne` | ✓ | ✓ | high |
| ar | أمان | `oeuvre:droit-eau` | `oeuvre:droit-eau`, `salle:humain`, `oeuvre:curiosity` | ✓ | ✓ | medium |

### Hors sujet (doivent être signalées « confiance faible »)
| Langue | Question | Confiance | Sources proches proposées |
|---|---|---|---|
| fr | Quel temps fera-t-il demain à Rosso ? | low | oeuvre:paludisme-recul, oeuvre:james-webb, oeuvre:grande-muraille-verte |
| fr | Donne-moi la recette du thiéboudienne | low | oeuvre:accord-paris, oeuvre:boson-higgs, oeuvre:fusion-ignition |
| en | Who won the football world cup in 2022? | low | oeuvre:fusion-ignition, oeuvre:moitie-connectee, oeuvre:accord-paris |
| en | What is the price of bitcoin today? | low | oeuvre:alphafold, oeuvre:sahel-reverdi, oeuvre:microcredit |
| ar | ما هي عاصمة اليابان؟ | low | oeuvre:droit-eau, faq-reserver, oeuvre:crispr |

### Jeu de contrôle (10 questions écrites après le réglage)
| Langue | Question | Source attendue | Top 3 obtenu | hit@1 | hit@3 | Confiance |
|---|---|---|---|---|---|---|
| fr | Y a-t-il quelque chose sur Einstein ? | `oeuvre:ondes-gravitationnelles` | `oeuvre:ondes-gravitationnelles` | ✓ | ✓ | high |
| fr | Une œuvre sur le réchauffement climatique ? | `oeuvre:accord-paris` ou `salle:climat` | `oeuvre:accord-paris`, `salle:climat`, `visite:salle-climat` | ✓ | ✓ | high |
| fr | Comment on a trouvé la forme des protéines ? | `oeuvre:alphafold` | `oeuvre:alphafold`, `salle:savoir`, `visite:salle-savoir` | ✓ | ✓ | high |
| fr | Des petits prêts pour les femmes | `oeuvre:microcredit` | `oeuvre:microcredit` | ✓ | ✓ | high |
| en | When did half the world get online? | `oeuvre:moitie-connectee` | `oeuvre:moitie-connectee` | ✓ | ✓ | high |
| en | nuclear fusion experiment | `oeuvre:fusion-ignition` | `oeuvre:fusion-ignition`, `oeuvre:ondes-gravitationnelles`, `salle:savoir` | ✓ | ✓ | low |
| en | Is there anything about learning in your mother tongue? | `oeuvre:savoir-langues` | `oeuvre:savoir-langues` | ✓ | ✓ | high |
| ar | جائزة نوبل للسلام | `oeuvre:microcredit` ou `oeuvre:malala` | `oeuvre:microcredit`, `oeuvre:malala`, `oeuvre:crispr` | ✓ | ✓ | high |
| ar | اكتشاف بوزون هيغز | `oeuvre:boson-higgs` | `oeuvre:boson-higgs` | ✓ | ✓ | high |
| ar | اتفاق باريس للمناخ | `oeuvre:accord-paris` | `oeuvre:accord-paris` | ✓ | ✓ | high |

## Limites de ces mesures
- Une seule machine, Chromium headless ; le ralentissement CPU 4× approxime un téléphone d’entrée de gamme, il ne le remplace pas.
- Les temps de calcul excluent l’affichage React ; les temps « à froid » incluent la saisie automatique.
- La mémoire mesurée est celle de toute la page (pas du guide seul).
- Les téléchargements du service worker (précache) ne passent pas par l’émulation Slow 3G de la page : le temps « Prêt hors ligne » est donc optimiste. En théorie, ≈ 964.2 Ko à 400 kbit/s demandent environ 19 s de plus.
- La comparaison avec un LLM hébergé est une estimation d’ordre de grandeur, pas une mesure.
- Le jeu de test a été écrit par l’équipe : il peut être biaisé vers le vocabulaire du musée.
