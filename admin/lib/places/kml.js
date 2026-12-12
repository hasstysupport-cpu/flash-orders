// قراءة ملف KML أو KMZ (تصدير من Google My Maps) وتحويله لأماكن.
//
// KML نص XML، وKMZ نفس الـ KML مضغوط في ZIP. بنفكّ الضغط بـ fflate (مكتبة صغيرة
// بتشتغل في Node وفي Edge runtime)، وبنقرا الـ XML بـ fast-xml-parser.
//
// اللي بناخده: كل Placemark ليه Point. الخطوط والمضلعات بتتشال: مش مكان.

import { unzipSync } from 'fflate';
import { XMLParser } from 'fast-xml-parser';

const ZIP_MAGIC = [0x50, 0x4b];

export function looksLikeZip(bytes) {
  return bytes?.length > 3 && bytes[0] === ZIP_MAGIC[0] && bytes[1] === ZIP_MAGIC[1];
}

// بيرجّع نص KML من ملف .kml أو .kmz.
export function readKmlText(bytes, filename = '') {
  const name = filename.toLowerCase();
  const buffer = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);

  if (looksLikeZip(buffer)) {
    const files = unzipSync(buffer);
    const entry = Object.keys(files).find((path) => path.toLowerCase().endsWith('.kml'));
    if (!entry) throw new Error('الملف المضغوط مفيش جواه KML.');
    return new TextDecoder('utf-8').decode(files[entry]);
  }

  if (name.endsWith('.kmz')) throw new Error('الملف اسمه KMZ بس مش مضغوط.');
  return new TextDecoder('utf-8').decode(buffer);
}

function collectPlacemarks(node, into = []) {
  if (!node || typeof node !== 'object') return into;
  if (Array.isArray(node)) {
    for (const item of node) collectPlacemarks(item, into);
    return into;
  }
  for (const [key, value] of Object.entries(node)) {
    if (key === 'Placemark') {
      if (Array.isArray(value)) into.push(...value);
      else into.push(value);
    } else {
      collectPlacemarks(value, into);
    }
  }
  return into;
}

const textOf = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string' || typeof value === 'number') return String(value).trim();
  if (typeof value === 'object' && '#text' in value) return String(value['#text']).trim();
  return '';
};

// أول إحداثيات في <coordinates>: "lng,lat[,alt]"
function firstCoordinate(placemark) {
  const point = placemark?.Point;
  const raw = textOf(point?.coordinates) || textOf(placemark?.coordinates);
  if (!raw) return null;
  const first = raw.split(/\s+/)[0];
  const [lng, lat] = first.split(',').map(Number);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export function parseKml(text) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    trimValues: true,
    parseTagValue: false,
  });
  const document = parser.parse(text);
  const placemarks = collectPlacemarks(document);

  const places = [];
  let skipped = 0;

  for (const placemark of placemarks) {
    const point = firstCoordinate(placemark);
    const name = textOf(placemark?.name);
    if (!point || !name) {
      skipped += 1;
      continue;
    }
    const description = textOf(placemark?.description);
    places.push({
      name,
      name_ar: /[\u0600-\u06FF]/.test(name) ? name : null,
      name_en: /[\u0600-\u06FF]/.test(name) ? null : name,
      lat: Number(point.lat.toFixed(7)),
      lng: Number(point.lng.toFixed(7)),
      note: description.slice(0, 200),
    });
  }

  return { places, skipped, total: placemarks.length };
}
