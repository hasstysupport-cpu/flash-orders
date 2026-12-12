'use client';

// استيراد KML أو KMZ (تصدير من Google My Maps): معاينة الأول، وبعدين حفظ.
// مفيش أي حاجة بتتكتب قبل ما الأدمن يشوف الأماكن ويوافق.

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { commitKml, previewKml } from '@/app/actions/places';

import { CATEGORIES, CATEGORY_LABEL } from '@/lib/places/osm';

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.onerror = () => reject(new Error('مش عارفين نقرا الملف.'));
    reader.readAsDataURL(file);
  });
}

export default function KmlImport() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(null);
  const [category, setCategory] = useState('other');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const pick = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    setMessage('');
    setPreview(null);
    try {
      const base64 = await toBase64(file);
      const result = await previewKml({ base64, filename: file.name });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPreview(result);
    } catch (failure) {
      setError(failure?.message || 'الملف مش مقروء.');
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (!preview) return;
    setBusy(true);
    setError('');
    try {
      const result = await commitKml({ places: preview.places, category });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setMessage(`اتحفظ ${result.written} مكان من الملف.`);
      setPreview(null);
      router.refresh();
    } catch (failure) {
      setError(failure?.message || 'الحفظ فشل.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs text-muted">
        من Google My Maps: ⋮ ← تنزيل ← KML (أو KMZ). بناخد كل Placemark فيها نقطة، وبنسمّي المصدر kml.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <input type="file" accept=".kml,.kmz,application/vnd.google-earth.kml+xml" onChange={pick} className="text-xs" />
        <label className="flex items-center gap-2 text-xs text-muted">
          فئة الاستيراد
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            {CATEGORIES.map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABEL[key]}
              </option>
            ))}
          </select>
        </label>
        {busy ? <span className="text-xs text-muted">…</span> : null}
      </div>

      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      {message ? <p className="text-xs text-emerald-600">{message}</p> : null}

      {preview ? (
        <div className="flex flex-col gap-2">
          <p className="text-xs text-muted">
            معاينة: {preview.places.length} مكان من {preview.total} عنصر في الملف
            {preview.skipped ? ` (${preview.skipped} عنصر من غير نقطة أو اسم)` : ''}.
          </p>
          <div className="max-h-56 overflow-auto rounded-lg border border-line">
            <table>
              <thead>
                <tr>
                  <th>الاسم</th>
                  <th>الإحداثيات</th>
                </tr>
              </thead>
              <tbody>
                {preview.places.slice(0, 50).map((place, index) => (
                  <tr key={`${place.name}-${index}`}>
                    <td>{place.name}</td>
                    <td dir="ltr" className="text-xs text-muted">
                      {place.lat}, {place.lng}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div>
            <button
              type="button"
              onClick={save}
              disabled={busy}
              className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              احفظ {preview.places.length} مكان
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
