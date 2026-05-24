import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI SDK Exercise — Movies, OMDb & Jokes",
  description: "Database chat, OMDb integration, and dad jokes with the Vercel AI SDK v5.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
