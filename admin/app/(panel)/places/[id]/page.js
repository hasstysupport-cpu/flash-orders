import Link from 'next/link';
import { notFound } from 'next/navigation';

import { togglePlace } from '@/app/actions/places';
import PlaceForm from '@/components/PlaceForm';
import SubmitButton from '@/components/SubmitButton';
import { Badge, Card } from '@/components/ui';
import { getPlace } from '@/lib/places/data';
import { CATEGORY_LABEL } from '@/lib/places/osm';

export const dynamic = 'force-dynamic';

export default async function PlacePage({ params }) {
  const { id } = await params;
  const place = await getPlace(id);
  if (!place) notFound();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <Link href="/places" className="text-xs text-muted underline">
            ← أماكن فوه
          </Link>
          <h1 className="mt-1 text-xl font-bold">{place.name_ar || place.name}</h1>
          <p className="text-xs text-muted">
            {CATEGORY_LABEL[place.category] || place.category} · المصدر {place.source}
            {place.osm_type ? ` · ${place.osm_type}/${place.osm_id}` : ''} · آخر تعديل{' '}
            {new Date(place.updated_at).toLocaleString('ar-EG')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={place.is_active ? 'ok' : 'warn'}>{place.is_active ? 'ظاهر في التطبيق' : 'مخفي'}</Badge>
          <form action={togglePlace}>
            <input type="hidden" name="id" value={place.id} />
            <input type="hidden" name="is_active" value={place.is_active ? '' : 'on'} />
            <SubmitButton variant="ghost">{place.is_active ? 'اخفيه' : 'اظهره'}</SubmitButton>
          </form>
        </div>
      </div>

      <Card>
        <PlaceForm place={place} />
      </Card>

      <p className="text-[11px] text-muted">
        مكان من OpenStreetMap بيتحدّث لوحده لما السحب يتشغّل تاني (بالاسم والفئة من OSM). لو عدّلت الاسم هنا،
        السحب الجاي هيرجّع الاسم اللي في OSM — علشان كده الأماكن اللي عايز تسميتها تفضل زي ما هي، خليها بإيدك
        أو من KML.
      </p>
    </div>
  );
}
