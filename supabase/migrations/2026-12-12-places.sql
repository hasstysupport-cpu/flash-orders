-- أماكن فوه: كل مكان ليه اسم في المدينة، في جدول واحد.
--
-- المصدر هو OpenStreetMap، وبيتسحب بسكريبت scripts/seed-places.ts أو من زر
-- «إعادة السحب من OSM» في اللوحة. مفيش أي حاجة هنا جاية من جوجل، لا سحب ولا
-- تخزين: بيانات OSM بترخيص ODbL ومسموح تخزينها مع ذكر المصدر.
--
-- القراءة مفتوحة لأي حد بس للأماكن المفعّلة (is_active). الكتابة للأدمن بس،
-- بنفس آلية الصلاحيات اللي في المشروع: دالة is_admin() اللي بتقرأ profiles.role.

create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  osm_type text,
  osm_id bigint,
  name text,
  name_ar text,
  name_en text,
  category text not null,
  lat double precision not null,
  lng double precision not null,
  tags jsonb not null default '{}'::jsonb,
  source text not null default 'osm',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint places_source_check check (source in ('osm', 'manual', 'kml')),
  constraint places_category_check check (
    category in ('food', 'health', 'education', 'worship', 'shopping', 'services', 'transport', 'leisure', 'other')
  ),
  constraint places_lat_check check (lat between -90 and 90),
  constraint places_lng_check check (lng between -180 and 180)
);

comment on table public.places is
  'أماكن مدينة فوه من OpenStreetMap وأماكن مضافة بإيد الأدمن وملفات KML. المصدر مكتوب في عمود source.';
comment on column public.places.tags is 'الـ tags الأصلية من OSM كما هي، علشان نعرف المكان اتاخد من أنهي تصنيف بعدين.';

-- مفتاح واحد لكل عنصر OSM: السكريبت بيتشغل أكتر من مرة، والـ upsert بيمسك السطر ده.
-- الأماكن المضافة بإيد أو من KML مالهاش osm_type/osm_id، والقيم الفاضية (null)
-- مسموح منها أي عدد في الفهرس الفريد، فمش بتتعارض.
create unique index if not exists places_osm_key on public.places (osm_type, osm_id);
create index if not exists places_category_idx on public.places (category);
create index if not exists places_lat_lng_idx on public.places (lat, lng);

drop trigger if exists places_touch_updated_at on public.places;
create trigger places_touch_updated_at
  before update on public.places
  for each row execute function public.touch_updated_at();

alter table public.places enable row level security;

drop policy if exists places_select_active on public.places;
create policy places_select_active on public.places
  for select to anon, authenticated
  using (is_active);

drop policy if exists places_admin_all on public.places;
create policy places_admin_all on public.places
  for all to authenticated
  using (is_admin())
  with check (is_admin());

-- ---------------------------------------------------------------------------
-- تطبيع الحروف العربية
-- ---------------------------------------------------------------------------
-- «ابو دراز» و«أبو دراز» و«أَبُو دَرَاز» نفس الحاجة لما بنبحث. التطبيع ده هو
-- نفسه في التطبيق (src/lib/places.js) وفي السكريبت، علشان البحث المحلي
-- (أوفلاين) يرجع نفس نتيجة البحث على السيرفر.
create or replace function public.arabic_normalize(value text)
returns text
language sql
immutable
set search_path = public
as $$
  select lower(
    regexp_replace(
      translate(
        coalesce(value, ''),
        'أإآٱىة',
        'اااايه'
      ),
      '[ًٌٍَُِّْٰـ]',
      '',
      'g'
    )
  );
$$;

comment on function public.arabic_normalize(text) is
  'تطبيع عربي للبحث: أ إ آ ٱ ← ا، ى ← ي، ة ← ه، وشيل التشكيل والتطويل.';

-- ---------------------------------------------------------------------------
-- البحث
-- ---------------------------------------------------------------------------
-- بحث بالاسم، واختياريًا بفئة واحدة. الفاضي (أو null) بيرجع أول lim مكان في
-- الفئة، علشان الشاشة تبقى مليانة قبل ما المستخدم يكتب حرف.
create or replace function public.search_places(q text, cat text default null, lim int default 20)
returns setof public.places
language sql
stable
set search_path = public
as $$
  with needle as (
    select nullif(public.arabic_normalize(btrim(q)), '') as n
  )
  select p.*
  from public.places p, needle
  where p.is_active
    and (cat is null or p.category = cat)
    and (
      needle.n is null
      or public.arabic_normalize(p.name) like '%' || needle.n || '%'
      or public.arabic_normalize(p.name_ar) like '%' || needle.n || '%'
      or public.arabic_normalize(p.name_en) like '%' || needle.n || '%'
    )
  order by
    case
      when needle.n is null then 3
      when public.arabic_normalize(p.name_ar) = needle.n then 0
      when public.arabic_normalize(p.name_ar) like needle.n || '%' then 1
      when public.arabic_normalize(p.name) like needle.n || '%' then 2
      else 3
    end,
    length(coalesce(p.name_ar, p.name, '')),
    p.name_ar
  limit greatest(1, least(coalesce(lim, 20), 100));
$$;

comment on function public.search_places(text, text, int) is
  'بحث في أماكن فوه بالاسم بعد تطبيع الحروف العربية، مع فلتر فئة اختياري.';
