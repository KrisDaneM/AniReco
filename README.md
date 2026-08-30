# AniReco

**Find your next obsession.** AniReco is a responsive, frontend-only anime discovery and recommendation experience powered by live [AniList](https://anilist.co) data.

## Features

- Live trending, search, filtered discovery, characters, staff, and recommendation data
- Mood browsing, deterministic Anime Match scores, and live side-by-side anime comparisons
- Comparisons, favorites, recently explored titles, supported trailers, and responsive navigation
- Keyboard search, loading states, image fallbacks, and reduced-motion support

## Stack

React, Vite, JavaScript, React Router, Lucide React, native `fetch`, CSS, and `localStorage`. Metadata and artwork come from the public AniList GraphQL API; AniReco is not affiliated with AniList.

## Development

```bash
npm install
npm run dev
npm run lint
npm run build
```

The included `vercel.json` provides an SPA rewrite for direct route refreshes. Public anime data comes from AniList; the optional AniReco Assistant uses a server-only Groq key.

## AniReco Assistant

Copy `.env.example` to `.env.local`, then add your Groq key. Never use a `VITE_` prefix:

```env
GROQ_API_KEY=gsk_your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-120b
```

`npm run dev` serves both Vite and the local `/api/chat` middleware. On Vercel, add `GROQ_API_KEY` (and optionally `GROQ_MODEL`) in Project Settings → Environment Variables, then redeploy. The production endpoint is the Vercel function at `api/chat.js`; the key is never included in the browser bundle.
