"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useMemo, useState } from "react";

const EXAMPLES = [
  { label: "DB", text: "Show me all sci-fi movies" },
  { label: "DB", text: "Find users over 25" },
  { label: "DB", text: "Get movies with rating above 8.5" },
  { label: "DB", text: "Count total movies by genre" },
  { label: "DB", text: "What reviews exist for Inception?" },
  { label: "OMDb", text: "Look up the movie 'The Matrix' from 1999 on OMDb" },
  { label: "OMDb", text: "Search OMDb for movies matching 'batman'" },
  { label: "Joke", text: "Tell me a random dad joke" },
  { label: "Joke", text: "Find jokes about cats" },
];

type ToolPart = {
  type: string;
  state: "input-streaming" | "input-available" | "output-available" | "output-error";
  toolCallId?: string;
  input?: unknown;
  output?: unknown;
  errorText?: string;
};

function isToolPart(part: { type: string }): part is ToolPart {
  return part.type.startsWith("tool-");
}

function MoviesTable({ rows }: { rows: Array<Record<string, unknown>> }) {
  if (rows.length === 0) return <div className="text-sm text-zinc-500">No matches.</div>;
  const keys = ["title", "year", "genre", "rating", "director"].filter((k) => k in rows[0]);
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-700 text-left">
            {keys.map((k) => (
              <th key={k} className="px-2 py-1 font-semibold capitalize">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-zinc-100 dark:border-zinc-800">
              {keys.map((k) => (
                <td key={k} className="px-2 py-1">
                  {String(r[k] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function UsersTable({ rows }: { rows: Array<Record<string, unknown>> }) {
  if (rows.length === 0) return <div className="text-sm text-zinc-500">No matches.</div>;
  const keys = ["name", "email", "age", "favoriteGenre"];
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="border-b border-zinc-200 dark:border-zinc-700 text-left">
            {keys.map((k) => (
              <th key={k} className="px-2 py-1 font-semibold capitalize">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-zinc-100 dark:border-zinc-800">
              {keys.map((k) => (
                <td key={k} className="px-2 py-1">
                  {String(r[k] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GenreCountList({ rows }: { rows: Array<{ genre: string; count: number }> }) {
  return (
    <ul className="space-y-1 text-sm">
      {rows.map((r) => (
        <li key={r.genre} className="flex justify-between border-b border-zinc-100 dark:border-zinc-800 py-1">
          <span>{r.genre}</span>
          <span className="font-mono">{r.count}</span>
        </li>
      ))}
    </ul>
  );
}

function MovieCard({ movie }: { movie: Record<string, unknown> }) {
  const str = (v: unknown) => (typeof v === "string" && v.length > 0 && v !== "N/A" ? v : null);
  const poster = str(movie.poster);
  const genre = str(movie.genre);
  const director = str(movie.director);
  const imdb = str(movie.imdbRating);
  const plot = str(movie.plot);
  return (
    <div className="flex gap-3">
      {poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="" loading="lazy" className="w-24 h-36 object-cover rounded shadow" />
      ) : (
        <div className="w-24 h-36 bg-zinc-200 dark:bg-zinc-700 rounded flex items-center justify-center text-xs text-zinc-500">
          no poster
        </div>
      )}
      <div className="text-sm space-y-1 flex-1">
        <div className="font-semibold">
          {String(movie.title)}{" "}
          <span className="font-normal text-zinc-500">({String(movie.year)})</span>
        </div>
        {genre && <div className="text-zinc-600 dark:text-zinc-400">{genre}</div>}
        {director && <div className="text-zinc-500">Dir: {director}</div>}
        {imdb && <div className="text-amber-600">IMDb {imdb}</div>}
        {plot && <div className="text-zinc-700 dark:text-zinc-300">{plot}</div>}
      </div>
    </div>
  );
}

function JokeCard({ joke }: { joke: { joke: string; thumbsUp?: number; thumbsDown?: number } }) {
  return (
    <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded p-3 text-sm">
      <div className="text-amber-900 dark:text-amber-100">{joke.joke}</div>
      {(joke.thumbsUp !== undefined || joke.thumbsDown !== undefined) && (
        <div className="mt-2 text-xs text-amber-700 dark:text-amber-300">
          👍 {joke.thumbsUp ?? 0} · 👎 {joke.thumbsDown ?? 0}
        </div>
      )}
    </div>
  );
}

function ToolBox({ title, children, color = "blue" }: { title: string; children: React.ReactNode; color?: "blue" | "purple" | "amber" | "red" }) {
  const palette = {
    blue: "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200",
    purple: "bg-purple-50 dark:bg-purple-950/30 border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-200",
    amber: "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200",
    red: "bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200",
  }[color];
  return (
    <div className={`mt-2 border rounded p-3 ${palette}`}>
      <div className="text-xs font-semibold uppercase tracking-wide mb-2">{title}</div>
      {children}
    </div>
  );
}

function renderToolPart(part: ToolPart) {
  const toolName = part.type.replace(/^tool-/, "");

  if (part.state === "input-streaming" || part.state === "input-available") {
    return (
      <ToolBox title={`${toolName} · running…`} color="blue">
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-block h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
          <span>Calling tool…</span>
        </div>
      </ToolBox>
    );
  }

  if (part.state === "output-error") {
    return (
      <ToolBox title={`${toolName} · error`} color="red">
        <pre className="text-xs whitespace-pre-wrap">{part.errorText ?? "Tool errored."}</pre>
      </ToolBox>
    );
  }

  const out = part.output as Record<string, unknown> | null;
  if (!out) return null;

  if (out.error) {
    return (
      <ToolBox title={`${toolName} · error`} color="red">
        <div className="text-xs">{String(out.error)}</div>
      </ToolBox>
    );
  }

  switch (toolName) {
    case "queryMovies":
      return (
        <ToolBox title={`Movies · ${out.count ?? 0} result(s)`} color="blue">
          <MoviesTable rows={(out.movies as Array<Record<string, unknown>>) ?? []} />
        </ToolBox>
      );
    case "queryUsers":
      return (
        <ToolBox title={`Users · ${out.count ?? 0} result(s)`} color="blue">
          <UsersTable rows={(out.users as Array<Record<string, unknown>>) ?? []} />
        </ToolBox>
      );
    case "countMoviesByGenre":
      return (
        <ToolBox title={`Movies grouped by genre`} color="blue">
          <GenreCountList rows={(out.byGenre as Array<{ genre: string; count: number }>) ?? []} />
        </ToolBox>
      );
    case "getMovieReviews": {
      if (out.found === false) return <ToolBox title="Reviews · not found" color="blue"><div className="text-xs">No movie found.</div></ToolBox>;
      const reviews = (out.reviews as Array<{ rating: number; comment: string; reviewer: string }>) ?? [];
      return (
        <ToolBox title={`Reviews · ${reviews.length} result(s)`} color="blue">
          <ul className="space-y-2 text-sm">
            {reviews.map((r, i) => (
              <li key={i} className="border-l-2 border-blue-300 pl-2">
                <div className="font-semibold">{r.reviewer} — {r.rating}/10</div>
                <div className="text-zinc-700 dark:text-zinc-300">{r.comment}</div>
              </li>
            ))}
          </ul>
        </ToolBox>
      );
    }
    case "searchMovieOmdb": {
      if (out.found === false) {
        return <ToolBox title="OMDb · not found" color="purple"><div className="text-xs">{String(out.error ?? "No match.")}</div></ToolBox>;
      }
      return (
        <ToolBox title={`OMDb · ${out.source}`} color="purple">
          <MovieCard movie={out.movie as Record<string, unknown>} />
        </ToolBox>
      );
    }
    case "searchMoviesByKeywordOmdb": {
      if (out.found === false) {
        return <ToolBox title="OMDb search · no results" color="purple"><div className="text-xs">{String(out.error ?? "")}</div></ToolBox>;
      }
      const results = (out.results as Array<{ Title: string; Year: string; Poster: string; imdbID: string }>) ?? [];
      return (
        <ToolBox title={`OMDb search · ${results.length} result(s)`} color="purple">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {results.map((r) => (
              <div key={r.imdbID} className="flex gap-2 items-start">
                {r.Poster && r.Poster !== "N/A" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.Poster} alt="" loading="lazy" className="w-12 h-18 object-cover rounded" />
                ) : (
                  <div className="w-12 h-18 bg-zinc-200 dark:bg-zinc-700 rounded" />
                )}
                <div className="text-xs">
                  <div className="font-semibold">{r.Title}</div>
                  <div className="text-zinc-500">{r.Year}</div>
                </div>
              </div>
            ))}
          </div>
        </ToolBox>
      );
    }
    case "getRandomJoke": {
      const j = out.joke as { joke: string; thumbsUp?: number; thumbsDown?: number } | undefined;
      if (!j) return <ToolBox title="Joke · none" color="amber"><div className="text-xs">No joke available.</div></ToolBox>;
      return (
        <ToolBox title={`Dad joke · ${out.source}`} color="amber">
          <JokeCard joke={j} />
        </ToolBox>
      );
    }
    case "searchJokes": {
      const jokes = (out.jokes as Array<{ joke: string }>) ?? [];
      return (
        <ToolBox title={`Jokes · ${jokes.length} match(es)`} color="amber">
          <ul className="space-y-2">
            {jokes.map((j, i) => (
              <li key={i}>
                <JokeCard joke={j} />
              </li>
            ))}
          </ul>
        </ToolBox>
      );
    }
    case "rateJoke":
      return (
        <ToolBox title="Joke rated" color="amber">
          <pre className="text-xs whitespace-pre-wrap">{JSON.stringify(out.joke ?? out, null, 2)}</pre>
        </ToolBox>
      );
    default:
      return (
        <ToolBox title={toolName} color="blue">
          <pre className="text-xs whitespace-pre-wrap">{JSON.stringify(out, null, 2)}</pre>
        </ToolBox>
      );
  }
}

export default function Home() {
  const [input, setInput] = useState("");
  const { messages, sendMessage, status, error, setMessages } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  const toolUsage = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const m of messages) {
      for (const p of m.parts) {
        if (isToolPart(p) && p.state === "output-available") {
          const name = p.type.replace(/^tool-/, "");
          counts[name] = (counts[name] ?? 0) + 1;
        }
      }
    }
    return counts;
  }, [messages]);

  const isLoading = status === "submitted" || status === "streaming";

  return (
    <div className="flex flex-col h-screen">
      <header className="border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">AI SDK Exercise</h1>
          <p className="text-xs text-zinc-500">Database chat · OMDb · Dad jokes</p>
        </div>
        <button
          onClick={() => setMessages([])}
          className="text-xs px-3 py-1 border rounded hover:bg-zinc-100 dark:hover:bg-zinc-800"
        >
          Clear
        </button>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <aside className="hidden md:flex flex-col w-64 border-r border-zinc-200 dark:border-zinc-800 p-4 overflow-y-auto">
          <div className="text-xs font-semibold uppercase mb-2 text-zinc-500">Try a prompt</div>
          <div className="flex flex-col gap-1">
            {EXAMPLES.map((e) => (
              <button
                key={e.text}
                onClick={() => setInput(e.text)}
                className="text-left text-xs p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700"
              >
                <span className="inline-block text-[10px] uppercase font-mono px-1 mr-1 bg-zinc-100 dark:bg-zinc-800 rounded">
                  {e.label}
                </span>
                {e.text}
              </button>
            ))}
          </div>

          <div className="mt-6 text-xs font-semibold uppercase mb-2 text-zinc-500">Tool usage</div>
          {Object.keys(toolUsage).length === 0 ? (
            <div className="text-xs text-zinc-400">No tool calls yet.</div>
          ) : (
            <ul className="text-xs space-y-1">
              {Object.entries(toolUsage).map(([k, v]) => (
                <li key={k} className="flex justify-between">
                  <span className="font-mono">{k}</span>
                  <span>{v}</span>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <main className="flex-1 overflow-y-auto p-4">
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-sm text-zinc-500 mt-12">
                Ask about movies, look up titles on OMDb, or get a dad joke.
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-2xl px-4 py-3 rounded-lg ${
                    m.role === "user"
                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                      : "bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                  }`}
                >
                  {m.parts.map((part, i) => {
                    if (part.type === "text") {
                      return (
                        <div key={i} className="whitespace-pre-wrap">
                          {part.text}
                        </div>
                      );
                    }
                    if (isToolPart(part)) {
                      return <div key={i}>{renderToolPart(part as ToolPart)}</div>;
                    }
                    return null;
                  })}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="px-4 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-sm text-zinc-500">
                  <span className="inline-block h-2 w-2 rounded-full bg-zinc-400 animate-pulse mr-2" />
                  Thinking…
                </div>
              </div>
            )}
            {error && (
              <div className="text-sm text-red-600 border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 rounded p-3">
                {error.message}
              </div>
            )}
          </div>
        </main>
      </div>

      <footer className="border-t border-zinc-200 dark:border-zinc-800 p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!input.trim() || isLoading) return;
            sendMessage({ text: input });
            setInput("");
          }}
          className="max-w-3xl mx-auto flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Try: Show me all sci-fi movies, or 'Tell me a dad joke'"
            className="flex-1 p-3 border border-zinc-300 dark:border-zinc-700 rounded-lg bg-white dark:bg-zinc-900"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-4 py-3 bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 rounded-lg disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </footer>
    </div>
  );
}
