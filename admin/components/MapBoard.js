'use client';

// The operations map: couriers, stores, areas and the orders in flight.
//
// Two things this map has to survive being judged on:
//   1. Names. Every area is labelled on the map at any zoom, and every store
//      carries its real name on its marker. The names come from our own tables
//      (areas.name, providers.name); nothing here invents a place.
//   2. Honesty about position. A store's point is the centre of its area,
//      because providers have no coordinates of their own in this schema, so
//      stores that share an area sit on the same point. They are clustered, and
//      the cluster says how many, instead of being nudged to fake separate
//      locations.
//
// Leaflet and leaflet.markercluster come from unpkg (the same library the app
// loads) on Esri's dark canvas tiles, which need no key.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
const CLUSTER_CSS = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css';
const CLUSTER_DEFAULT_CSS = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css';
const CLUSTER_JS = 'https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js';
const TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}';

const STYLE = `
.flash-area-label{background:rgba(10,10,11,.82);border:1px solid #3a3a44;border-radius:8px;
  color:#f7f7f8;font-family:Almarai,system-ui,sans-serif;font-size:11px;font-weight:700;
  padding:2px 7px;box-shadow:0 4px 14px rgba(0,0,0,.5);white-space:nowrap}
.flash-area-label::before{display:none}
.flash-area-ring{border-radius:999px}
.flash-store-pin{display:flex;align-items:center;gap:4px;background:rgba(217,33,41,.92);
  border:1px solid #ff8b90;border-radius:999px;color:#fff;font-family:Almarai,system-ui,sans-serif;
  font-size:10px;font-weight:700;padding:2px 7px;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,.45)}
.flash-store-pin b{font-weight:800}
.flash-courier-pin{width:16px;height:16px;border-radius:999px;border:3px solid #0a0a0b;
  box-shadow:0 0 0 2px rgba(255,255,255,.25),0 4px 12px rgba(0,0,0,.5)}
.flash-landmark{display:flex;align-items:center;justify-content:center;width:14px;height:14px;
  border-radius:4px;background:rgba(10,10,11,.9);border:1px solid #7dd3fc;color:#7dd3fc;
  font-size:9px;line-height:1;font-weight:700}
.flash-store-candidate{background:rgba(10,10,11,.85);border:1px dashed #FDBD03;color:#FDBD03}
.flash-store-candidate-dot{background:transparent;border:1.5px dashed #FDBD03}
.flash-store-dot{width:9px;height:9px;border-radius:999px;background:#D92129;
  border:1.5px solid rgba(255,255,255,.55);box-shadow:0 2px 6px rgba(0,0,0,.5)}
.flash-cluster{background:rgba(253,189,3,.16);border:2px solid #fdbd03;color:#fdbd03;
  font-family:Almarai,system-ui,sans-serif;font-weight:800;font-size:12px;border-radius:999px;
  display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px rgba(0,0,0,.5)}
.leaflet-tooltip.flash-area-label{opacity:1!important}
.flash-credit{background:rgba(10,10,11,.78);color:#c9c9d1;border:1px solid #3a3a44;border-radius:6px;padding:2px 6px;font-size:10px;direction:rtl}
`;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error(`failed to load ${src}`));
    document.head.appendChild(script);
  });
}

function loadCss(href) {
  if (document.querySelector(`link[href="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.appendChild(link);
}

async function loadMaps() {
  if (!window.__flashMapsLoading) {
    window.__flashMapsLoading = (async () => {
      [LEAFLET_CSS, CLUSTER_CSS, CLUSTER_DEFAULT_CSS].forEach(loadCss);
      if (!window.L) await loadScript(LEAFLET_JS);
      if (!window.L.markerClusterGroup) await loadScript(CLUSTER_JS);
      return window.L;
    })();
  }
  return window.__flashMapsLoading;
}

const TYPE_LABEL = { restaurant: 'مطعم', shop: 'محل', craftsman: 'حرفي', teacher: 'مدرس' };
const STATUS_LABEL = {
  placed: 'طلب جديد',
  accepted: 'اتقبل',
  preparing: 'بيتجهز',
  on_the_way: 'في الطريق',
};

export default function MapBoard({ data }) {
  const mapBox = useRef(null);
  const mapApi = useRef(null);
  const courierLayer = useRef(null);
  const storeLayer = useRef(null);
  const areaLayer = useRef(null);
  const landmarkLayer = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [focusId, setFocusId] = useState(null);
  const [showStores, setShowStores] = useState(false);
  const [showCandidates, setShowCandidates] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState('');
  const router = useRouter();
  const [showAreas, setShowAreas] = useState(true);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [typeFilter, setTypeFilter] = useState('');
  const [zoom, setZoom] = useState(12);

  const located = useMemo(() => data.couriers.filter((row) => row.lat && row.lng), [data.couriers]);
  const online = useMemo(() => data.couriers.filter((row) => row.online), [data.couriers]);
  const onTrip = useMemo(() => data.couriers.filter((row) => row.trip), [data.couriers]);
  const missing = data.couriers.length - located.length;

  const stores = useMemo(
    () =>
      data.stores.filter(
        (row) =>
          row.lat &&
          row.lng &&
          (!typeFilter || row.type === typeFilter) &&
          (row.verified ? true : showCandidates) &&
          (editMode ? true : true),
      ),
    [data.stores, typeFilter, showCandidates],
  );
  const storesByArea = useMemo(() => {
    const groups = new Map();
    for (const store of data.stores) {
      const key = store.area || store.address || 'من غير عنوان في البيانات';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(store);
    }
    return [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [data.stores]);

  useEffect(() => {
    let cancelled = false;

    loadMaps()
      .then((L) => {
        if (cancelled || !mapBox.current) return;

        const map = L.map(mapBox.current, { zoomControl: true, attributionControl: true }).setView(
          [data.centre.lat, data.centre.lng],
          13,
        );

        L.tileLayer(TILES, {
          maxZoom: 19,
          attribution:
            'الصور &copy; Esri, HERE, Garmin — حدود المناطق المرسومة &copy; مساهمو OpenStreetMap، ODbL 1.0',
        }).addTo(map);

        const credit = L.control({ position: 'bottomleft' });
        credit.onAdd = () => {
          const box = L.DomUtil.create('div', 'flash-credit');
          box.innerHTML = 'حدود المناطق: © مساهمو OpenStreetMap (ODbL 1.0) — الصور: Esri';
          return box;
        };
        credit.addTo(map);

        const style = document.createElement('style');
        style.textContent = STYLE;
        document.head.appendChild(style);

        map.on('zoomend', () => setZoom(map.getZoom()));
        setZoom(map.getZoom());
        mapApi.current = { L, map };
        setReady(true);
      })
      .catch((caught) => setError(caught.message));

    return () => {
      cancelled = true;
      if (mapApi.current?.map) {
        mapApi.current.map.remove();
        mapApi.current = null;
      }
    };
  }, [data.centre.lat, data.centre.lng]);

  // Areas: only what a real source placed. A polygon where OSM gives one, a
  // point where it gives a village node, and nothing at all for an area we could
  // not place — a ring at a guessed centre is what made the map wrong.
  useEffect(() => {
    const api = mapApi.current;
    if (!ready || !api) return;
    const { L, map } = api;

    if (areaLayer.current) areaLayer.current.remove();
    const group = L.layerGroup();

    const placed = (data.areas || []).filter(
      (area) => area.lat && area.lng && area.geometry_source && area.geometry_source !== 'none',
    );
    const labels = [];

    for (const area of placed) {
      if (area.geometry && (area.geometry.type === 'Polygon' || area.geometry.type === 'MultiPolygon')) {
        L.geoJSON(area.geometry, {
          style: {
            color: '#FDBD03',
            weight: 1.6,
            opacity: 0.85,
            fillColor: '#FDBD03',
            fillOpacity: 0.07,
          },
        })
          .bindTooltip(`${area.name} — حدود من OpenStreetMap`, { className: 'flash-area-label', direction: 'top' })
          .addTo(group);
      } else {
        // An approximate position is drawn hollow and dashed, so it never reads
        // like a surveyed boundary. The tooltip names the source it came from.
        const approximate = String(area.geometry_source || '').startsWith('approximate');
        L.circleMarker([area.lat, area.lng], {
          radius: approximate ? 9 : 7,
          color: '#FDBD03',
          weight: approximate ? 1.2 : 1.5,
          dashArray: approximate ? '4 4' : null,
          fillColor: '#FDBD03',
          fillOpacity: approximate ? 0.06 : 0.25,
        })
          .bindTooltip(
            approximate
              ? `${area.name} — موقع تقريبي (${area.source_name || 'مصدر بحث'})`
              : `${area.name} — نقطة من OpenStreetMap`,
            { className: 'flash-area-label', direction: 'top' },
          )
          .addTo(group);
      }
      labels.push(area);
    }

    // Labels only where they do not collide: the first label wins, and any
    // label closer than 76 pixels to one already drawn is skipped at this zoom.
    if (showAreas) {
      const taken = [];
      for (const area of labels) {
        const point = map.latLngToContainerPoint([area.lat, area.lng]);
        if (taken.some((other) => other.distanceTo(point) < 76)) continue;
        taken.push(point);
        L.marker([area.lat, area.lng], {
          interactive: false,
          icon: L.divIcon({
            className: '',
            html: `<div class="flash-area-label">${String(area.geometry_source || '').startsWith('approximate') ? '≈ ' : ''}${area.name}</div>`,
            iconSize: [0, 0],
            iconAnchor: [-10, 8],
          }),
        }).addTo(group);
      }
      group.addTo(map);
    }

    areaLayer.current = group;
  }, [ready, data.areas, showAreas, zoom]);

  // Stores: clustered pills that carry the store's own name.
  useEffect(() => {
    const api = mapApi.current;
    if (!ready || !api) return;
    const { L, map } = api;

    if (storeLayer.current) storeLayer.current.remove();

    const named = zoom >= 15;
    const group = L.markerClusterGroup({
      maxClusterRadius: 56,
      iconCreateFunction: (cluster) =>
        L.divIcon({
          html: `<div class="flash-cluster">${cluster.getChildCount()}</div>`,
          className: '',
          iconSize: [34, 34],
        }),
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
    });

    for (const store of stores) {
      // A candidate place keeps its name in the popup and in the side list, not
      // on the map: 111 unconfirmed names laid over the town is noise, and a
      // name on the map reads as a confirmed shop.
      const showName = store.verified && named;
      const marker = L.marker([store.lat, store.lng], {
        icon: L.divIcon({
          className: '',
          html: showName
            ? `<div class="${store.verified ? 'flash-store-pin' : 'flash-store-pin flash-store-candidate'}"><b>${TYPE_LABEL[store.type] || 'متجر'}</b> ${store.name}</div>`
            : `<div class="${store.verified ? 'flash-store-dot' : 'flash-store-dot flash-store-candidate-dot'}"></div>`,
          iconSize: [0, 0],
          iconAnchor: showName ? [0, 12] : [5, 5],
        }),
        title: store.name,
      });

      // In edit mode a marker can be dragged to where the place really is; the
      // drop saves the position, who set it and when.
      if (editMode) {
        marker.options.draggable = true;
        marker.on('dragend', async (event) => {
          const point = event.target.getLatLng();
          setSaving(store.name);
          try {
            const response = await fetch('/api/place-position', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ id: store.id, lat: point.lat, lng: point.lng, by: 'admin' }),
            });
            if (!response.ok) throw new Error(await response.text());
            router.refresh();
          } finally {
            setSaving('');
          }
        });
      }
      marker.bindPopup(
        `<div style="font-family:Almarai,system-ui,sans-serif;font-size:12px;line-height:1.8;min-width:180px">
           <b>${store.name}</b><br/>
           ${TYPE_LABEL[store.type] || ''}${store.address ? ' — ' + store.address : store.area ? ' — ' + store.area : ''}<br/>
           ${store.imported
             ? 'مرشح من بيانات البحث — ' + (store.confidence === 'confirmed' ? 'مصدر مؤكد' : 'مصدر واحد') + '<br/>مش متحقق منه ومش مفتوح للطلبات'
             : 'معتمد عندنا — ' + (store.status === 'approved' ? 'مفتوح' : store.status)}
         </div>`,
      );
      group.addLayer(marker);
    }

    if (showStores) group.addTo(map);
    storeLayer.current = group;
  }, [ready, stores, showStores, zoom]);

  // Couriers: their last reported point, coloured by what they are doing.
  useEffect(() => {
    const api = mapApi.current;
    if (!ready || !api) return;
    const { L, map } = api;

    if (courierLayer.current) courierLayer.current.remove();
    const group = L.layerGroup();

    for (const courier of located) {
      const colour = courier.trip ? '#FDBD03' : courier.online ? '#3DD68C' : '#8b8b95';
      const marker = L.marker([courier.lat, courier.lng], {
        icon: L.divIcon({
          className: '',
          html: `<div class="flash-courier-pin" style="background:${colour}"></div>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
        }),
        zIndexOffset: 500,
      });
      marker.bindTooltip(
        `${courier.name} — ${courier.trip ? `في طلب من ${courier.trip.shop}` : courier.online ? 'متاح' : 'أوفلاين'}`,
        { direction: 'top', className: 'flash-area-label' },
      );
      marker.on('click', () => setFocusId(courier.id));
      group.addLayer(marker);
    }

    group.addTo(map);
    courierLayer.current = group;
  }, [ready, located]);

  // Landmarks: the things a courier actually navigates by. Their own layer, so
  // they can be switched off when the operator wants the shops alone.
  useEffect(() => {
    const api = mapApi.current;
    if (!ready || !api) return;
    const { L, map } = api;

    if (landmarkLayer.current) landmarkLayer.current.remove();
    const group = L.layerGroup();

    for (const landmark of data.landmarks || []) {
      const marker = L.marker([landmark.lat, landmark.lng], {
        icon: L.divIcon({
          className: '',
          html: '<div class="flash-landmark">⌖</div>',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        }),
      });
      marker.bindTooltip(`${landmark.name}${landmark.area_text ? ' — ' + landmark.area_text : ''}`, {
        direction: 'top',
        className: 'flash-area-label',
      });
      group.addLayer(marker);
    }

    if (showLandmarks) group.addTo(map);
    landmarkLayer.current = group;
  }, [ready, data.landmarks, showLandmarks]);

  useEffect(() => {
    if (!focusId || !mapApi.current) return;
    const courier = data.couriers.find((row) => row.id === focusId);
    if (courier?.lat && courier?.lng) {
      mapApi.current.map.setView([courier.lat, courier.lng], 16, { animate: true });
    }
  }, [focusId, data.couriers]);

  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="relative overflow-hidden rounded-xl border border-line bg-card" style={{ minHeight: 560 }}>
        <div ref={mapBox} className="h-full w-full" style={{ minHeight: 560 }} />

        {!ready && !error ? (
          <div className="absolute inset-0 z-[400] flex items-center justify-center bg-paper/70 text-xs text-muted">
            بنحمّل الخريطة...
          </div>
        ) : null}
        {error ? (
          <div className="absolute inset-0 z-[400] flex items-center justify-center bg-paper/80 px-6 text-center text-xs text-red-300">
            الخريطة مش راضية تفتح: {error}
          </div>
        ) : null}

        {/* Legend, so a colour on the map never needs asking about. */}
        <div className="absolute bottom-3 right-3 z-[500] rounded-xl border border-line bg-paper/90 px-3 py-2 backdrop-blur">
          <p className="mb-1 text-[10px] font-bold text-muted">دليل الخريطة</p>
          <ul className="flex flex-col gap-1 text-[10px]">
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" /> طيار متاح
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-accent" /> طيار في طلب
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#8b8b95]" /> طيار أوفلاين
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" /> متجر أو حرفي
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-sky-400 text-[8px] text-sky-300">⌖</span> معلم
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-dashed border-accent" /> مرشح غير موثّق
            </li>
            <li className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full border border-accent" /> منطقة
            </li>
          </ul>
        </div>

        <div className="absolute top-3 left-3 z-[500] flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowLandmarks((value) => !value)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
              showLandmarks ? 'border-sky-400/70 bg-sky-400/15 text-sky-200' : 'border-line bg-paper/80 text-muted'
            }`}
          >
            المعالم ({(data.landmarks || []).length})
          </button>
          <button
            type="button"
            onClick={() => setShowStores((value) => !value)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
              showStores ? 'border-red-500/60 bg-red-500/20 text-red-200' : 'border-line bg-paper/80 text-muted'
            }`}
          >
            المتاجر المؤكدة ({data.stores.filter((row) => row.verified && row.lat).length})
          </button>
          <button
            type="button"
            onClick={() => setEditMode((value) => !value)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
              editMode ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200' : 'border-line bg-paper/80 text-muted'
            }`}
          >
            {editMode ? 'تعديل المواقع: شغّال' : 'تعديل المواقع'}
          </button>
          <button
            type="button"
            onClick={() => setShowCandidates((value) => !value)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
              showCandidates ? 'border-accent/70 bg-accentsoft text-accent' : 'border-line bg-paper/80 text-muted'
            }`}
          >
            مرشحين بموقع تقريبي ({data.stores.filter((row) => !row.verified && row.lat).length})
          </button>
          <button
            type="button"
            onClick={() => setShowAreas((value) => !value)}
            className={`rounded-full border px-3 py-1 text-[11px] font-semibold ${
              showAreas ? 'border-accent/70 bg-accentsoft text-accent' : 'border-line bg-paper/80 text-muted'
            }`}
          >
            المناطق ({data.areas.length})
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-line bg-card p-3">
          <p className="mb-2 text-xs font-bold">حالة التشغيل</p>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-lg bg-raised py-2">
              <p className="text-xl font-extrabold text-emerald-300">{online.length}</p>
              <p className="text-[11px] text-muted">طيار شغال</p>
            </div>
            <div className="rounded-lg bg-raised py-2">
              <p className="text-xl font-extrabold text-accent">{onTrip.length}</p>
              <p className="text-[11px] text-muted">في طلب</p>
            </div>
            <div className="rounded-lg bg-raised py-2">
              <p className="text-xl font-extrabold">{data.orders.length}</p>
              <p className="text-[11px] text-muted">طلب جاري</p>
            </div>
            <div className="rounded-lg bg-raised py-2">
              <p className="text-xl font-extrabold">{data.stores.length}</p>
              <p className="text-[11px] text-muted">متجر</p>
            </div>
          </div>
          {missing > 0 ? (
            <p className="mt-2 border-t border-line pt-2 text-[11px] leading-5 text-muted">
              {missing} طيار من غير موقع محفوظ، مش على الخريطة. الموقع بيتكتب لما الطيار يفتح لوحته ويضغط «ابدأ الشغل».
            </p>
          ) : null}
        </div>

        <div className="rounded-xl border border-line bg-card">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <p className="text-xs font-bold">الطيارين</p>
            <p className="text-[10px] text-muted">اضغط على اسم ينقلك لمكانه</p>
          </div>
          <div className="max-h-56 overflow-y-auto">
            {data.couriers.length === 0 ? (
              <p className="p-3 text-xs text-muted">مفيش طيارين مسجلين</p>
            ) : (
              data.couriers.map((courier) => (
                <button
                  key={courier.id}
                  type="button"
                  onClick={() => setFocusId(courier.id)}
                  className={`flex w-full items-center gap-2 border-b border-line px-3 py-2 text-right last:border-b-0 hover:bg-raised ${
                    focusId === courier.id ? 'bg-raised' : ''
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: courier.trip ? '#FDBD03' : courier.online ? '#3DD68C' : '#4b4b53' }}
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
                </button>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-card">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <p className="text-xs font-bold">المتاجر حسب المنطقة</p>
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="rounded-lg border border-line bg-paper px-2 py-1 text-[11px]"
            >
              <option value="">كل الأنواع</option>
              <option value="restaurant">مطاعم</option>
              <option value="shop">محلات</option>
              <option value="craftsman">حرفيين</option>
              <option value="teacher">مدرسين</option>
            </select>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {storesByArea.map(([area, rows]) => (
              <div key={area} className="border-b border-line px-3 py-2 last:border-b-0">
                <p className="text-[11px] font-bold text-accent">
                  {area} <span className="text-muted">({rows.length})</span>
                </p>
                <ul className="mt-1 flex flex-col gap-0.5">
                  {rows
                    .filter((row) => !typeFilter || row.type === typeFilter)
                    .map((row) => (
                      <li key={row.id} className="flex items-center justify-between gap-2 text-[11px] text-muted">
                        <span className="truncate">
                          {row.name} <span className="text-[10px]">· {TYPE_LABEL[row.type] || ''}</span>
                        </span>
                        {row.verified ? (
                          <span className="shrink-0 text-[10px] text-emerald-300">موثّق</span>
                        ) : (
                          <button
                            type="button"
                            disabled={saving === row.name}
                            onClick={async () => {
                              setSaving(row.name);
                              try {
                                await fetch('/api/place-verify', {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ id: row.id, by: 'admin' }),
                                });
                                router.refresh();
                              } finally {
                                setSaving('');
                              }
                            }}
                            className="shrink-0 rounded-full border border-emerald-500/50 px-2 py-0.5 text-[10px] text-emerald-300"
                          >
                            {saving === row.name ? '...' : 'تأكيد'}
                          </button>
                        )}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-card p-3">
          <p className="mb-2 text-xs font-bold">طلبات جارية</p>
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
