import { tool } from "ai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const HEADERS = { Accept: "application/json", "User-Agent": "ai-sdk-exercise (github.com/local)" };

type IcanHazJoke = { id: string; joke: string; status: number };
type IcanHazSearch = {
  results: Array<{ id: string; joke: string }>;
  total_jokes: number;
  status: number;
};

export const getRandomJoke = tool({
  description: "Fetch a random dad joke from icanhazdadjoke.com. Falls back to local cache if API fails. Caches new jokes.",
  inputSchema: z.object({
    category: z.enum(["dad", "programming", "general"]).default("dad"),
  }),
  execute: async ({ category }) => {
    try {
      if (category !== "dad") {
        const local = await prisma.joke.findMany({ where: { category } });
        if (local.length > 0) {
          const pick = local[Math.floor(Math.random() * local.length)];
          return { source: "local", joke: pick };
        }
      }

      const res = await fetch("https://icanhazdadjoke.com/", {
        headers: HEADERS,
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) throw new Error(`icanhazdadjoke HTTP ${res.status}`);
      const data = (await res.json()) as IcanHazJoke;

      const saved = await prisma.joke.upsert({
        where: { externalId: data.id },
        update: {},
        create: { externalId: data.id, joke: data.joke, category: "dad" },
      });
      return { source: "api", joke: saved };
    } catch (err) {
      const local = await prisma.joke.findMany({ where: { category } });
      if (local.length === 0) {
        return {
          source: "error",
          error: err instanceof Error ? err.message : "Joke API failed and no local jokes available",
        };
      }
      const pick = local[Math.floor(Math.random() * local.length)];
      return { source: "local-fallback", joke: pick, warning: "Live API failed, served from local cache." };
    }
  },
});

export const searchJokes = tool({
  description: "Search for jokes by keyword. Hits icanhazdadjoke API then falls back to local cache.",
  inputSchema: z.object({
    keyword: z.string().min(1),
    limit: z.number().int().min(1).max(20).default(5),
  }),
  execute: async ({ keyword, limit }) => {
    try {
      const url = new URL("https://icanhazdadjoke.com/search");
      url.searchParams.set("term", keyword);
      url.searchParams.set("limit", String(limit));
      const res = await fetch(url.toString(), { headers: HEADERS, signal: AbortSignal.timeout(8_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as IcanHazSearch;
      const results = data.results.slice(0, limit);
      return { source: "api", count: results.length, jokes: results };
    } catch (err) {
      const local = await prisma.joke.findMany({
        where: { joke: { contains: keyword } },
        take: limit,
      });
      return {
        source: "local-fallback",
        count: local.length,
        jokes: local.map((j) => ({ id: j.externalId ?? String(j.id), joke: j.joke })),
        warning: err instanceof Error ? err.message : "API failed, searched local cache.",
      };
    }
  },
});

export const rateJoke = tool({
  description: "Record a thumbs up or down on a joke by its ID (local or external).",
  inputSchema: z.object({
    jokeId: z.string().describe("Either the external id from icanhazdadjoke or the local DB id as a string"),
    vote: z.enum(["up", "down"]),
  }),
  execute: async ({ jokeId, vote }) => {
    try {
      const numeric = Number(jokeId);
      const where = Number.isFinite(numeric) ? { id: numeric } : { externalId: jokeId };
      const existing = await prisma.joke.findFirst({ where });
      if (!existing) {
        return { ok: false, error: `Joke ${jokeId} not in local cache. Fetch it first.` };
      }
      const updated = await prisma.joke.update({
        where: { id: existing.id },
        data: vote === "up" ? { thumbsUp: { increment: 1 } } : { thumbsDown: { increment: 1 } },
      });
      return { ok: true, joke: updated };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Rating failed" };
    }
  },
});
