// قراءة أماكن فوه للوحة. كل حاجة بمفتاح service role، زي باقي اللوحة: الأدمن
// بيشوف الأماكن المقفولة كمان، مش المفعّلة بس.

import { createAdminClient } from '../supabase/server';

const COLUMNS =
  'id, name, name_ar, name_en, category, lat, lng, source, is_active, updated_at, osm_type, osm_id';

// فلتر البحث في اللوحة. بنشيل الفواصل والأقواس من كلام المستخدم: في PostgREST
// دول بيغيّروا شكل الفلتر نفسه، مش نص البحث.
function safeTerm(value) {
  return String(value || '')
    .replace(/[,()%]/g, ' ')
    .trim();
}

export async function listPlaces({ q = '', category = '', limit = 300 } = {}) {
  const supabase = createAdminClient();
  let query = supabase.from('places').select(COLUMNS).order('category').order('name_ar').limit(limit);

  if (category) query = query.eq('category', category);

  const term = safeTerm(q);
  if (term) query = query.or(`name.ilike.%${term}%,name_ar.ilike.%${term}%,name_en.ilike.%${term}%`);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

export async function placeStats() {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from('places').select('category, source, is_active');
  if (error) throw new Error(error.message);

  const rows = data || [];
  const perCategory = {};
  const perSource = {};
  let active = 0;

  for (const row of rows) {
    perCategory[row.category] = (perCategory[row.category] || 0) + 1;
    perSource[row.source] = (perSource[row.source] || 0) + 1;
    if (row.is_active) active += 1;
  }

  return { total: rows.length, active, hidden: rows.length - active, perCategory, perSource };
}

export async function getPlace(id) {
  const supabase = createAdminClient();
  const { data, error } = await supabase.from('places').select(COLUMNS).eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data || null;
}
