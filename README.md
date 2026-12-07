# MOVISTICS

**Your watching universe.** Ton espace personnel pour les films, séries et animés.

## Stack technique

- React 18 + TypeScript
- Vite 6
- Interface mobile-first et thème cinéma sombre
- PWA : manifest, icône et service worker
- Recherche catalogue : TMDB (films/séries) et AniList (animés)
- Calendrier des sorties à venir : films, séries et épisodes d'animés
- Collection locale persistée dans le navigateur

## Lancer le projet

```bash
npm install
npm run dev
```

Build de production :

```bash
npm run build
npm run preview
```

## Recherche catalogue

La recherche AniList fonctionne directement pour les animés.

Pour activer les recherches de films et séries via TMDB :

1. Créer une clé API v3 depuis son compte développeur TMDB.
2. Copier `.env.example` vers `.env.local`.
3. Renseigner `VITE_TMDB_API_KEY=ta_cle_api_v3`.
4. Redémarrer le serveur Vite.

Ne jamais renseigner un Read Access Token TMDB dans cette variable. Une variable préfixée par `VITE_` est intégrée au JavaScript livré au navigateur : la clé API v3 sera donc visible côté client. Pour une mise en production publique, il faudra idéalement faire passer les requêtes TMDB par un proxy serveur et stocker la clé dans une variable secrète côté serveur.

Les résultats trouvés peuvent être ajoutés à la collection. Les fiches récupérées et les identifiants de collection sont conservés localement sur l'appareil.

## État actuel

- Navigation entre Accueil, Explorer, Collection, Stats et Top
- Navigation horizontale par swipe sur mobile
- Recherche AniList active pour les animés
- Recherche TMDB prête à être activée avec une clé API
- Cache local des œuvres ajoutées à la collection
- Fiches détaillées alimentées par les métadonnées des catalogues
- Statistiques et classements encore en démonstration

## Prochaines étapes

- Connexion d'un backend et synchronisation multi-appareils
- Suivi des saisons et épisodes vus
- Calcul du temps de visionnage réel
- Notes et Top 50 personnalisés
- Proxy sécurisé pour les appels TMDB en production
