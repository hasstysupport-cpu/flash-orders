import Link from 'next/link';

import { togglePlace } from '@/app/actions/places';
import KmlImport from '@/components/KmlImport';
import PlaceForm from '@/components/PlaceForm';
import ReseedButton from '@/components/ReseedButton';
import SubmitButton from '@/components/SubmitButton';
import { Badge, Card, EmptyRow, Table } from '@/components/ui';
import { listPlaces, placeStats } from '@/lib/places/data';
import { CATEGORIES, CATEGORY_LABEL } from '@/lib/places/osm';

export const dynamic = 'force-dynamic';

const SOURCE_LABEL = { osm: 'OSM', manual: 'مضاف بإيد', kml: 'KML' };

export default async function PlacesPage({ searchParams }) {
  const params = await searchParams;
  const q = String(params?.q || '');
  const cat = String(params?.cat || '');

  const [places, stats] = await Promise.all([listPlaces({ q, category: cat }), placeStats()]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold">أماكن فوه</h1>
        <p className="text-xs text-muted">
          {stats.total} مكان: {stats.active} ظاهر في التطبيق، و{stats.hidden} مخفي. المصادر:{' '}
          {Object.entries(stats.perSource)
            .map(([source, count]) => `${SOURCE_LABEL[source] || source} ${count}`)
            .join(' · ') || 'مفيش'}
          . كل ده من OpenStreetMap أو مضاف بإيدك، ومفيش أي حاجة من جوجل.
        </p>
      </div>

      <Card>
        <form className="grid grid-cols-1 gap-2 md:grid-cols-4" action="/places">
          <input name="q" defaultValue={q} placeholder="دوّر بالاسم (عربي أو إنجليزي)" />
          <select name="cat" defaultValue={cat}>
            <option value="">كل الفئات</option>
            {CATEGORIES.map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABEL[key]} ({stats.perCategory[key] || 0})
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white">
            بحث
          </button>
          {q || cat ? (
            <Link href="/places" className="self-center text-xs text-muted underline">
              شيل الفلتر
            </Link>
          ) : null}
        </form>
      </Card>

      <Table head={['الاسم', 'الفئة', 'المصدر', 'الإحداثيات', 'حالة', 'إجراء']}>
        {places.length === 0 ? (
          <EmptyRow colSpan={6}>مفيش أماكن مطابقة. جرّب بحث تاني، أو اسحب من OSM تحت.</EmptyRow>
        ) : (
          places.map((place) => (
            <tr key={place.id}>
              <td>
                <div className="flex flex-col">
                  <span className="font-semibold">{place.name_ar || place.name}</span>
                  {place.name_en ? (
                    <span className="text-[11px] text-muted" dir="ltr">
                      {place.name_en}
                    </span>
                  ) : null}
                </div>
              </td>
              <td>
                <Badge tone="neutral">{CATEGORY_LABEL[place.category] || place.category}</Badge>
              </td>
              <td className="text-xs text-muted">{SOURCE_LABEL[place.source] || place.source}</td>
              <td dir="ltr" className="text-xs text-muted">
                {Number(place.lat).toFixed(5)}, {Number(place.lng).toFixed(5)}
              </td>
              <td>
                <Badge tone={place.is_active ? 'ok' : 'warn'}>{place.is_active ? 'ظاهر' : 'مخفي'}</Badge>
              </td>
              <td>
                <div className="flex items-center gap-2">
                  <Link href={`/places/${place.id}`} className="text-xs font-semibold text-accent underline">
                    تعديل
                  </Link>
                  <form action={togglePlace}>
                    <input type="hidden" name="id" value={place.id} />
                    <input type="hidden" name="is_active" value={place.is_active ? '' : 'on'} />
                    <SubmitButton variant="ghost">{place.is_active ? 'اخفيه' : 'اظهره'}</SubmitButton>
                  </form>
                </div>
              </td>
            </tr>
          ))
        )}
      </Table>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <p className="mb-3 text-sm font-semibold">ضيف مكان بإيدك</p>
          <PlaceForm />
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <p className="mb-3 text-sm font-semibold">استيراد KML / KMZ</p>
            <KmlImport />
          </Card>

          <Card>
            <p className="mb-3 text-sm font-semibold">تحديث من OpenStreetMap</p>
            <ReseedButton />
          </Card>
        </div>
      </div>
    </div>
  );
}
