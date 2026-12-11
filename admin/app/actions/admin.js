'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { broadcast } from '@/lib/push';
import { createAdminClient } from '@/lib/supabase/server';

// --- providers -------------------------------------------------------------

export async function setProviderStatus(formData) {
  const id = String(formData.get('id'));
  const status = String(formData.get('status'));

  if (!['pending', 'approved', 'suspended'].includes(status)) return;

  const supabase = createAdminClient();
  await supabase.from('providers').update({ status }).eq('id', id);

  revalidatePath('/providers');
  revalidatePath(`/providers/${id}`);
  revalidatePath('/dashboard');
}

// --- plans -----------------------------------------------------------------

export async function savePlan(formData) {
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
  const id = String(formData.get('id'));
  const supabase = createAdminClient();
  await supabase.from('areas').delete().eq('id', id);
  revalidatePath('/areas');
}

// --- categories ------------------------------------------------------------

export async function saveCategory(formData) {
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
  const id = String(formData.get('id'));
  const supabase = createAdminClient();
  await supabase.from('categories').delete().eq('id', id);
  revalidatePath('/categories');
}

// --- broadcast -------------------------------------------------------------

export async function sendBroadcast(formData) {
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

export async function resetDemoData(formData) {
  const scope = String(formData.get('scope') || 'activity');
  const supabase = createAdminClient();

  if (scope === 'activity') {
    await supabase.from('order_items').delete().not('id', 'is', null);
    await supabase.from('orders').delete().not('id', 'is', null);
    await supabase.from('ride_offers').delete().not('id', 'is', null);
    await supabase.from('rides').delete().not('id', 'is', null);
    await supabase.from('service_requests').delete().not('id', 'is', null);
  }

  await supabase.from('bot_status').upsert(
    { id: 1, heartbeat: new Date().toISOString(), info: { script: 'admin-reset', at: new Date().toISOString() } },
    { onConflict: 'id' },
  );

  revalidatePath('/demo');
  revalidatePath('/dashboard');
  revalidatePath('/orders');
  revalidatePath('/rides');
  revalidatePath('/requests');
}

// --- promos (home banners and the offers tab) ------------------------------

// The banner image lives in the public `promos` storage bucket; the row keeps
// only the URL plus where the banner points, so the app never hardcodes one.
export async function savePromo(formData) {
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
  const id = String(formData.get('id'));
  const supabase = createAdminClient();
  await supabase.from('promos').delete().eq('id', id);
  revalidatePath('/promos');
}
