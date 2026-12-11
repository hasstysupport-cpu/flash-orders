// Supabase clients for the admin panel.
//
// Two clients, on purpose:
//   * createClient()      cookie based, anon key, respects RLS. Used for the
//                         signed-in admin's own session.
//   * createAdminClient() service role key, bypasses RLS. Only ever imported by
//                         server code (server components and server actions).
//                         It is never bundled into the browser because nothing
//                         under app/(panel) is a client component that imports
//                         it, and the key has no NEXT_PUBLIC_ prefix.

import { createServerClient } from '@supabase/ssr';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

function env() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are missing. Copy admin/.env.example to admin/.env.local.',
    );
  }
  return { url, anonKey };
}

export async function createClient() {
  const { url, anonKey } = env();
  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a server component: the proxy refreshes the session.
        }
      },
    },
  });
}

export function createAdminClient() {
  const { url } = env();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!serviceKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is missing. Copy admin/.env.example to admin/.env.local.',
    );
  }

  return createSupabaseClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
