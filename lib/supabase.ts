import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerEnv } from "./env";

let cached: SupabaseClient | null = null;

/**
 * Server-only Supabase client using the service role key.
 * Never import this from a client component.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const url = getServerEnv("SUPABASE_URL") ?? getServerEnv("NEXT_PUBLIC_SUPABASE_URL");
  const key =
    getServerEnv("SUPABASE_SERVICE_ROLE_KEY") ??
    getServerEnv("SUPABASE_SECRET_KEY") ??
    getServerEnv("SUPABASE_SERVICE_KEY");

  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib diisi di .env.local / secret Cloudflare.",
    );
  }

  if (!cached) {
    cached = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: { "X-Client-Info": "lentera-resto-server" },
      },
    });
  }

  return cached;
}
