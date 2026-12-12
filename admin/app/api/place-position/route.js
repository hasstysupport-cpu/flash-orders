import { NextResponse } from 'next/server';

import { getAdminProfile } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/server';

// Saving a position an operator dragged on the map. The row records that the
// position was set by hand, by whom, and when, and that becomes the position
// the map and the app use from then on.
export async function POST(request) {
  // The panel layout's role check guards pages, not this route: an authenticated
  // visitor who is not an admin must be refused here, before the service role
  // client is built. Without this, any account that can sign in at /login can
  // move a shop's pin with service-role rights.
  const admin = await getAdminProfile();
  if (!admin) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || !body.id) return NextResponse.json({ error: 'id is required' }, { status: 400 });

  const lat = Number(body.lat);
  const lng = Number(body.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: 'lat and lng must be numbers' }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from('providers')
    .update({
      lat,
      lng,
      coord_precision: 'manual',
      position_source: 'manual',
      position_set_by: String(admin.full_name || admin.phone || admin.id),
      position_set_at: new Date().toISOString(),
    })
    .eq('id', body.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, lat, lng });
}
