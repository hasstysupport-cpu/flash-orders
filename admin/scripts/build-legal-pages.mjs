// Writes the two legal pages as plain HTML, so they can be published on a static
// host (the app links to them) from the same Arabic text the panel renders.
// Run from the admin folder: node scripts/build-legal-pages.mjs [outDir]
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PRIVACY, TERMS, UPDATED } from '../lib/legal.js';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.argv[2] || resolve(here, '../out-legal'));
mkdirSync(outDir, { recursive: true });

const css = `
:root{--bg:#0A0A0B;--card:#16161A;--ink:#F7F7F8;--muted:#A3A3AB;--line:#26262C;--red:#D92129;--amber:#FDBD03}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:'Cairo','Segoe UI',Tahoma,sans-serif;line-height:2;direction:rtl}
.wrap{max-width:760px;margin:0 auto;padding:28px 20px 64px}
header{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:26px;border-bottom:1px solid var(--line);padding-bottom:16px}
header a{color:var(--amber);text-decoration:none;font-weight:600;font-size:14px}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:20px}
.bolt{width:26px;height:26px;border-radius:8px;background:var(--red);display:inline-block}
h1{font-size:26px;margin:6px 0 14px}
h2{font-size:19px;margin:30px 0 8px;color:#fff}
h3{font-size:16px;margin:18px 0 6px;color:var(--amber)}
p{margin:10px 0;font-size:15.5px}
ul{margin:8px 0;padding-inline-start:22px}
li{margin:6px 0;font-size:15.5px}
.demo{border:2px solid var(--red);background:#1E1013;border-radius:14px;padding:14px 16px;font-weight:700;margin:16px 0}
.group{border:1px solid var(--line);background:var(--card);border-radius:14px;padding:12px 16px;margin:14px 0}
.updated{color:var(--muted);font-size:12px}
footer{margin-top:40px;border-top:1px solid var(--line);padding-top:16px;color:var(--muted);font-size:12px}
footer a{color:var(--amber)}
`;

const head = (title, desc) => `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Flash</title><meta name="description" content="${desc}">
<style>${css}</style></head><body><div class="wrap">`;

const nav = (other, otherLabel) => `<header><div class="brand"><span class="bolt"></span>Flash</div>
<a href="${other}">${otherLabel}</a></header>`;

const foot = (other, otherLabel) => `<footer>Flash — منصة بتوصّل الراكب بالسواق في فوه. <a href="${other}">${otherLabel}</a><br>آخر تحديث: ${UPDATED}</footer></div></body></html>`;

const para = (t) => `<p>${t}</p>`;
const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

const privacy = head('سياسة الخصوصية', 'سياسة خصوصية تطبيق Flash بالعربي') +
  nav('terms.html', 'شروط الاستخدام') +
  `<h1>${PRIVACY.title}</h1><p class="updated">آخر تحديث: ${UPDATED}</p>` +
  para(PRIVACY.intro) +
  PRIVACY.sections.map((s) =>
    `<section><h2>${s.h}</h2>` +
    (s.p || []).map(para).join('') +
    (s.groups || []).map((g) => `<div class="group"><h3>${g.h}</h3>${list(g.items)}</div>`).join('') +
    (s.items ? list(s.items) : '') +
    (s.p2 || []).map(para).join('') +
    `</section>`).join('') +
  `<section class="group"><h2>١٢. تكلم معانا</h2><p>لأي سؤال عن الخصوصية أو بياناتك، أو لو عايز تحذف حسابك أو تصححه: من جوه التطبيق (حسابي ← تواصل معنا).</p></section>` +
  foot('terms.html', 'شروط الاستخدام');

const terms = head('شروط الاستخدام', 'شروط استخدام تطبيق Flash بالعربي') +
  nav('privacy.html', 'سياسة الخصوصية') +
  `<h1>${TERMS.title}</h1><p class="updated">آخر تحديث: ${UPDATED}</p>` +
  `<div class="demo">${TERMS.demoLine}</div>` +
  para(TERMS.intro) +
  TERMS.sections.map((s) =>
    `<section><h2>${s.h}</h2>` + (s.p || []).map(para).join('') + (s.items ? list(s.items) : '') + `</section>`).join('') +
  `<section class="group"><h2>١١. تكلم معانا</h2><p>لأي سؤال عن الشروط أو حسابك: من جوه التطبيق (حسابي ← تواصل معنا).</p></section>` +
  foot('privacy.html', 'سياسة الخصوصية');

const index = head('المستندات القانونية', 'سياسة الخصوصية وشروط استخدام Flash') +
  `<header><div class="brand"><span class="bolt"></span>Flash</div></header>
  <h1>المستندات القانونية</h1>
  <p class="updated">آخر تحديث: ${UPDATED}</p>
  <div class="group"><h3><a href="privacy.html" style="color:#FDBD03">سياسة الخصوصية</a></h3><p>إحنا بنجمع إيه، وليه، وبنحتفظ بيه قد إيه، ومين بيشوفه، وإزاي تقدر تتحكم فيه.</p></div>
  <div class="group"><h3><a href="terms.html" style="color:#FDBD03">شروط الاستخدام</a></h3><p>اللي بيتفق عليه المستخدم معانا: منصة وسيطة مش شركة نقل، والسعر بالاتفاق بين الراكب والسواق، والكاش بره التطبيق.</p></div>
  <footer>Flash — منصة بتوصّل الراكب بالسواق في فوه.<br>آخر تحديث: ${UPDATED}</footer></div></body></html>`;

for (const [name, html] of Object.entries({ 'index.html': index, 'privacy.html': privacy, 'terms.html': terms })) {
  writeFileSync(resolve(outDir, name), html);
}
console.log('written', outDir);
