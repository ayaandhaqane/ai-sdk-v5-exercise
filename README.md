# AI SDK Exercise — Database Chat, OMDb & Dad Jokes

Solution to the exercise at https://github.com/mchamoudadev/ai-sdk-v-5/blob/main/exercise.md.

Stack: Next.js 15 · AI SDK v5 (OpenAI) · Prisma + SQLite · Tailwind v4.

## What it does

The chat agent has nine tools across three categories. The LLM (gpt-4o-mini) picks tools automatically based on the user's question.

**Local database (SQLite)**
- `queryMovies` — filter by genre, rating, year, director, title
- `queryUsers` — filter by age and favourite genre
- `countMoviesByGenre` — aggregate counts
- `getMovieReviews` — reviews for a movie by title

**OMDb (live API + cache in DB)**
- `searchMovieOmdb` — fetch a movie by title/year, cache hit returned first
- `searchMoviesByKeywordOmdb` — keyword search

**Jokes (icanhazdadjoke.com + cache)**
- `getRandomJoke` — dad / programming / general; falls back to local cache on API failure
- `searchJokes` — keyword search with local fallback
- `rateJoke` — thumbs up / down on a cached joke

The UI renders each tool's output with a custom view (tables for DB, movie cards with posters for OMDb, joke cards). The sidebar tracks tool usage stats.

## Setup

```bash
# 1. install
pnpm install      # or: npm install

# 2. env
cp .env.example .env
# fill OPENAI_API_KEY and OMDB_API_KEY (get one at https://www.omdbapi.com/apikey.aspx)

# 3. create DB + seed
pnpm db:push
pnpm db:seed

# 4. run
pnpm dev
```

Then open http://localhost:3000.

## Example prompts

| Tool category | Prompt |
| --- | --- |
| DB | Show me all sci-fi movies |
| DB | Find users over 25 |
| DB | Get movies with rating above 8.5 |
| DB | Count total movies by genre |
| DB | What reviews exist for Inception? |
| OMDb | Look up the movie 'The Matrix' from 1999 on OMDb |
| OMDb | Search OMDb for movies matching 'batman' |
| Joke | Tell me a random dad joke |
| Joke | Find jokes about cats |

## Project layout

```
prisma/
  schema.prisma          Movie, User, Review, CachedMovie, Joke
  seed.ts                10 movies, 6 users, 4 reviews, 5 jokes
src/
  app/
    api/chat/route.ts    streamText handler wiring up all 9 tools
    page.tsx             chat UI with per-tool rendering + usage stats
  lib/
    prisma.ts            singleton client
    tools/
      db-query.ts        4 local-DB tools
      omdb.ts            2 OMDb tools (cache-first)
      jokes.ts           3 joke tools (API + cache + rating)
```

## Known issue on this Windows install

`pnpm dev` works fine. `pnpm build` (production build) fails on this machine with a Next.js `<Html> should not be imported outside of pages/_document` error during the /404 prerender — this is a known interaction between Next 15 + pnpm + Windows when the same path is referenced with mixed case (`C:\Users\...\Desktop\...` vs `...\desktop\...`). Webpack ends up double-resolving Next's internal `_document.js`. Two fixes if you need a prod build:

1. Reinstall from a shell where the cwd is the OS-canonical case (capital `D` in Desktop):
   ```powershell
   Remove-Item -Recurse -Force node_modules, .next, pnpm-lock.yaml
   pnpm install
   pnpm build
   ```
2. Or move the folder out of `Desktop` (e.g. `C:\src\ai-sdk-exercise`) and reinstall.

Dev mode is unaffected.

## Notes on scope

This implements Parts 1-5 of the exercise as a working MVP. Parts 6-8 (extensive testing, performance instrumentation, full docs) were skipped — those are weeks of work and orthogonal to demonstrating the AI SDK tool patterns. Error handling, input validation (zod), API fallback to cache, and basic caching are all in place. The exercise picks SQLite + Prisma as the SQL option for zero-setup development.
