import { NextResponse } from 'next/server';

import { getAdminProfile } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/server';

// One click: a place becomes verified, with the date and who did it. Only a
// verified place is ever visible to a customer, so this is the gate that turns
// a research candidate into a real seller.
export async function POST(request) {
  // Verifying a place makes it visible to customers. Same gate as the panel
  // pages: an admin session, checked here because a route is not a page.
  const admin = await getAdminProfile();
  if (!admin) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || !body.id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from('providers')
    .update({
      verified: true,
      confidence: 'confirmed',
      verified_at: new Date().toISOString(),
      verified_by: String(admin.full_name || admin.phone || admin.id),
      status: 'approved',
      is_open: false,
    })
    .eq('id', body.id)
    .select('id, name, verified, verified_at')
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, place: data });
}
