/**
 * Active repository — the single source of data-access for the app.
 *
 * Backed by `supabaseRepository`, which talks directly to Supabase (Postgres +
 * Auth) from the browser. The old `httpRepository` (local Express + SQLite) is
 * kept for reference/local-only use; swap the export below to switch backends.
 */
export { supabaseRepository as repository } from "./supabaseRepository";
export type { LoadResult, WeddingRepository } from "./repository";
export type * from "./types";
