import { tool } from "ai";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const queryMovies = tool({
  description:
    "Query the local movies database with structured filters. Use for questions like 'show me all sci-fi movies' or 'movies with rating above 8.5'.",
  inputSchema: z.object({
    genre: z.string().optional().describe("Genre name, e.g. 'Sci-Fi', 'Action', 'Drama'"),
    minRating: z.number().min(0).max(10).optional().describe("Minimum movie rating (0-10)"),
    maxRating: z.number().min(0).max(10).optional().describe("Maximum movie rating (0-10)"),
    minYear: z.number().int().optional().describe("Earliest release year"),
    maxYear: z.number().int().optional().describe("Latest release year"),
    director: z.string().optional().describe("Director name (partial match allowed)"),
    titleContains: z.string().optional().describe("Substring of the title to match"),
    limit: z.number().int().min(1).max(50).default(10),
  }),
  execute: async (input) => {
    try {
      const movies = await prisma.movie.findMany({
        where: {
          ...(input.genre && { genre: { equals: input.genre } }),
          ...(input.director && { director: { contains: input.director } }),
          ...(input.titleContains && { title: { contains: input.titleContains } }),
          rating: {
            ...(input.minRating !== undefined && { gte: input.minRating }),
            ...(input.maxRating !== undefined && { lte: input.maxRating }),
          },
          year: {
            ...(input.minYear !== undefined && { gte: input.minYear }),
            ...(input.maxYear !== undefined && { lte: input.maxYear }),
          },
        },
        orderBy: { rating: "desc" },
        take: input.limit,
      });
      return { count: movies.length, movies };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Database query failed", count: 0, movies: [] };
    }
  },
});

export const queryUsers = tool({
  description:
    "Query the local users database. Use for 'find users over 25' or 'users who like sci-fi'.",
  inputSchema: z.object({
    minAge: z.number().int().optional(),
    maxAge: z.number().int().optional(),
    favoriteGenre: z.string().optional(),
    limit: z.number().int().min(1).max(50).default(10),
  }),
  execute: async (input) => {
    try {
      const users = await prisma.user.findMany({
        where: {
          age: {
            ...(input.minAge !== undefined && { gte: input.minAge }),
            ...(input.maxAge !== undefined && { lte: input.maxAge }),
          },
          ...(input.favoriteGenre && { favoriteGenre: input.favoriteGenre }),
        },
        take: input.limit,
        orderBy: { age: "asc" },
      });
      return { count: users.length, users };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Database query failed", count: 0, users: [] };
    }
  },
});

export const countMoviesByGenre = tool({
  description: "Count how many movies the local DB has per genre. Use for 'count total movies by genre'.",
  inputSchema: z.object({}),
  execute: async () => {
    try {
      const grouped = await prisma.movie.groupBy({
        by: ["genre"],
        _count: { _all: true },
        orderBy: { _count: { genre: "desc" } },
      });
      return {
        totalGenres: grouped.length,
        byGenre: grouped.map((g) => ({ genre: g.genre, count: g._count._all })),
      };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Database query failed", totalGenres: 0, byGenre: [] };
    }
  },
});

export const getMovieReviews = tool({
  description: "Fetch reviews for a movie by title. Returns review text, rating, and reviewer name.",
  inputSchema: z.object({
    movieTitle: z.string().describe("Exact or partial movie title"),
  }),
  execute: async ({ movieTitle }) => {
    try {
      const movie = await prisma.movie.findFirst({
        where: { title: { contains: movieTitle } },
        include: { reviews: { include: { user: true } } },
      });
      if (!movie) return { found: false, movieTitle, reviews: [] };
      return {
        found: true,
        movie: { id: movie.id, title: movie.title, year: movie.year },
        reviews: movie.reviews.map((r) => ({
          rating: r.rating,
          comment: r.comment,
          reviewer: r.user.name,
          date: r.date,
        })),
      };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Database query failed", found: false, reviews: [] };
    }
  },
});
