import { redirect } from 'next/navigation';

import { createClient } from './supabase/server';

// The authoritative gate. The proxy redirects unauthenticated traffic early,
// but every panel page also calls requireAdmin() so a stale cookie or a
// mis-scoped proxy can never show admin data.
export async function getAdminProfile() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, phone, role')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile || profile.role !== 'admin') return null;

  return profile;
}

export async function requireAdmin() {
  const profile = await getAdminProfile();
  if (!profile) redirect('/login');
  return profile;
}
