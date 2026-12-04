Nous avons ajouté au musée des réussites (2006-2046) un guide qui répond aux questions des visiteurs même sans Internet. On peut lui demander quelles œuvres parlent d'un sujet, quoi voir en 20 minutes ou comment réserver une visite guidée, en français, en anglais ou en arabe. Une première version du vocabulaire hassaniya est aussi prise en compte, elle reste limitée.

Pour rester léger, nous n'avons pas utilisé de gros modèle. Le guide cherche dans une petite base locale (environ 34 Ko compressés) construite à partir des données du musée, puis compose une réponse avec les œuvres citées comme sources. Quand il n'est pas sûr, il le dit et propose les œuvres les plus proches au lieu d'inventer. Les questions restent sur l'appareil de l'utilisateur.

Après une première visite en ligne, l'application fonctionne sans connexion (PWA et service worker). Sur nos tests, la réponse prend 0,4 ms en médiane (4,2 ms au 95e centile) avec un processeur ralenti 4 fois, le code du guide pèse 12,6 Ko compressé et aucune donnée n'est échangée pendant les questions, en ligne comme hors ligne. Sur 30 questions de test en trois langues, la bonne œuvre arrive en tête 29 fois et dans les trois premières 30 fois. Les mesures et les limites sont détaillées dans la fiche technique.

Pour tester : ouvrir /assistant, attendre « Prêt hors ligne », couper le réseau, recharger et poser une question. Les étapes complètes sont dans le README.

Démo en ligne : https://musee-reussites-2046.vercel.app/assistant
Code et README : https://github.com/vallomar/musee-reussites-2046
Vidéo (3 min) : [lien YouTube non répertorié]
