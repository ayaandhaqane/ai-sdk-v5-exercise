import { tool } from "ai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

type OmdbResponse = {
  Response: "True" | "False";
  Error?: string;
  imdbID?: string;
  Title?: string;
  Year?: string;
  Rated?: string;
  Runtime?: string;
  Genre?: string;
  Director?: string;
  Actors?: string;
  Plot?: string;
  Poster?: string;
  imdbRating?: string;
  Search?: Array<{ imdbID: string; Title: string; Year: string; Poster: string; Type: string }>;
};

const OMDB_BASE = "https://www.omdbapi.com/";

async function fetchOmdb(params: Record<string, string>): Promise<OmdbResponse> {
  const key = process.env.OMDB_API_KEY;
  if (!key) throw new Error("OMDB_API_KEY is not set. Add it to .env.");
  const url = new URL(OMDB_BASE);
  url.searchParams.set("apikey", key);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`OMDb HTTP ${res.status}`);
  return (await res.json()) as OmdbResponse;
}

export const searchMovieOmdb = tool({
  description:
    "Look up a movie on OMDb by title (and optional year). Returns plot, cast, ratings, poster, runtime. Results are cached locally.",
  inputSchema: z.object({
    title: z.string().min(1).describe("Movie title - partial titles work"),
    year: z.string().optional().describe("Release year, e.g. '2010'"),
  }),
  execute: async ({ title, year }) => {
    try {
      const cached = await prisma.cachedMovie.findFirst({
        where: { title: { contains: title }, ...(year && { year }) },
      });
      if (cached) {
        return { source: "cache", movie: cached };
      }

      const data = await fetchOmdb({ t: title, ...(year && { y: year }), plot: "full" });
      if (data.Response === "False") {
        return { source: "omdb", found: false, error: data.Error ?? "Movie not found" };
      }

      const saved = await prisma.cachedMovie.upsert({
        where: { imdbId: data.imdbID! },
        update: {},
        create: {
          imdbId: data.imdbID!,
          title: data.Title ?? title,
          year: data.Year ?? year ?? "",
          rated: data.Rated,
          runtime: data.Runtime,
          genre: data.Genre,
          director: data.Director,
          actors: data.Actors,
          plot: data.Plot,
          poster: data.Poster,
          imdbRating: data.imdbRating,
        },
      });
      return { source: "omdb", found: true, movie: saved };
    } catch (err) {
      const fallback = await prisma.cachedMovie.findFirst({
        where: { title: { contains: title } },
      });
      if (fallback) return { source: "cache-fallback", movie: fallback, warning: "Live API failed, served from cache." };
      return {
        source: "error",
        found: false,
        error: err instanceof Error ? err.message : "Unknown OMDb error",
      };
    }
  },
});

export const searchMoviesByKeywordOmdb = tool({
  description: "Search OMDb for movies matching a keyword. Returns a list of partial matches with poster + year.",
  inputSchema: z.object({
    keyword: z.string().min(1),
    page: z.number().int().min(1).max(10).default(1),
  }),
  execute: async ({ keyword, page }) => {
    try {
      const data = await fetchOmdb({ s: keyword, page: String(page) });
      if (data.Response === "False" || !data.Search) {
        return { found: false, error: data.Error ?? "No matches", results: [] };
      }
      return { found: true, count: data.Search.length, results: data.Search };
    } catch (err) {
      return { found: false, error: err instanceof Error ? err.message : "Unknown OMDb error", results: [] };
    }
  },
});
