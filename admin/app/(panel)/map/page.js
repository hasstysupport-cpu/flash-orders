import MapBoard from '@/components/MapBoard';
import { mapData } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function MapPage() {
  const data = await mapData();
  const located = data.couriers.filter((row) => row.lat && row.lng).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">الخريطة</h1>
          <p className="text-xs text-muted">
            الطيارين والمتاجر والمناطق والطلبات الجارية على خريطة واحدة. {located} طيار بموقع محفوظ من {data.couriers.length}.
          </p>
        </div>
        <p className="text-[11px] text-muted">المواقع دي آخر حاجة الطيار بعتها، مش تتبع لحظي مستمر</p>
      </div>

      <MapBoard data={data} />
    </div>
  );
}
