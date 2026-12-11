'use client';

// The operations map: couriers, stores, areas and the orders in flight, on one
// real map, with the list beside it.
//
// Leaflet comes from unpkg (the same library the app's map already loads) and
// the tiles are Esri's dark canvas, which needs no key. Anything without a
// coordinate is left off the map and counted in the strip instead of being
// dropped silently, so an empty map always says why it is empty.

import { useEffect, useMemo, useRef, useState } from 'react';

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';

function loadLeaflet() {
  if (window.L) return Promise.resolve(window.L);

  if (!document.querySelector('link[data-leaflet]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = LEAFLET_CSS;
    link.dataset.leaflet = '1';
    document.head.appendChild(link);
  }

  if (!window.__leafletLoading) {
    window.__leafletLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = LEAFLET_JS;
      script.async = true;
      script.onload = () => resolve(window.L);
      script.onerror = () => reject(new Error('leaflet failed to load'));
      document.head.appendChild(script);
    });
  }

  return window.__leafletLoading;
}

const STATUS_LABEL = {
  placed: 'طلب جديد',
  accepted: 'اتقبل',
  preparing: 'بيتجهز',
  on_the_way: 'في الطريق',
};

export default function MapBoard({ data }) {
  const mapRef = useRef(null);
  const mapBox = useRef(null);
  const layers = useRef({ couriers: [], stores: [], areas: [] });
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [focusId, setFocusId] = useState(null);
  const [showStores, setShowStores] = useState(true);
  const [showAreas, setShowAreas] = useState(false);

  const located = useMemo(() => data.couriers.filter((row) => row.lat && row.lng), [data.couriers]);
  const online = useMemo(() => data.couriers.filter((row) => row.online), [data.couriers]);
  const onTrip = useMemo(() => data.couriers.filter((row) => row.trip), [data.couriers]);
  const missing = data.couriers.length - located.length;

  useEffect(() => {
    let cancelled = false;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !mapBox.current) return;

        const map = L.map(mapBox.current, { zoomControl: true, attributionControl: true }).setView(
          [data.centre.lat, data.centre.lng],
          13,
        );

        L.tileLayer(TILES, {
          maxZoom: 19,
          attribution: '&copy; Esri, HERE, Garmin, OpenStreetMap contributors',
        }).addTo(map);

        mapRef.current = { L, map };
        setReady(true);
      })
      .catch((caught) => setError(caught.message));

    return () => {
      cancelled = true;
      if (mapRef.current?.map) {
        mapRef.current.map.remove();
        mapRef.current = null;
      }
    };
  }, [data.centre.lat, data.centre.lng]);

  // Markers are redrawn whenever the data changes; the map itself is never
  // rebuilt, so the view the operator set stays where he put it.
  useEffect(() => {
    const current = mapRef.current;
    if (!ready || !current) return;
    const { L, map } = current;

    for (const marker of [...layers.current.couriers, ...layers.current.stores, ...layers.current.areas]) {
      marker.remove();
    }
    layers.current = { couriers: [], stores: [], areas: [] };

    for (const area of data.areas) {
      const marker = L.circleMarker([area.lat, area.lng], {
        radius: 5,
        color: '#6E6E78',
        weight: 1,
        fillColor: '#0A0A0B',
        fillOpacity: 0.85,
      })
        .addTo(map)
        .bindTooltip(`منطقة ${area.name}`, { direction: 'top' });
      layers.current.areas.push(marker);
    }

    for (const store of data.stores) {
      if (!store.lat || !store.lng) continue;
      const marker = L.circleMarker([store.lat, store.lng], {
        radius: 6,
        color: '#D92129',
        weight: 2,
        fillColor: '#D92129',
        fillOpacity: 0.55,
      })
        .addTo(map)
        .bindTooltip(`${store.name}${store.area ? ` — ${store.area}` : ''}`, { direction: 'top' });
      layers.current.stores.push(marker);
    }

    for (const courier of located) {
      const marker = L.circleMarker([courier.lat, courier.lng], {
        radius: courier.trip ? 9 : 7,
        color: courier.trip ? '#FDBD03' : courier.online ? '#3DD68C' : '#6E6E78',
        weight: 3,
        fillColor: courier.trip ? '#FDBD03' : courier.online ? '#3DD68C' : '#26262C',
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindTooltip(
          `${courier.name} — ${courier.trip ? `في طلب من ${courier.trip.shop}` : courier.online ? 'متاح' : 'أوفلاين'}`,
          { direction: 'top' },
        );
      marker.on('click', () => setFocusId(courier.id));
      layers.current.couriers.push(marker);
    }
  }, [ready, data.areas, data.stores, located]);

  useEffect(() => {
    if (!focusId || !mapRef.current) return;
    const courier = data.couriers.find((row) => row.id === focusId);
    if (courier?.lat && courier?.lng) {
      mapRef.current.map.setView([courier.lat, courier.lng], 16, { animate: true });
    }
  }, [focusId, data.couriers]);

  useEffect(() => {
    const current = mapRef.current;
    if (!ready || !current) return;
    for (const marker of layers.current.stores) {
      if (showStores) marker.addTo(current.map);
      else marker.remove();
    }
  }, [showStores, ready]);

  useEffect(() => {
    const current = mapRef.current;
    if (!ready || !current) return;
    for (const marker of layers.current.areas) {
      if (showAreas) marker.addTo(current.map);
      else marker.remove();
    }
  }, [showAreas, ready]);

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="relative overflow-hidden rounded-xl border border-line bg-card" style={{ minHeight: 520 }}>
        <div ref={mapBox} className="h-full w-full" style={{ minHeight: 520 }} />
        {!ready && !error ? (
          <div className="absolute inset-0 flex items-center justify-center bg-paper/60 text-xs text-muted">
            بنحمّل الخريطة...
          </div>
        ) : null}
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center bg-paper/80 px-6 text-center text-xs text-red-300">
            الخريطة مش راضية تفتح: {error}
          </div>
        ) : null}

        <div className="absolute bottom-3 left-3 z-[500] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowStores((value) => !value)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
              showStores ? 'border-red-500/60 bg-red-500/20 text-red-200' : 'border-line bg-card text-muted'
            }`}
          >
            المتاجر ({data.stores.filter((row) => row.lat).length})
          </button>
          <button
            type="button"
            onClick={() => setShowAreas((value) => !value)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
              showAreas ? 'border-line bg-raised text-ink' : 'border-line bg-card text-muted'
            }`}
          >
            المناطق ({data.areas.length})
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-line bg-card p-3">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div>
              <p className="text-xl font-extrabold text-emerald-300">{online.length}</p>
              <p className="text-[11px] text-muted">شغال</p>
            </div>
            <div>
              <p className="text-xl font-extrabold text-accent">{onTrip.length}</p>
              <p className="text-[11px] text-muted">في طلب</p>
            </div>
            <div>
              <p className="text-xl font-extrabold">{data.orders.length}</p>
              <p className="text-[11px] text-muted">طلبات جارية</p>
            </div>
            <div>
              <p className="text-xl font-extrabold">{data.stores.length}</p>
              <p className="text-[11px] text-muted">متجر</p>
            </div>
          </div>
          {missing > 0 ? (
            <p className="mt-2 border-t border-line pt-2 text-[11px] leading-5 text-muted">
              {missing} طيار من غير موقع محفوظ، مش على الخريطة. الموقع بيتكتب لما الطيار يفتح لوحة الطيار ويضغط
              «ابدأ الشغل».
            </p>
          ) : null}
        </div>

        <div className="max-h-[420px] overflow-y-auto rounded-xl border border-line bg-card">
          {data.couriers.length === 0 ? (
            <p className="p-3 text-xs text-muted">مفيش طيارين مسجلين</p>
          ) : (
            data.couriers.map((courier) => (
              <button
                key={courier.id}
                type="button"
                onClick={() => setFocusId(courier.id)}
                className={`flex w-full items-center gap-2 border-b border-line px-3 py-2 text-right last:border-b-0 ${
                  focusId === courier.id ? 'bg-raised' : ''
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    backgroundColor: courier.trip ? '#FDBD03' : courier.online ? '#3DD68C' : '#4b4b53',
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-semibold">{courier.name}</span>
                  <span className="block truncate text-[11px] text-muted">
                    {courier.trip
                      ? `في طلب من ${courier.trip.shop}`
                      : courier.online
                        ? 'متاح للطلبات'
                        : courier.lat
                          ? 'أوفلاين، آخر موقع محفوظ'
                          : 'من غير موقع'}
                  </span>
                </span>
                {courier.lat ? <span className="text-[10px] text-muted">📍</span> : null}
              </button>
            ))
          )}
        </div>

        <div className="rounded-xl border border-line bg-card p-3">
          <p className="mb-2 text-xs font-semibold">طلبات جارية</p>
          {data.orders.length === 0 ? (
            <p className="text-[11px] text-muted">مفيش طلبات جارية دلوقتي</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {data.orders.slice(0, 8).map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate text-muted">{order.shop || 'طلب'}</span>
                  <span className="shrink-0 rounded-full bg-raised px-2 py-0.5 text-[10px] text-accent">
                    {STATUS_LABEL[order.status] || order.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
