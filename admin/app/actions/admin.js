'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { requireAdmin } from '@/lib/auth';
import { broadcast } from '@/lib/push';
import { createAdminClient, createClient } from '@/lib/supabase/server';

// --- providers -------------------------------------------------------------

export async function setProviderStatus(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id'));
  const status = String(formData.get('status'));

  if (!['pending', 'approved', 'suspended'].includes(status)) return;

  const supabase = createAdminClient();
  await supabase.from('providers').update({ status }).eq('id', id);

  revalidatePath('/providers');
  revalidatePath(`/providers/${id}`);
  revalidatePath('/dashboard');
}

// A shop that never gave its location from the device (or gave a wrong one) is
// placed here. The source is written too, so the map can tell a confirmed
// device fix from a position an admin set by hand.
export async function saveProviderLocation(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id') || '');
  const lat = Number(formData.get('lat'));
  const lng = Number(formData.get('lng'));

  if (!id) return;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;

  const supabase = createAdminClient();
  const session = await createClient();
  const { data: signedIn } = await session.auth.getUser();

  await supabase
    .from('providers')
    .update({ lat, lng, location_source: 'admin' })
    .eq('id', id);

  await supabase.from('admin_audit').insert({
    actor_id: signedIn?.user?.id || null,
    action: 'provider_location_set',
    note: `${id} -> ${lat.toFixed(5)}, ${lng.toFixed(5)}`,
  });

  revalidatePath(`/providers/${id}`);
  revalidatePath('/map');
}

// --- plans -----------------------------------------------------------------

export async function savePlan(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;

  const price = Number(formData.get('price') || 0);
  const commission = Number(formData.get('commission_pct') || 0);

  const supabase = createAdminClient();
  await supabase
    .from('plans')
    .update({
      price: Number.isFinite(price) ? price : 0,
      commission_pct: Number.isFinite(commission) ? Math.min(100, Math.max(0, commission)) : 0,
    })
    .eq('id', id);

  revalidatePath('/plans');
}

// --- areas -----------------------------------------------------------------

export async function saveArea(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const supabase = createAdminClient();

  const id = String(formData.get('id') || '');
  const payload = {
    name: String(formData.get('name') || '').trim(),
    parent: String(formData.get('parent') || '').trim() || null,
    zone: Number(formData.get('zone') || 2),
    lat: Number(formData.get('lat') || 0),
    lng: Number(formData.get('lng') || 0),
    active: formData.get('active') === 'on',
  };

  if (!payload.name) return;

  if (id) await supabase.from('areas').update(payload).eq('id', id);
  else await supabase.from('areas').insert(payload);

  revalidatePath('/areas');
}

export async function deleteArea(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id'));
  const supabase = createAdminClient();
  await supabase.from('areas').delete().eq('id', id);
  revalidatePath('/areas');
}

// --- categories ------------------------------------------------------------

export async function saveCategory(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const supabase = createAdminClient();

  const id = String(formData.get('id') || '');
  const payload = {
    kind: String(formData.get('kind') || 'shop'),
    name: String(formData.get('name') || '').trim(),
    icon: String(formData.get('icon') || '').trim() || null,
    sort: Number(formData.get('sort') || 0),
  };

  if (!payload.name) return;

  if (id) await supabase.from('categories').update(payload).eq('id', id);
  else await supabase.from('categories').insert(payload);

  revalidatePath('/categories');
}

export async function deleteCategory(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id'));
  const supabase = createAdminClient();
  await supabase.from('categories').delete().eq('id', id);
  revalidatePath('/categories');
}

// --- broadcast -------------------------------------------------------------

export async function sendBroadcast(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const title = String(formData.get('title') || '').trim();
  const body = String(formData.get('body') || '').trim();
  const role = String(formData.get('role') || 'all');

  if (!title || !body) {
    redirect('/notifications?error=empty');
  }

  let result;
  try {
    result = await broadcast({ title, body, role });
  } catch (error) {
    redirect('/notifications?error=' + encodeURIComponent(error.message));
  }

  revalidatePath('/notifications');
  redirect(`/notifications?sent=${result.sent}&removed=${result.removed}`);
}

// --- demo ------------------------------------------------------------------

// --- promos (home banners and the offers tab) ------------------------------

// The banner image lives in the public `promos` storage bucket; the row keeps
// only the URL plus where the banner points, so the app never hardcodes one.
export async function savePromo(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const supabase = createAdminClient();

  const id = String(formData.get('id') || '');
  const targetType = String(formData.get('target_type') || 'screen');
  const targetPath = String(formData.get('target_path') || '').trim() || null;
  const targetId = String(formData.get('target_id') || '').trim() || null;

  let imageUrl = String(formData.get('image_url') || '').trim() || null;
  const file = formData.get('image');

  if (file && typeof file === 'object' && typeof file.arrayBuffer === 'function' && file.size > 0) {
    const ext = (String(file.name || 'banner.jpg').split('.').pop() || 'jpg').toLowerCase();
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('promos')
      .upload(path, file, { contentType: file.type || 'image/jpeg', upsert: false });

    if (uploadError) throw new Error(uploadError.message);

    const { data } = supabase.storage.from('promos').getPublicUrl(path);
    imageUrl = data.publicUrl;
  }

  const payload = {
    title: String(formData.get('title') || '').trim(),
    subtitle: String(formData.get('subtitle') || '').trim() || null,
    kicker: String(formData.get('kicker') || '').trim() || null,
    image_url: imageUrl,
    icon: String(formData.get('icon') || 'pricetag-outline').trim(),
    bg_color: String(formData.get('bg_color') || '#0F766E').trim(),
    target_type: ['screen', 'provider', 'category'].includes(targetType) ? targetType : 'screen',
    target_id: targetType === 'screen' ? null : targetId,
    target_path: targetType === 'screen' ? targetPath : null,
    active: formData.get('active') === 'on',
    sort: Number(formData.get('sort') || 0),
  };

  if (!payload.title) return;
  if (payload.target_type === 'screen' && !payload.target_path) return;
  if (payload.target_type !== 'screen' && !payload.target_id) return;

  if (id) await supabase.from('promos').update(payload).eq('id', id);
  else await supabase.from('promos').insert(payload);

  revalidatePath('/promos');
}

export async function deletePromo(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id'));
  const supabase = createAdminClient();
  await supabase.from('promos').delete().eq('id', id);
  revalidatePath('/promos');
}

// --- complaints ------------------------------------------------------------

export async function setComplaintStatus(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id'));
  const status = String(formData.get('status'));
  if (!['open', 'fixing', 'closed'].includes(status)) return;

  const supabase = createAdminClient();
  await supabase
    .from('complaints')
    .update({
      status,
      updated_at: new Date().toISOString(),
      fixed_at: status === 'closed' ? new Date().toISOString() : null,
    })
    .eq('id', id);

  revalidatePath('/complaints');
  revalidatePath('/dashboard');
}

export async function saveComplaintNote(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id'));
  const note = String(formData.get('note') || '').trim();
  if (!id) return;

  const supabase = createAdminClient();
  await supabase
    .from('complaints')
    .update({ admin_note: note || null, updated_at: new Date().toISOString() })
    .eq('id', id);

  revalidatePath('/complaints');
}

// --- support inbox ---------------------------------------------------------

export async function replyToSupportTicket(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const ticketId = String(formData.get('ticket_id'));
  const body = String(formData.get('body') || '').trim();
  if (!ticketId || !body) return;

  const supabase = createAdminClient();
  await supabase.from('support_messages').insert({ ticket_id: ticketId, sender_role: 'admin', body });
  await supabase
    .from('support_tickets')
    .update({ status: 'answered', updated_at: new Date().toISOString() })
    .eq('id', ticketId);

  revalidatePath('/support');
}

export async function setTicketStatus(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const ticketId = String(formData.get('ticket_id'));
  const status = String(formData.get('status'));
  if (!ticketId || !['open', 'answered', 'closed'].includes(status)) return;

  const supabase = createAdminClient();
  await supabase.from('support_tickets').update({ status, updated_at: new Date().toISOString() }).eq('id', ticketId);

  revalidatePath('/support');
}

// --- settings --------------------------------------------------------------

export async function saveSettings(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const keys = ['commission_percent', 'courier_offer_seconds', 'shop_response_seconds', 'retention_days'];
  const supabase = createAdminClient();

  for (const key of keys) {
    const raw = formData.get(key);
    if (raw === null || String(raw).trim() === '') continue;
    const value = Number(String(raw).trim());
    if (!Number.isFinite(value) || value < 0) continue;
    await supabase
      .from('app_settings')
      .update({ value: value, updated_at: new Date().toISOString() })
      .eq('key', key);
  }

  revalidatePath('/settings');
  revalidatePath('/plans');
  revalidatePath('/dashboard');
}

export async function replyToComplaint(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id'));
  const reply = String(formData.get('reply') || '').trim();
  if (!id || !reply) return;

  const supabase = createAdminClient();
  await supabase
    .from('complaints')
    .update({
      admin_reply: reply,
      replied_at: new Date().toISOString(),
      status: 'fixing',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  revalidatePath('/complaints');
}

export async function assignComplaint(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id'));
  const owner = String(formData.get('assigned_to') || '');
  if (!id) return;

  const supabase = createAdminClient();
  await supabase
    .from('complaints')
    .update({ assigned_to: owner || null, updated_at: new Date().toISOString() })
    .eq('id', id);

  revalidatePath('/complaints');
}

export async function closeComplaint(formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const id = String(formData.get('id'));
  const reason = String(formData.get('close_reason') || '').trim();
  if (!id) return;

  const supabase = createAdminClient();
  await supabase
    .from('complaints')
    .update({
      status: 'closed',
      close_reason: reason || null,
      fixed_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  revalidatePath('/complaints');
}

// --- password recovery -----------------------------------------------------

// The panel issues a one-time code; the customer sets his own new password in
// the app with it. The panel never sees or chooses a password, and every issue
// and every use lands in admin_audit with the admin's id and the time.
export async function issuePasswordReset(_previous, formData) {
  // A server action is its own endpoint: the panel layout does not run for it,
  // so the admin role is checked here, at the top of every action.
  await requireAdmin();
  const phone = String(formData.get('phone') || '').trim();
  if (!phone) return { error: 'مفيش رقم' };

  const session = await createClient();
  const { data: signedIn } = await session.auth.getUser();
  if (!signedIn?.user) return { error: 'الجلسة انتهت، سجّل دخول تاني' };

  const { data: profile } = await session
    .from('profiles')
    .select('role')
    .eq('id', signedIn.user.id)
    .maybeSingle();
  if (profile?.role !== 'admin') return { error: 'مش صلاحية مشرف' };

  // Called on the admin's own session so the function's is_admin() check is the
  // one that authorises it, not the service key.
  const { data: code, error } = await session.rpc('admin_create_password_reset', { p_phone: phone });
  if (error) {
    const message = String(error.message || '');
    if (message.includes('no account with that phone')) return { error: 'مفيش حساب بالرقم ده' };
    return { error: 'مش عارفين نعمل الكود دلوقتي' };
  }

  revalidatePath('/users');
  return { code, error: null };
}

// --- promo codes -----------------------------------------------------------
// The discount codes a customer types in the app. The code is normalised here
// once, so the panel and the app cannot disagree about what "flash10 " means.
// Every save, switch and delete is written to admin_audit, which is the table
// the log page reads.

function normalizeCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

// A datetime-local value is the admin's own wall clock, so it is read as local
// time and stored as an instant. Empty means no bound on that side.
function toInstant(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export async function savePromoCode(formData) {
  // Same gate as the rest: a server action is its own endpoint, so the
  // admin role is checked here and not left to the panel layout.
  await requireAdmin();
  const id = String(formData.get('id') || '');
  const code = normalizeCode(formData.get('code'));
  const kind = String(formData.get('kind') || 'percent');
  const value = Number(formData.get('value') || 0);
  const minOrder = Number(formData.get('min_order') || 0);
  const maxUsesRaw = String(formData.get('max_uses') || '').trim();
  const maxUses = maxUsesRaw === '' ? null : Number(maxUsesRaw);
  const providerId = String(formData.get('provider_id') || '').trim() || null;
  const startsAt = toInstant(formData.get('starts_at'));
  const endsAt = toInstant(formData.get('ends_at'));

  // The form checks the same things in the browser; this is the copy that counts.
  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) redirect('/promo-codes?error=code');
  if (!['percent', 'amount'].includes(kind)) redirect('/promo-codes?error=kind');
  if (!Number.isFinite(value) || value <= 0) redirect('/promo-codes?error=value');
  if (kind === 'percent' && value > 100) redirect('/promo-codes?error=value');
  if (!Number.isFinite(minOrder) || minOrder < 0) redirect('/promo-codes?error=min');
  if (maxUses !== null && (!Number.isInteger(maxUses) || maxUses < 1)) redirect('/promo-codes?error=uses');
  if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) redirect('/promo-codes?error=window');

  const supabase = createAdminClient();
  const session = await createClient();
  const { data: signedIn } = await session.auth.getUser();

  const payload = {
    code,
    kind,
    value,
    min_order: minOrder,
    max_uses: maxUses,
    provider_id: providerId,
    starts_at: startsAt,
    ends_at: endsAt,
    active: formData.get('active') === 'on',
    note: String(formData.get('note') || '').trim() || null,
    updated_at: new Date().toISOString(),
  };

  const { error } = id
    ? await supabase.from('promo_codes').update(payload).eq('id', id)
    : await supabase.from('promo_codes').insert({ ...payload, created_by: signedIn?.user?.id || null });

  // A second code with the same spelling is refused by the unique index. It is
  // reported rather than swallowed, because a silent no-op looks like a saved
  // code that then does not work.
  if (error) {
    const duplicate = String(error.message || '').includes('duplicate key');
    redirect(`/promo-codes?error=${duplicate ? 'duplicate' : 'save'}`);
  }

  await supabase.from('admin_audit').insert({
    actor_id: signedIn?.user?.id || null,
    action: 'promo_code_saved',
    note: `${code} — ${kind === 'percent' ? `${value}%` : `${value} ج`}${providerId ? '' : ' — كل المحلات'}`,
  });

  revalidatePath('/promo-codes');
  revalidatePath('/audit');
}

export async function togglePromoCode(formData) {
  // Same gate as the rest: a server action is its own endpoint, so the
  // admin role is checked here and not left to the panel layout.
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;
  const active = formData.get('active') === 'on';

  const supabase = createAdminClient();
  const session = await createClient();
  const { data: signedIn } = await session.auth.getUser();

  const { data } = await supabase
    .from('promo_codes')
    .update({ active, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('code')
    .maybeSingle();

  await supabase.from('admin_audit').insert({
    actor_id: signedIn?.user?.id || null,
    action: 'promo_code_toggled',
    note: `${data?.code || id} — ${active ? 'اتفتح' : 'اتقفل'}`,
  });

  revalidatePath('/promo-codes');
  revalidatePath('/audit');
}

export async function deletePromoCode(formData) {
  // Same gate as the rest: a server action is its own endpoint, so the
  // admin role is checked here and not left to the panel layout.
  await requireAdmin();
  const id = String(formData.get('id') || '');
  if (!id) return;

  const supabase = createAdminClient();
  const session = await createClient();
  const { data: signedIn } = await session.auth.getUser();

  const { data: row } = await supabase.from('promo_codes').select('code').eq('id', id).maybeSingle();
  await supabase.from('promo_codes').delete().eq('id', id);

  await supabase.from('admin_audit').insert({
    actor_id: signedIn?.user?.id || null,
    action: 'promo_code_deleted',
    note: row?.code || id,
  });

  revalidatePath('/promo-codes');
  revalidatePath('/audit');
}
