import { createClient } from "@supabase/supabase-js";

/**
 * Shared Supabase client. Reads config from Vite env vars, which are injected
 * at build time (see `.env.example`). The anon key is safe to ship to the
 * browser — all data access is gated by row-level security + auth in Postgres.
 */
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    "Missing Supabase config. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY " +
      "(see .env.example).",
  );
}

export const supabase = createClient(url, anonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
