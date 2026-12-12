'use client';

// اختيار موقع المكان على الخريطة: دوس على الخريطة، والنقطة تتحط هناك،
// والإحداثيات تمشي للفورم.
//
// MapLibre GL JS من unpkg على نمط OpenFreeMap «liberty» — نفس محرّك التطبيق
// ونفس النمط، علشان اللوحة والتطبيق يشوفوا نفس الشوارع. مفيش مفتاح ومفيش جوجل.

import { useEffect, useRef, useState } from 'react';

const MAPLIBRE_CSS = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css';
const MAPLIBRE_JS = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js';
const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';
const FUWWAH = { lat: 31.2049412, lng: 30.5487811 };

let loader = null;

function loadMaplibre() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.maplibregl) return Promise.resolve(window.maplibregl);
  if (loader) return loader;

  loader = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${MAPLIBRE_CSS}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = MAPLIBRE_CSS;
      document.head.appendChild(link);
    }
    const script = document.createElement('script');
    script.src = MAPLIBRE_JS;
    script.async = true;
    script.onload = () => resolve(window.maplibregl);
    script.onerror = () => reject(new Error('maplibre failed to load'));
    document.head.appendChild(script);
  });

  return loader;
}

export default function PlacePicker({ lat, lng, onChange }) {
  const box = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    loadMaplibre()
      .then((maplibregl) => {
        if (cancelled || !box.current || map.current) return;

        const startLat = Number(lat) || FUWWAH.lat;
        const startLng = Number(lng) || FUWWAH.lng;

        const instance = new maplibregl.Map({
          container: box.current,
          style: STYLE_URL,
          center: [startLng, startLat],
          zoom: lat ? 16 : 13,
          attributionControl: true,
        });
        instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left');

        const place = new maplibregl.Marker({ color: '#D92129', draggable: true })
          .setLngLat([startLng, startLat])
          .addTo(instance);

        const commit = () => {
          const point = place.getLngLat();
          onChange?.({ lat: Number(point.lat.toFixed(6)), lng: Number(point.lng.toFixed(6)) });
        };

        place.on('dragend', commit);
        instance.on('click', (event) => {
          place.setLngLat(event.lngLat);
          commit();
        });

        map.current = instance;
        marker.current = place;
        setReady(true);
      })
      .catch(() => setFailed(true));

    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
    // الخريطة بتتعمل مرة واحدة؛ التغيير في lat/lng جاي من نفس الخريطة.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // لو الإحداثيات اتغيّرت من بره (اختيار مكان تاني)، الحرّك الدبوس.
  useEffect(() => {
    if (!marker.current || !Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return;
    const current = marker.current.getLngLat();
    if (Math.abs(current.lat - Number(lat)) < 1e-6 && Math.abs(current.lng - Number(lng)) < 1e-6) return;
    marker.current.setLngLat([Number(lng), Number(lat)]);
    map.current?.flyTo({ center: [Number(lng), Number(lat)], zoom: 16, duration: 500 });
  }, [lat, lng]);

  return (
    <div className="flex flex-col gap-1">
      <div ref={box} className="h-64 w-full overflow-hidden rounded-lg border border-line bg-paper" />
      <p className="text-[11px] text-muted">
        {failed
          ? 'الخريطة مش راضية تفتح. اكتب الإحداثيات بالإيد في الخانات تحت.'
          : ready
            ? 'دوس على الخريطة أو اسحب الدبوس لتحديد المكان.'
            : 'بنحمّل الخريطة…'}
      </p>
    </div>
  );
}
