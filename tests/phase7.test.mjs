// Phase 7 checks (ship). Run from the repo root:  node --test tests/phase7.test.mjs
// Dev-only: nothing in the page loads this folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const HTML = read('index.html'), FONTS = read('css/fonts.css');

test('the font is self-hosted: no Google Fonts links remain', () => {
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(HTML), 'index.html still links Google Fonts');
  assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(read('css/styles.css')));
});

test('every font file named in css/fonts.css and in the preloads exists and is a woff2', () => {
  const files = [...FONTS.matchAll(/url\(\.\.\/(fonts\/[^)]+)\)/g)].map(m => m[1]);
  files.push(...[...HTML.matchAll(/rel="preload" href="(fonts\/[^"]+)"/g)].map(m => m[1]));
  assert.ok(files.length >= 4, 'expected 4 @font-face files');
  for (const f of files) {
    const buf = fs.readFileSync(path.join(ROOT, f));
    assert.equal(buf.subarray(0, 4).toString(), 'wOF2', f + ' is not a woff2 file');
  }
});

test('Space Mono 400 and 700 are both declared, with font-display: swap', () => {
  for (const w of [400, 700]) assert.match(FONTS, new RegExp(`font-weight:${w};font-display:swap`));
});

test('?v= is the same everywhere in index.html (fonts.css, styles.css, loader) and at least 7', () => {
  const vs = [...HTML.matchAll(/\?v=(\d+)/g)].map(m => +m[1]);
  assert.ok(vs.length >= 3 && vs.every(v => v === vs[0]) && vs[0] >= 7, `versions: ${vs}`);
});

test('share card: report only. These stay red until you have the real URL and og-image.jpg', { todo: 'needs the final URL and og-image.jpg' }, () => {
  assert.ok(!/YOUR-USERNAME/.test(HTML), 'index.html still has YOUR-USERNAME');
  const stat = fs.statSync(path.join(ROOT, 'og-image.jpg'));
  assert.ok(stat.size < 300 * 1024, 'og-image.jpg is over about 300 KB');
});
