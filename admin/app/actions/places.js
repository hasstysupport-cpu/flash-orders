'use server';

// كل كتابة على جدول places بتمر من هنا: الإضافة والتعديل والقفل والاستيراد
// وإعادة السحب من OSM. زي باقي اللوحة، كل أكشن بيتأكد من دور الأدمن بنفسه —
// الـ layout بيحمي الصفحات، مش الـ endpoints.

import { revalidatePath } from 'next/cache';

import { requireAdmin } from '@/lib/auth';
import { parseKml, readKmlText } from '@/lib/places/kml';
import { CATEGORIES, pullPlaces, upsertPlaces } from '@/lib/places/osm';
import { createAdminClient, createClient } from '@/lib/supabase/server';

async function audit(action, note) {
  try {
    const session = await createClient();
    const { data } = await session.auth.getUser();
    await createAdminClient()
      .from('admin_audit')
      .insert({ actor_id: data?.user?.id || null, action, note });
  } catch {
    // السجل مش حرج: العملية نفسها اللي مهمة.
  }
}

function readPlaceForm(formData) {
  const id = String(formData.get('id') || '').trim();
  const category = String(formData.get('category') || 'other');
  const lat = Number(formData.get('lat'));
  const lng = Number(formData.get('lng'));
  const name = String(formData.get('name') || '').trim();
  const nameAr = String(formData.get('name_ar') || '').trim();
  const nameEn = String(formData.get('name_en') || '').trim();

  if (!CATEGORIES.includes(category)) throw new Error('فئة مش معروفة');
  if (!Number.isFinite(lat) || Math.abs(lat) > 90) throw new Error('خط العرض غلط');
  if (!Number.isFinite(lng) || Math.abs(lng) > 180) throw new Error('خط الطول غلط');
  if (!name && !nameAr && !nameEn) throw new Error('المكان لازم يكون ليه اسم');

  return {
    id,
    row: {
      name: name || nameAr || nameEn,
      name_ar: nameAr || null,
      name_en: nameEn || null,
      category,
      lat,
      lng,
      is_active: formData.get('is_active') === 'on',
    },
  };
}

export async function savePlace(formData) {
  await requireAdmin();
  const { id, row } = readPlaceForm(formData);
  const supabase = createAdminClient();

  if (id) {
    const { error } = await supabase.from('places').update(row).eq('id', id);
    if (error) throw new Error(error.message);
    await audit('place_updated', `${id} ${row.name_ar || row.name}`);
    revalidatePath(`/places/${id}`);
  } else {
    const { data, error } = await supabase
      .from('places')
      .insert({ ...row, source: 'manual' })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    await audit('place_created', `${data?.id} ${row.name_ar || row.name}`);
  }

  revalidatePath('/places');
}

export async function togglePlace(formData) {
  await requireAdmin();
  const id = String(formData.get('id') || '');
  const next = String(formData.get('is_active') || '') === 'on';
  if (!id) return;

  const supabase = createAdminClient();
  const { error } = await supabase.from('places').update({ is_active: next }).eq('id', id);
  if (error) throw new Error(error.message);

  await audit('place_visibility', `${id} -> ${next ? 'active' : 'hidden'}`);
  revalidatePath('/places');
  revalidatePath(`/places/${id}`);
}

// استيراد KML/KMZ: خطوتين. الأولى معاينة بس (مفيش كتابة)، والتانية بتحفظ اللي
// الأدمن شافه. الملف بيتبعت base64 من المتصفح، والفك والقراءة على السيرفر.
export async function previewKml(payload) {
  await requireAdmin();
  try {
    const bytes = Uint8Array.from(Buffer.from(String(payload?.base64 || ''), 'base64'));
    if (!bytes.length) return { ok: false, error: 'الملف فاضي.' };
    const text = readKmlText(bytes, String(payload?.filename || ''));
    const parsed = parseKml(text);
    if (!parsed.places.length) {
      return { ok: false, error: `مفيش placemarks فيها نقط في الملف (${parsed.total} عنصر).` };
    }
    return { ok: true, ...parsed };
  } catch (error) {
    return { ok: false, error: error?.message || 'مش عارفين نقرا الملف.' };
  }
}

export async function commitKml(payload) {
  await requireAdmin();
  const places = Array.isArray(payload?.places) ? payload.places : [];
  const category = CATEGORIES.includes(String(payload?.category)) ? String(payload.category) : 'other';
  if (!places.length) return { ok: false, error: 'مفيش أماكن في المعاينة.' };

  const rows = places
    .map((place) => ({
      name: String(place.name || '').slice(0, 200),
      name_ar: place.name_ar ? String(place.name_ar).slice(0, 200) : null,
      name_en: place.name_en ? String(place.name_en).slice(0, 200) : null,
      category,
      lat: Number(place.lat),
      lng: Number(place.lng),
      source: 'kml',
      is_active: true,
      tags: { imported_from: 'kml' },
    }))
    .filter(
      (row) =>
        row.name &&
        Number.isFinite(row.lat) &&
        Number.isFinite(row.lng) &&
        Math.abs(row.lat) <= 90 &&
        Math.abs(row.lng) <= 180,
    );

  if (!rows.length) return { ok: false, error: 'كل الصفوف ناقصة اسم أو إحداثيات.' };

  const supabase = createAdminClient();
  const { error } = await supabase.from('places').insert(rows);
  if (error) return { ok: false, error: error.message };

  await audit('places_kml_import', `${rows.length} places from KML`);
  revalidatePath('/places');
  return { ok: true, written: rows.length };
}

// نفس منطق scripts/seed-places.ts بالظبط: الموديول المشترك هو اللي بيسحب.
// بياخد من ثانية لعشرين ثانية، فالمتصفح بيستنى والزر بيبان شغال.
export async function reseedFromOsm() {
  await requireAdmin();
  try {
    const pulled = await pullPlaces({ log: () => {} });
    if (!pulled.rows.length) return { ok: false, error: 'مفيش أماكن رجعت من OSM.' };

    const supabase = createAdminClient();
    const written = await upsertPlaces(supabase, pulled.rows);

    await audit('places_osm_reseed', `${written} places`);
    revalidatePath('/places');
    return {
      ok: true,
      written,
      perCategory: pulled.perCategory,
      center: pulled.center,
      centerSource: pulled.centerSource,
      skipped: pulled.skipped,
    };
  } catch (error) {
    return { ok: false, error: error?.message || 'السحب من OSM فشل.' };
  }
}
