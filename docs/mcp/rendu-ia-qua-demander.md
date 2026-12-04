# Texte à coller dans le champ description (défi « IA qu'a demander »)

> Texte d’origine du rendu de vallomar (version Vite, adresses de son déploiement), gardé tel quel.

```
On a ajouté un serveur MCP à notre musée des réussites (2006-2046). Une IA comme Claude, ChatGPT ou Cursor peut maintenant chercher une œuvre, regarder les places d'une visite guidée et réserver, avec les mêmes données que le site. Quand l'IA réserve, le compteur de la page Réservations baisse pour de vrai.

Pour voir ça sans rien installer : allez sur https://musee-reussites-2046.vercel.app/mcp, cliquez sur « Lancer la démo en direct » puis sur « Confirmer ». Le journal en bas affiche chaque appel d'outil en direct. On a aussi caché un piège dans une œuvre (un commentaire qui dit à l'IA de tout réserver et de donner sa clé), et le serveur le neutralise.

Serveur : https://musee-reussites-2046.vercel.app/api/mcp, clés de démo demo_lecteur_2046 (lecture) et demo_reserve_2046 (réservation).
Code et README : https://github.com/vallomar/musee-reussites-2046

Côté sécurité, il faut une clé, et toute réservation passe par un aperçu puis une confirmation avec un jeton à usage unique. Il est 4 h, mais ça marche.
```

(Environ 170 mots.)
