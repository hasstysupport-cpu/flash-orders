# Flash (فلاش) — أوامر التشغيل

## ١. المفاتيح
```bash
cp .env.example .env          # وحط EXPO_PUBLIC_SUPABASE_URL و EXPO_PUBLIC_SUPABASE_ANON_KEY
cp admin/.env.example admin/.env.local   # وزوّد SUPABASE_SERVICE_ROLE_KEY
```
السكريبت محتاج `SUPABASE_SERVICE_ROLE_KEY` في `.env` أو في `admin/.env.local` (مش في التطبيق).

## ٢. قاعدة البيانات
شغّل الـ migration الجديدة على المشروع (`supabase/migrations/2026-12-12-places.sql`):
```bash
supabase db push
```
أو الصق الملف في SQL Editor في Supabase. بيعمل جدول `places`، والفهارس، والـ RLS، ودالة البحث `search_places`.

## ٣. أماكن فوه من OpenStreetMap
```bash
npm install
npm run seed:places
```
بيقرا المركز من Nominatim، وبيسحب من Overpass على ٦ كم، وبيكتب بـ upsert. الأمر بيطبع عدد الأماكن لكل فئة.

## ٤. التطبيق
```bash
npm install
npx expo prebuild -p android --no-install   # MapLibre وSQLite موديولات native
npm run android
```
الخريطة محتاجة **development build** (EAS أو APK من GitHub Actions) — مش شغالة على Expo Go.
شاشة الأماكن: من القايمة الجانبية ← «أماكن فوه»، وإعدادات التحميل الأوفلاين من زرار الإعدادات جواها.

## ٥. لوحة الإدارة
```bash
cd admin && npm install && npm run dev
```
صفحة الأماكن: `/places` (بحث، فلتر فئة، إضافة، تعديل، إخفاء، استيراد KML/KMZ، وإعادة السحب من OSM).

## ٦. الأنواع وفحص TypeScript
```bash
npm run typecheck
supabase gen types typescript --project-id bbufyzatmeuhjmkoqrmc --schema public > supabase/database.types.ts
```
