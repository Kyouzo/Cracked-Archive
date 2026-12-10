import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/types/database.js";
import { getSupabaseConfig } from "./env.js";

let cached: SupabaseClient<Database> | null = null;
let cachedFingerprint = "";

export function adminClient(): SupabaseClient<Database> {
  const { url, serviceRoleKey } = getSupabaseConfig();
  const fingerprint = `${url}:${serviceRoleKey.slice(-8)}`;

  if (!cached || cachedFingerprint !== fingerprint) {
    cached = createClient<Database>(url, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    cachedFingerprint = fingerprint;
  }

  return cached;
}
