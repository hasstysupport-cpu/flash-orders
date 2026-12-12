// أماكن فوه من OpenStreetMap: Nominatim بيدي مركز المدينة، وOverpass بيرجّع
// الأماكن حواليه.
//
// الملف ده مالوش أي اعتماديات: لا Supabase ولا Next. علشان كده الاتنين بيستخدموه:
//   * scripts/seed-places.ts  — من سطر الأوامر، npm run seed:places
//   * admin/app/actions/places.js — زر «إعادة السحب من OSM» في اللوحة
//
// قواعد الاستخدام اللي بنمشي عليها:
//   * User-Agent واضح فيه اسم المشروع (شرط Overpass وNominatim).
//   * Nominatim بيتنادى مرة واحدة بس، ومفيش أي طلب تاني في نفس الثانية.
//   * Overpass: على 429 أو 504 بنستنى ونعيد، وبعد كده بنحوّل على السيرفر التاني.
//   * مفيش أي حاجة من جوجل هنا: البيانات من OSM بترخيص ODbL، وبنكتب المصدر.

export const FUWWAH_CENTER = { lat: 31.2049412, lng: 30.5487811 };
export const NOMINATIM_QUERY = 'فوه، كفر الشيخ، مصر';
export const RADIUS_METERS = 6000;

// مراكز السحب: فوه ومعاها المدن اللي حوالينها اللي طلبها.
//
// نصف القطر لكل مدينة على قد المدينة، مش رقم واحد للكل: دسوق أكبر من فوه
// وعندها شوارع ومحلات أكتر، ومطوبس والمحمودية أصغر. الأرقام دي بتغطي المدينة
// نفسها من غير ما تبلع المدينة اللي جنبها؛ ولو حصل تداخل، الـ upsert على
// (osm_type, osm_id) بيمنع التكرار.
export const TOWNS = [
  { key: 'fuwwah', name: 'فوه', query: 'فوه، كفر الشيخ، مصر', radius: 6000 },
  { key: 'desouk', name: 'دسوق', query: 'دسوق، كفر الشيخ، مصر', radius: 8000 },
  { key: 'motobas', name: 'مطوبس', query: 'مطوبس، كفر الشيخ، مصر', radius: 6000 },
  { key: 'mahmoudia', name: 'المحمودية', query: 'المحمودية، البحيرة، مصر', radius: 6000 },
];

export const USER_AGENT =
  'FlashPlacesSeed/1.0 (+https://github.com/hasstysupport-cpu/flash-orders; places import for Fuwwah)';

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

// الفئات البسيطة اللي التطبيق بيفلتر بيها. أي مكان بره القايمة بيروح other.
export const CATEGORIES = [
  'food',
  'health',
  'education',
  'worship',
  'shopping',
  'services',
  'transport',
  'leisure',
  'other',
];

/** @type {Record<string, string>} */
export const CATEGORY_LABEL = {
  food: 'أكل',
  health: 'صحة',
  education: 'تعليم',
  worship: 'عبادة',
  shopping: 'تسوق',
  services: 'خدمات',
  transport: 'مواصلات',
  leisure: 'ترفيه',
  other: 'أخرى',
};

// amenity واحدة بتحدد الفئة على طول. اللي مش هنا بيتحدد من shop/healthcare/leisure
// وغيرهم في mapCategory.
const AMENITY_CATEGORY = {
  restaurant: 'food',
  cafe: 'food',
  fast_food: 'food',
  pharmacy: 'health',
  hospital: 'health',
  clinic: 'health',
  doctors: 'health',
  school: 'education',
  kindergarten: 'education',
  university: 'education',
  mosque: 'worship',
  place_of_worship: 'worship',
  bank: 'services',
  atm: 'services',
  post_office: 'services',
  police: 'services',
  marketplace: 'shopping',
  fuel: 'transport',
  bus_station: 'transport',
};

const LEISURE_CATEGORY = { park: 'leisure', playground: 'leisure', pitch: 'leisure' };

const ARABIC = /[\u0600-\u06FF]/;

export function mapCategory(tags = {}) {
  if (tags.amenity && AMENITY_CATEGORY[tags.amenity]) return AMENITY_CATEGORY[tags.amenity];
  if (tags.shop) return 'shopping';
  if (tags.healthcare) return 'health';
  if (tags.office === 'government') return 'services';
  if (tags.leisure && LEISURE_CATEGORY[tags.leisure]) return 'leisure';
  if (tags.highway === 'bus_station') return 'transport';
  if (tags.public_transport) return 'transport';
  return 'other';
}

// أسماء المكان: OSM بيكتب الاسم العربي في name:ar ساعات، وساعات الاسم نفسه
// عربي. بنختار العربي والإنجليزي من غير ما نخترع اسم مش موجود.
function names(tags) {
  const raw = String(tags.name || '').trim();
  const ar = String(tags['name:ar'] || '').trim();
  const en = String(tags['name:en'] || '').trim();
  const nameAr = ar || (raw && ARABIC.test(raw) ? raw : '');
  const nameEn = en || (raw && !ARABIC.test(raw) ? raw : '');
  return { name: raw || nameAr || nameEn, name_ar: nameAr || null, name_en: nameEn || null };
}

export function buildOverpassQuery(center = FUWWAH_CENTER, radius = RADIUS_METERS) {
  const around = `(around:${radius},${center.lat},${center.lng})`;
  const amenity = Object.keys(AMENITY_CATEGORY).join('|');
  return [
    '[out:json][timeout:180];',
    '(',
    `  nwr["amenity"~"^(${amenity})$"]${around};`,
    `  nwr["shop"]${around};`,
    `  nwr["healthcare"]${around};`,
    `  nwr["office"="government"]${around};`,
    `  nwr["leisure"~"^(park|playground|pitch)$"]${around};`,
    `  nwr["highway"="bus_station"]${around};`,
    `  nwr["public_transport"]${around};`,
    ');',
    // out center: الـ way والـ relation مالهمش نقطة، فـ Overpass بيحسب المركز.
    'out center tags;',
  ].join('\n');
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// مركز المدينة. لو Nominatim واقع أو رجّع فاضي، بنكمل بمركز فوه اللي في
// الكود (31.2049412, 30.5487811) ونقول في التقرير إننا استخدمناه.
/**
 * @param {{fetchImpl?: typeof fetch, query?: string}} [options]
 * @returns {Promise<{center: {lat: number, lng: number}, source: string, note: string}>}
 */
export async function geocodeCenter({ fetchImpl = fetch, query = NOMINATIM_QUERY } = {}) {
  const url = `${NOMINATIM_URL}?q=${encodeURIComponent(query)}&format=json&limit=1&countrycodes=eg`;
  try {
    const response = await fetchImpl(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } });
    if (!response.ok) return { center: FUWWAH_CENTER, source: 'fallback', note: `nominatim ${response.status}` };
    const body = await response.json();
    const hit = Array.isArray(body) ? body[0] : null;
    const lat = Number(hit?.lat);
    const lng = Number(hit?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return { center: FUWWAH_CENTER, source: 'fallback', note: 'nominatim returned nothing' };
    }
    return { center: { lat, lng }, source: 'nominatim', note: hit.display_name || '' };
  } catch (error) {
    return { center: FUWWAH_CENTER, source: 'fallback', note: String(error?.message || error) };
  }
}

// Overpass مع إعادة محاولة. الطلب الواحد بياخد من ثانية لعشرين ثانية على
// الاستعلام ده، فالمهلة طويلة عن قصد.
/**
 * @param {string} query
 * @param {{fetchImpl?: typeof fetch, attempts?: number, log?: (line: string) => void}} [options]
 * @returns {Promise<{elements: any[], endpoint: string}>}
 */
export async function fetchOverpass(query, { fetchImpl = fetch, attempts = 4, log = () => {} } = {}) {
  let lastError = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const endpoint = OVERPASS_ENDPOINTS[attempt % OVERPASS_ENDPOINTS.length];
    const wait = attempt === 0 ? 0 : Math.min(15000, 2000 * 2 ** attempt);
    if (wait) {
      log(`overpass: waiting ${wait / 1000}s before retry ${attempt}`);
      await sleep(wait);
    }
    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { 'User-Agent': USER_AGENT, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (response.status === 429 || response.status === 502 || response.status === 503 || response.status === 504) {
        lastError = new Error(`overpass ${response.status} from ${endpoint}`);
        log(String(lastError.message));
        continue;
      }
      if (!response.ok) {
        lastError = new Error(`overpass ${response.status} from ${endpoint}`);
        log(String(lastError.message));
        continue;
      }
      const body = await response.json();
      return { elements: Array.isArray(body?.elements) ? body.elements : [], endpoint };
    } catch (error) {
      lastError = error;
      log(`overpass request failed: ${String(error?.message || error)}`);
    }
  }
  throw new Error(`overpass: no answer after ${attempts} attempts (${String(lastError?.message || lastError)})`);
}

// تحويل عناصر Overpass لسطور جدول places. العنصر اللي مالوش اسم أو مالوش نقطة
// بيتشال: دبوس على الخريطة من غير اسم مش مكان، هو ضوضاء.
/**
 * @param {any[]} [elements]
 * @returns {{rows: any[], skipped: {noName: number, noPoint: number, noId: number}}}
 */
export function toPlaceRows(elements = []) {
  const rows = [];
  const skipped = { noName: 0, noPoint: 0, noId: 0 };

  for (const element of elements) {
    const tags = element?.tags || {};
    const osmType = element?.type;
    const osmId = element?.id;
    if (!osmType || !osmId) {
      skipped.noId += 1;
      continue;
    }

    const point =
      element.type === 'node'
        ? { lat: Number(element.lat), lng: Number(element.lon) }
        : { lat: Number(element.center?.lat), lng: Number(element.center?.lon) };

    if (!Number.isFinite(point.lat) || !Number.isFinite(point.lng)) {
      skipped.noPoint += 1;
      continue;
    }

    const { name, name_ar, name_en } = names(tags);
    if (!name) {
      skipped.noName += 1;
      continue;
    }

    rows.push({
      osm_type: osmType,
      osm_id: osmId,
      name,
      name_ar,
      name_en,
      category: mapCategory(tags),
      lat: Number(point.lat.toFixed(7)),
      lng: Number(point.lng.toFixed(7)),
      tags,
      source: 'osm',
      is_active: true,
    });
  }

  return { rows, skipped };
}

// الكتابة: upsert على (osm_type, osm_id) في دفعات. السكريبت بيتشغل أكتر من مرة
// من غير تكرار، وبيحدّث الاسم والفئة لو اتغيروا في OSM.
/**
 * @param {any} supabase عميل Supabase بمفتاح service role
 * @param {any[]} rows
 * @param {{batch?: number, onProgress?: (done: number, total: number) => void}} [options]
 * @returns {Promise<number>}
 */
export async function upsertPlaces(supabase, rows, { batch = 200, onProgress = () => {} } = {}) {
  let written = 0;
  for (let index = 0; index < rows.length; index += batch) {
    const chunk = rows.slice(index, index + batch);
    const { error } = await supabase
      .from('places')
      .upsert(chunk, { onConflict: 'osm_type,osm_id', ignoreDuplicates: false });
    if (error) throw new Error(`upsert failed at row ${index}: ${error.message}`);
    written += chunk.length;
    onProgress(written, rows.length);
  }
  return written;
}

// الرحلة الكاملة: المركز، السحب، التحويل. الكتابة بره، علشان الكلام ده ينفع
// يتنادى من السكريبت ومن اللوحة.
/**
 * سحب الأماكن من مركز واحد.
 * @param {{fetchImpl?: typeof fetch, log?: (line: string) => void, radius?: number, query?: string}} [options]
 * @returns {Promise<{center: {lat: number, lng: number}, centerSource: string, endpoint: string, rows: any[], skipped: {noName: number, noPoint: number, noId: number}, perCategory: Record<string, number}>}
 */
export async function pullPlaces({ fetchImpl = fetch, log = () => {}, radius = RADIUS_METERS, query = NOMINATIM_QUERY } = {}) {
  const { center, source, note } = await geocodeCenter({ fetchImpl, query });
  log(`center: ${center.lat}, ${center.lng} (${source}${note ? ` — ${note}` : ''})`);

  const overpassQuery = buildOverpassQuery(center, radius);
  const { elements, endpoint } = await fetchOverpass(overpassQuery, { fetchImpl, log });
  log(`overpass: ${elements.length} elements from ${endpoint}`);

  const { rows, skipped } = toPlaceRows(elements);
  log(`mapped: ${rows.length} places, skipped ${skipped.noName} without a name, ${skipped.noPoint} without a point`);

  const perCategory = {};
  for (const row of rows) perCategory[row.category] = (perCategory[row.category] || 0) + 1;

  return { center, centerSource: source, endpoint, rows, skipped, perCategory };
}

// سحب عدة مدن في مرة واحدة. كل مدينة بتتسحب لوحدها بمركزها ونصف قطرها، واللي
// بيتكرر بين مدينتين بيتشال هنا قبل الكتابة (نفس عنصر OSM ليه نفس osm_type و
// osm_id، والـ upsert مش بيقبل نفس المفتاح مرتين في نفس الدفعة).
/**
 * @param {{fetchImpl?: typeof fetch, log?: (line: string) => void, towns?: any[]}} [options]
 * @returns {Promise<{rows: any[], perTown: any[], skipped: {noName: number, noPoint: number, noId: number}, perCategory: Record<string, number>}>}
 */
export async function pullTowns({ fetchImpl = fetch, log = () => {}, towns = TOWNS } = {}) {
  const seen = new Set();
  const rows = [];
  const perTown = [];
  const skipped = { noName: 0, noPoint: 0, noId: 0 };
  const perCategory = {};

  for (const town of towns) {
    try {
      const pulled = await pullPlaces({ fetchImpl, log, radius: town.radius, query: town.query });
      let added = 0;
      for (const row of pulled.rows) {
        const key = `${row.osm_type}/${row.osm_id}`;
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push(row);
        perCategory[row.category] = (perCategory[row.category] || 0) + 1;
        added += 1;
      }
      skipped.noName += pulled.skipped.noName;
      skipped.noPoint += pulled.skipped.noPoint;
      skipped.noId += pulled.skipped.noId;
      perTown.push({
        key: town.key,
        name: town.name,
        radius: town.radius,
        center: pulled.center,
        centerSource: pulled.centerSource,
        found: pulled.rows.length,
        added,
        duplicates: pulled.rows.length - added,
        perCategory: pulled.perCategory,
      });
      log(`${town.name}: ${added} new of ${pulled.rows.length} (radius ${town.radius} m)`);
    } catch (error) {
      log(`${town.name}: failed — ${String(error?.message || error)}`);
      perTown.push({ key: town.key, name: town.name, radius: town.radius, error: String(error?.message || error) });
    }
  }

  return { rows, perTown, skipped, perCategory };
}
