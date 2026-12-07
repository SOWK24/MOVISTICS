# MOVISTICS

**Your watching universe.** A cinematic personal tracker for films, series and anime.

## Stack

- React + TypeScript
- Vite
- Custom CSS design system and page transitions
- PWA manifest + service worker
- Lucide icons

## Run locally

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
npm run preview
```

## Current foundation

- Dark cinematic interface with responsive mobile-first layout
- Five primary sections: Home, Explore, Collection, Statistics and Rankings
- Horizontal touch navigation between the primary sections
- Reusable poster cards and a detail sheet
- Local demo collection interactions
- PWA manifest, app icon and basic offline app-shell caching

## Important

The catalogue, ratings, viewing history and statistics currently contain demonstration data. No external catalogue API or account database is connected yet. TMDB and AniList integrations, Supabase persistence, real watch-time calculations and a fully populated Top 50 are planned for later milestones.
