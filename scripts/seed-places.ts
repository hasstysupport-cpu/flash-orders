// سحب أماكن فوه من OpenStreetMap وتخزينها في جدول places.
//
//   npm run seed:places
//
// المفاتيح بتتقرأ من .env في جذر المشروع، ولو مش موجودة من admin/.env.local،
// ولو مش موجودة من البيئة نفسها. لازم service role: السكريبت بيكتب في جدول
// محمي بـ RLS، والـ anon key مش هيعرف يكتب.
//
// الكود الفعلي للسحب (Nominatim + Overpass + تحويل الفئات) في
// admin/lib/places/osm.js، وهو نفسه اللي زر «إعادة السحب من OSM» في اللوحة
// بينادي عليه. الملف ده غلاف سطر أوامر حواليه.

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createClient } from '@supabase/supabase-js';

type Env = Record<string, string>;

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..');

// قارئ .env بسيط: KEY=VALUE، والسطر اللي بيبدأ بـ # بيتشال، والعلامات حوالين
// القيمة بتتشال. مفيش أي مكتبة زيادة على المشروع.
function readEnvFile(path: string, into: Env): void {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    return;
  }
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const at = trimmed.indexOf('=');
    if (at < 1) continue;
    const key = trimmed.slice(0, at).trim();
    let value = trimmed.slice(at + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in into)) into[key] = value;
  }
}

function loadEnv(): Env {
  const env: Env = { ...(process.env as Env) };
  // admin/.env.local أولًا؟ لا: جذر المشروع هو اللي بيتكتب في البناء، وبعدين
  // إعدادات اللوحة، وبعدين البيئة. أول قيمة بتفوز.
  const fromProcess = { ...env };
  const merged: Env = {};
  readEnvFile(join(repoRoot, '.env'), merged);
  readEnvFile(join(repoRoot, 'admin', '.env.local'), merged);
  for (const [key, value] of Object.entries(fromProcess)) {
    if (value) merged[key] = value;
  }
  return merged;
}

function pick(env: Env, keys: string[]): string | null {
  for (const key of keys) {
    const value = env[key];
    if (value && !value.includes('your-project-ref') && !value.startsWith('your-')) return value;
  }
  return null;
}

async function main(): Promise<void> {
  const env = loadEnv();
  const url = pick(env, ['SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']);
  const serviceKey = pick(env, ['SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SERVICE_KEY', 'SUPABASE_SECRET_KEY']);

  if (!url || !serviceKey) {
    console.error(
      'محتاج SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY.\n' +
        'حطهم في .env في جذر المشروع (أو admin/.env.local)، ولا تكتبهم في أي ملف بيتعمل commit.',
    );
    process.exitCode = 1;
    return;
  }

  // الموديول مشترك مع لوحة الإدارة، فبنستورده بالمسار النسبي بدل ما نكرر منطق
  // السحب في مكانين. الملف JavaScript، فالأنواع بتتقرا منه مباشرة (allowJs في
  // tsconfig.scripts.json).
  const osm = await import('../admin/lib/places/osm.js');

  // نصف القطر: 6 كم زي ما الطلب، وتقدر توسّعه من غير ما تلمس الكود:
  //   npm run seed:places -- --radius=20000
  // أو PLACES_RADIUS=20000 في البيئة. فوه نفسها فيها 4 أماكن مسمّاة على 6 كم،
  // وعلى 20 كم (دسوق وكفر الشيخ حوالينها) فيه 117.
  const radiusFlag = process.argv.find((arg) => arg.startsWith('--radius'));
  const radiusValue = radiusFlag
    ? Number(radiusFlag.includes('=') ? radiusFlag.split('=')[1] : process.argv[process.argv.indexOf(radiusFlag) + 1])
    : Number(env.PLACES_RADIUS || 0);
  const radius = Number.isFinite(radiusValue) && radiusValue > 0 ? radiusValue : undefined;

  const started = Date.now();
  const pulled = await osm.pullPlaces({ log: (line) => console.log(line), ...(radius ? { radius } : {}) });

  if (pulled.rows.length === 0) {
    console.error('مفيش أماكن رجعت من OSM. مفيش حاجة اتكتبت.');
    process.exitCode = 1;
    return;
  }

  const supabase = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const written = await osm.upsertPlaces(supabase, pulled.rows, {
    onProgress: (done, total) => console.log(`  كتبت ${done}/${total}`),
  });

  const { count, error } = await supabase
    .from('places')
    .select('id', { count: 'exact', head: true })
    .eq('source', 'osm');
  if (error) console.warn(`مش عرفت أعدّ الأماكن: ${error.message}`);

  console.log('');
  console.log(`اتكتب ${written} مكان من ${pulled.rows.length} في ${Math.round((Date.now() - started) / 1000)} ثانية.`);
  if (typeof count === 'number') console.log(`إجمالي أماكن OSM في الجدول: ${count}`);
  console.log(`المركز: ${pulled.center.lat}, ${pulled.center.lng} (${pulled.centerSource})`);
  console.log('العدد لكل فئة:');
  for (const [category, n] of Object.entries(pulled.perCategory).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${osm.CATEGORY_LABEL[category] || category} (${category}): ${n}`);
  }
  if (pulled.skipped.noName) console.log(`اتشال ${pulled.skipped.noName} عنصر من غير اسم.`);
  if (pulled.skipped.noPoint) console.log(`اتشال ${pulled.skipped.noPoint} عنصر من غير إحداثيات.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.stack || error.message : String(error));
  process.exitCode = 1;
});
