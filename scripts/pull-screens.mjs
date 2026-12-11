// Pull the screenshots the emulator workflow uploaded, so they can be looked at
// instead of trusted. Usage: node scripts/pull-screens.mjs [outDir]

import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';

const TOKEN = execFileSync('cat', [`${process.env.HOME}/.vault/github-token-hasstysupport-cpu-build-ee09ff/password`], {
  encoding: 'utf8',
}).trim();
const REPO = 'hasstysupport-cpu/flash-orders';
const OUT = process.argv[2] || '/downloads/fo-emu';

async function api(path) {
  const response = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json' },
  });
  if (!response.ok) throw new Error(`${path} -> ${response.status} ${await response.text()}`);
  return response.json();
}

const runs = await api('/actions/workflows/emulator.yml/runs?per_page=5');
const run = runs.workflow_runs.find((row) => row.conclusion === 'success');
if (!run) {
  console.log('no successful emulator run yet:', runs.workflow_runs.map((row) => `${row.id}:${row.status}/${row.conclusion}`).join(', '));
  process.exit(1);
}
console.log('emulator run', run.id, run.created_at);

const artifacts = await api(`/actions/runs/${run.id}/artifacts`);
const artifact = artifacts.artifacts.find((row) => row.name === 'emulator-screens');
if (!artifact) throw new Error('emulator-screens artifact missing');

const zip = await fetch(artifact.archive_download_url, {
  headers: { Authorization: `Bearer ${TOKEN}` },
  redirect: 'follow',
});
const buffer = Buffer.from(await zip.arrayBuffer());
writeFileSync('/tmp/emu-screens.zip', buffer);
console.log('downloaded', buffer.length, 'bytes');

mkdirSync(OUT, { recursive: true });
execFileSync('unzip', ['-o', '-q', '/tmp/emu-screens.zip', '-d', OUT]);
console.log('unpacked into', OUT);
for (const file of readdirSync(OUT).sort()) console.log(' ', file);
