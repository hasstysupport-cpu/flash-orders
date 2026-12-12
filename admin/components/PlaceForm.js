'use client';

// فورم المكان: إضافة أو تعديل، مع اختيار الموقع على الخريطة.
// الإحداثيات بتتحط في input مخفي علشان تروح مع الفورم للـ server action.

import { useState } from 'react';

import { savePlace } from '@/app/actions/places';
import SubmitButton from '@/components/SubmitButton';
import PlacePicker from '@/components/PlacePicker';

import { CATEGORIES, CATEGORY_LABEL } from '@/lib/places/osm';

export default function PlaceForm({ place = null }) {
  const [lat, setLat] = useState(place?.lat ?? 31.204941);
  const [lng, setLng] = useState(place?.lng ?? 30.548781);

  return (
    <form action={savePlace} className="flex flex-col gap-3">
      {place?.id ? <input type="hidden" name="id" value={place.id} /> : null}
      <input type="hidden" name="lat" value={lat} />
      <input type="hidden" name="lng" value={lng} />

      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          الاسم العربي
          <input name="name_ar" defaultValue={place?.name_ar || ''} placeholder="مثال: مسجد النور" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          الاسم كما هو (أي لغة)
          <input name="name" defaultValue={place?.name || ''} placeholder="اسم المكان" />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          الاسم بالإنجليزي
          <input name="name_en" defaultValue={place?.name_en || ''} placeholder="English name" dir="ltr" />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs text-muted">
          الفئة
          <select name="category" defaultValue={place?.category || 'other'}>
            {CATEGORIES.map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABEL[key]} ({key})
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          خط العرض (lat)
          <input
            name="lat_display"
            value={lat}
            onChange={(event) => setLat(event.target.value)}
            dir="ltr"
            inputMode="decimal"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted">
          خط الطول (lng)
          <input
            name="lng_display"
            value={lng}
            onChange={(event) => setLng(event.target.value)}
            dir="ltr"
            inputMode="decimal"
          />
        </label>
      </div>

      <PlacePicker lat={Number(lat)} lng={Number(lng)} onChange={({ lat: nextLat, lng: nextLng }) => {
        setLat(nextLat);
        setLng(nextLng);
      }} />

      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" name="is_active" defaultChecked={place ? place.is_active : true} className="w-auto" />
          ظاهر في التطبيق
        </label>
        <SubmitButton>{place?.id ? 'احفظ التعديل' : 'ضيف المكان'}</SubmitButton>
      </div>
    </form>
  );
}
