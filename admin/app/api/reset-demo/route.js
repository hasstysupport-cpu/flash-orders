import { NextResponse } from 'next/server';

import { getAdminProfile } from '@/lib/auth';
import { previewReset, runReset } from '@/lib/reset';

// The reset button talks to this route so the two steps (preview, then confirm)
// hit the same guard. Both require an admin session: a reset is never reachable
// from the mobile app or from a signed-out tab.

export async function GET() {
  const profile = await getAdminProfile();
  if (!profile) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  return NextResponse.json(await previewReset());
}

export async function POST(request) {
  const profile = await getAdminProfile();
  if (!profile) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const body = await request.json().catch(() => null);
  if (!body || body.confirm !== 'تصفير') {
    return NextResponse.json({ error: 'التأكيد ناقص' }, { status: 400 });
  }

  const result = await runReset(profile.phone || profile.full_name || 'admin');
  return NextResponse.json(result, { status: result.ok || result.blocked === 'order_in_progress' ? 200 : 500 });
}
