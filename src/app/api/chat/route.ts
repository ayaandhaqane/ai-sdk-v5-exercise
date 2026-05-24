import { openai } from "@ai-sdk/openai";
import { streamText, convertToModelMessages, stepCountIs, type UIMessage } from "ai";
import {
  queryMovies,
  queryUsers,
  countMoviesByGenre,
  getMovieReviews,
} from "@/lib/tools/db-query";
import { searchMovieOmdb, searchMoviesByKeywordOmdb } from "@/lib/tools/omdb";
import { getRandomJoke, searchJokes, rateJoke } from "@/lib/tools/jokes";

export const maxDuration = 30;

const SYSTEM_PROMPT = `You are a helpful assistant with three sets of tools:

1. Local database (SQLite) for our internal movie collection, users, and reviews.
   - Use queryMovies, queryUsers, countMoviesByGenre, getMovieReviews.

2. OMDb live API for any movie not in our local DB.
   - Use searchMovieOmdb for a specific title, searchMoviesByKeywordOmdb to browse.

3. Dad-joke tools backed by icanhazdadjoke.com plus local cache.
   - Use getRandomJoke, searchJokes, rateJoke.

Rules:
- Pick the right tool. Prefer local DB before hitting OMDb.
- After a tool returns, summarize the result in plain language for the user — don't just dump JSON.
- If a tool returns an error, apologize, explain in one sentence, and suggest the next step.`;

export async function POST(req: Request) {
  try {
    const { messages }: { messages: UIMessage[] } = await req.json();

    const result = streamText({
      model: openai("gpt-4o-mini"),
      system: SYSTEM_PROMPT,
      messages: convertToModelMessages(messages),
      stopWhen: stepCountIs(5),
      tools: {
        queryMovies,
        queryUsers,
        countMoviesByGenre,
        getMovieReviews,
        searchMovieOmdb,
        searchMoviesByKeywordOmdb,
        getRandomJoke,
        searchJokes,
        rateJoke,
      },
    });

    return result.toUIMessageStreamResponse();
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { "content-type": "application/json" } }
    );
  }
}
