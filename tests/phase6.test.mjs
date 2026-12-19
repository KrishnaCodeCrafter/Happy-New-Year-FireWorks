// Phase 6 checks (accessibility and polish). Run from the repo root:  node --test tests/phase6.test.mjs
// Static checks on the real files; Lighthouse, 200% zoom and the width sweep are still manual.
// Dev-only: nothing in the page loads this folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SHOW = read('js/show.js'), UI = read('js/ui.js'), HTML = read('index.html');

test('reduced motion: REC does not blink', () => {
  assert.match(SHOW, /RMQ\.matches \|\| Math\.floor\(t \* 2\) % 2 \? '#ff3030' : '#7a1515'/);
});

test('reduced motion: countdown digits do not fade or flash', () => {
  assert.match(SHOW, /const fin = RMQ\.matches \? 1 : clamp/);
  assert.match(SHOW, /o\.globalAlpha = RMQ\.matches \? 1 : clamp\(q \* 5\) \* clamp\(\(1 - q\) \* 6\)/);
});

test('reduced motion: the message is not scrambled, faded or staggered', () => {
  assert.match(SHOW, /RMQ\.matches \? txt : decode\(/);
  assert.match(SHOW, /o\.globalAlpha = RMQ\.matches \? 1 : clamp\(p \* 4\)/);
  assert.match(SHOW, /b && \(RMQ\.matches \|\| p > 0\.35\)/);
});

test('reduced motion: the loop already freezes the end frame (phase 4) and the Launch headline does not decode', () => {
  assert.match(SHOW, /!document\.hidden && !RMQ\.matches/);
  assert.match(UI, /if \(REDUCED\) \{ el\.textContent = txt; return; \}/);
});

test('live region exists outside the inert page and is filled with the greeting at the end', () => {
  assert.match(HTML, /<p id="live" class="sr" role="status" aria-live="polite"><\/p>/);
  assert.ok(!/#live/.test(UI.slice(UI.indexOf('const setInert'), UI.indexOf('\n', UI.indexOf('const setInert')))), 'live region must not be made inert');
  assert.match(UI, /showend'[\s\S]{0,200}live\.textContent = greeting\(\)/);
  assert.match(UI, /live\.textContent = ''/, 'cleared first so a replay is announced again');
});

test('greeting includes the name, and the canvas label follows the panel', () => {
  assert.match(UI, /const greeting = \(\) => MSGS\[opt\.m\]\.full\(opt\.name\)/);
  assert.match(UI, /aria-label', 'A hacker terminal[^']*The message reads: '/);
  assert.ok((UI.match(/labelCanvas\(\)/g) || []).length >= 3, 'label set at start and on name and message changes');
});

test('?v= is at least 6 (JS and HTML changed in phase 6)', () => {
  const vs = [...HTML.matchAll(/\?v=(\d+)/g)].map(m => +m[1]);
  assert.ok(vs.length >= 2 && vs.every(v => v === vs[0]) && vs[0] >= 6, `versions: ${vs}`);
});
