// Road distance and a real path, from a router. OSRM's public server is free
// and needs no key. When it does not answer, the caller gets null and must say
// «مسافة مباشرة» with a straight line: a road distance that was never routed is
// worse than no road distance.

const OSRM = 'https://router.project-osrm.org/route/v1/driving';

export function straightLineKm(from, to) {
  const R = 6371;
  const dLat = ((to.lat - from.lat) * Math.PI) / 180;
  const dLng = ((to.lng - from.lng) * Math.PI) / 180;
  const lat1 = (from.lat * Math.PI) / 180;
  const lat2 = (to.lat * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

export async function fetchRoadRoute(from, to, { timeoutMs = 7000 } = {}) {
  if (!from?.lat || !from?.lng || !to?.lat || !to?.lng) return null;

  const url =
    `${OSRM}/${from.lng},${from.lat};${to.lng},${to.lat}` +
    '?overview=full&geometries=geojson&alternatives=false&steps=false';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    const body = await response.json();
    const route = body?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) return null;

    return {
      km: Number((route.distance / 1000).toFixed(1)),
      minutes: Math.max(1, Math.round(route.duration / 60)),
      // GeoJSON is [lng, lat]; the map wants {lat, lng}.
      points: route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
      routed: true,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
