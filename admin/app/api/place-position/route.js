import { NextResponse } from 'next/server';

import { createAdminClient } from '@/lib/supabase/server';

// Saving a position an operator dragged on the map. The row records that the
// position was set by hand, by whom, and when, and that becomes the position
// the map and the app use from then on.
export async function POST(request) {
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
      position_set_by: String(body.by || 'admin'),
      position_set_at: new Date().toISOString(),
    })
    .eq('id', body.id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, lat, lng });
}
