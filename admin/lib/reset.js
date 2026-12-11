// Resetting the trial data is the one destructive button in the panel, so the
// rules live here rather than in the page: what gets deleted, what is never
// touched, what blocks a run, and the record every run leaves behind.
//
// Nothing here deletes a catalogue row. Areas, landmarks, the research
// candidates, the plans and the accounts survive a reset on purpose: they are
// the work, and the trial rows are the noise on top of it.

import { createAdminClient } from './supabase/server';

export const DELETED = [
  { table: 'order_items', label: 'بنود الطلبات' },
  { table: 'order_events', label: 'سجل حركة الطلبات' },
  { table: 'orders', label: 'الطلبات' },
  { table: 'ride_offers', label: 'عروض المشاوير' },
  { table: 'rides', label: 'المشاوير' },
  { table: 'service_requests', label: 'طلبات الخدمة' },
  { table: 'reviews', label: 'التقييمات' },
  { table: 'driver_locations', label: 'مواقع الطيارين' },
  { table: 'push_tokens', label: 'أجهزة الإشعارات' },
];

export const KEPT = [
  { table: 'areas', label: 'المناطق' },
  { table: 'landmarks', label: 'المعالم' },
  { table: 'providers', label: 'المتاجر والحرفيين' },
  { table: 'listings', label: 'المنتجات' },
  { table: 'plans', label: 'خطط العمولة والاشتراك' },
  { table: 'promos', label: 'البانرات والعروض' },
  { table: 'categories', label: 'التصنيفات' },
  { table: 'profiles', label: 'حسابات المستخدمين' },
];

// A real order still moving through the app. A reset during one would delete
// the row a customer and a courier are both looking at, so the run is refused.
const LIVE_STATUSES = ['placed', 'accepted', 'preparing', 'on_the_way', 'picked_up'];

async function countOf(supabase, table) {
  const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
  return error ? 0 : count || 0;
}

export async function previewReset() {
  const supabase = createAdminClient();

  const [deleted, kept] = await Promise.all([
    Promise.all(DELETED.map(async (row) => ({ ...row, count: await countOf(supabase, row.table) }))),
    Promise.all(KEPT.map(async (row) => ({ ...row, count: await countOf(supabase, row.table) }))),
  ]);

  const { data: live } = await supabase
    .from('orders')
    .select('id, status, total, created_at, customer_id')
    .in('status', LIVE_STATUSES)
    .order('created_at', { ascending: false })
    .limit(20);

  const { data: runs } = await supabase
    .from('data_resets')
    .select('id, created_at, actor, deleted, kept')
    .order('created_at', { ascending: false })
    .limit(5);

  return {
    deleted,
    kept,
    total: deleted.reduce((sum, row) => sum + row.count, 0),
    liveOrders: live || [],
    runs: runs || [],
  };
}

export async function runReset(actor = 'admin') {
  const supabase = createAdminClient();

  const { data: live, error: liveError } = await supabase
    .from('orders')
    .select('id, status, total, created_at')
    .in('status', LIVE_STATUSES)
    .limit(20);

  if (liveError) return { ok: false, blocked: 'error', message: liveError.message };

  if (live && live.length > 0) {
    await supabase.from('data_resets').insert({
      actor,
      scope: 'activity',
      deleted: {},
      blocked_by: { reason: 'order_in_progress', orders: live },
    });
    return {
      ok: false,
      blocked: 'order_in_progress',
      message: `فيه ${live.length} طلب شغال دلوقتي. استنى يقفل أو اتلغى قبل التصفير.`,
      orders: live,
    };
  }

  const before = await previewReset();
  const deleted = {};

  for (const row of DELETED) {
    // delete() reports how many rows it removed, so a second run reports zero
    // instead of pretending it did the work twice.
    const { count, error } = await supabase
      .from(row.table)
      .delete({ count: 'exact' })
      .not('id', 'is', null);
    deleted[row.table] = error ? { label: row.label, count: 0, error: error.message } : { label: row.label, count: count || 0 };
  }

  const kept = Object.fromEntries(before.kept.map((row) => [row.table, row.count]));

  const { data: run } = await supabase
    .from('data_resets')
    .insert({ actor, scope: 'activity', deleted, kept })
    .select('id, created_at')
    .maybeSingle();

  return {
    ok: true,
    deleted,
    kept,
    removed: Object.values(deleted).reduce((sum, row) => sum + row.count, 0),
    run,
  };
}
