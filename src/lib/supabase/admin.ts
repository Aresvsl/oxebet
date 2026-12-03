import { createClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase Admin client using SERVICE_ROLE_KEY.
 * NEVER import this module in any Client Component.
 */
export function createSupabaseAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: Admin client cannot run in browser.");
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return null;
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
