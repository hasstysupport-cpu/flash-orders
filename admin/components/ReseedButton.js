'use client';

// زر «إعادة السحب من OSM»: بينادي نفس الموديول اللي السكريبت بينادي عليه،
// على السيرفر. بياخد لحد نص دقيقة، فالزر بيقول إنه شغال.

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { reseedFromOsm } from '@/app/actions/places';

import { CATEGORY_LABEL } from '@/lib/places/osm';

export default function ReseedButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const run = async () => {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const response = await reseedFromOsm();
      if (!response.ok) {
        setError(response.error);
        return;
      }
      setResult(response);
      router.refresh();
    } catch (failure) {
      setError(failure?.message || 'السحب فشل.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {busy ? 'بنسحب من OSM…' : 'إعادة السحب من OSM'}
        </button>
        <p className="text-[11px] text-muted">
          Nominatim للمركز + Overpass على 6 كم حواليه. نفس الأوامر اللي في <code dir="ltr">npm run seed:places</code>.
        </p>
      </div>

      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      {result ? (
        <div className="text-xs text-muted">
          <p className="text-emerald-600">اتكتب {result.written} مكان.</p>
          <p>
            المركز: {result.center.lat}, {result.center.lng} ({result.centerSource}) — اتشال{' '}
            {result.skipped.noName} عنصر من غير اسم.
          </p>
          <p>
            {Object.entries(result.perCategory)
              .sort((a, b) => b[1] - a[1])
              .map(([key, count]) => `${CATEGORY_LABEL[key] || key}: ${count}`)
              .join(' · ')}
          </p>
        </div>
      ) : null}
    </div>
  );
}
