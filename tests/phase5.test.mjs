// Phase 5 checks (panel and end-state). Run from the repo root:  node --test "tests/*.test.mjs"
//
// No browser in the dev loop, so these are static checks on the real css/styles.css, js/ui.js and js/show.js.
// They cover what can be proven without a screen; the look on a real phone is still a manual check.
// Dev-only: nothing in the page loads this folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const CSS = read('css/styles.css'), UI = read('js/ui.js'), SHOW = read('js/show.js');
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// declarations of the rule whose selector list is exactly `sel` (the last one wins, like the cascade for equal specificity)
const rule = sel => {
  const all = [...CSS.matchAll(new RegExp('(?:^|[\\n}])\\s*' + esc(sel) + '\\s*\\{([^}]*)\\}', 'g'))];
  assert.ok(all.length, `no CSS rule for ${sel}`);
  return all.map(m => m[1]).join(';');
};
const px = (decls, prop) => { const m = new RegExp('(?:^|[;\\s])' + prop + ':\\s*([\\d.]+)px').exec(decls); return m ? +m[1] : null; };

test('fit() ignores the panel, so opening it never moves or resizes the stage', () => {
  const fit = /function fit\(\) \{[\s\S]*?\n\}/.exec(SHOW)[0];
  assert.ok(!/maker|pill|offsetHeight|getBoundingClientRect|visualViewport/.test(fit), 'fit() reads the panel');
  assert.ok(/#wrap'\)\.clientWidth/.test(fit) && /#wrap'\)\.clientHeight/.test(fit) || /\$\('wrap'\)\.clientWidth/.test(fit));
  const ui = UI.replace(/\/\/.*$/gm, '');
  assert.ok(!/fit\(\)/.test(ui.slice(ui.indexOf('function makerUI'), ui.indexOf('if (guest) {'))), 'panel code calls fit()');
  assert.ok(!/#stage|stage'\)/.test(CSS.slice(CSS.indexOf('/* Make yours panel */'), CSS.indexOf('/* Launch card */'))), 'panel CSS touches the stage');
});

test('every control in the panel and end-card has a 44 px hit area', () => {
  const need = {
    '#replay,#mine': ['min-height', 44], '#maker .x': ['min-height', 44],
    '#maker input,#maker select': ['height', 44], '#maker .sw': ['height', 44], '#maker .chip': ['height', 44],
    '#maker .btn': ['height', 48], '#endcard #replay,#endcard #mine': ['min-height', 48], '#pill': ['height', 48],
  };
  for (const [sel, [prop, min]] of Object.entries(need)) assert.ok(px(rule(sel), prop) >= min, `${sel} ${prop} < ${min}`);
});

test('swatches show their names; state comes from aria-pressed, not colour alone', () => {
  assert.match(UI, /class="sw"[^`]*aria-pressed="\$\{k === opt\.c\}"[^`]*<span>\$\{p\.name\}<\/span>/);
  assert.match(UI, /\.sw'\)\.forEach\(x => x\.setAttribute\('aria-pressed', x === b\)\)/, 'clicking a swatch updates aria-pressed');
  assert.match(CSS, /#maker \.sw\[aria-pressed="true"\]/);
  for (const n of ['Matrix', 'Crimson', 'Tiranga', 'Classic']) assert.ok(SHOW.includes(`name: '${n}'`), `${n} theme name`);
});

test('chips carry aria-pressed from the first render and on every change', () => {
  assert.match(UI, /class="chip\$\{x\.k === music \? ' on' : ''\}"[^`]*aria-pressed="\$\{x\.k === music\}"/);
  assert.match(UI, /c\.setAttribute\('aria-pressed', c\.dataset\.k === music\)/);
});

test('name validation is an inline alert tied to the input, not a placeholder swap', () => {
  assert.match(UI, /<p class="note err" id="mnerr" role="alert"><\/p>/);
  assert.match(UI, /aria-describedby="mnerr"/);
  assert.match(UI, /aria-invalid/);
  assert.ok(!/placeholder\s*=\s*['"]Type a name/.test(UI), 'placeholder swap is back');
  assert.ok(/#maker \.note:empty\{margin:0\}/.test(CSS), 'empty alert region must stay rendered (not display:none) so it is announced');
});

test('"Copied" is shown and announced', () => {
  assert.match(UI, /textContent = 'Copied'; \$\('st'\)\.textContent = 'Link copied'/);
  assert.match(UI, /id="st" role="status"/);
});

test('guest end-card: hidden until the show ends, then fades in; Replay is ghost, Make yours is marigold', () => {
  assert.match(rule('#endcard'), /visibility:hidden/);
  assert.match(rule('#endcard'), /opacity:0/);
  assert.match(rule('body.ended #endcard'), /visibility:visible/);
  assert.match(rule('body.ended #endcard'), /opacity:1/);
  assert.match(rule('#endcard #mine'), /background:var\(--marigold\)/);
  assert.ok(!/background:var\(--accent\)/.test(rule('#endcard #replay,#endcard #mine')), 'Replay must not be a solid button');
  assert.match(UI, /showend'[\s\S]{0,300}guest\) \{ document\.body\.classList\.add\('ended'\)/);
  assert.match(UI, /remove\('ended'\); playAll\(\)/, 'replaying hides the end-card again');
  assert.match(UI, /bar\.id = 'endcard'; bar\.append\(\$\('replay'\), a\)/);
});

test('reduced motion: the end-card does not fade', () => {
  const block = /@media \(prefers-reduced-motion:reduce\)\{([\s\S]*?)\n\}/.exec(CSS)[1];
  assert.match(block, /#endcard,body\.ended #endcard\{transition:none\}/);
});

test('hiding and opening the panel keep keyboard focus somewhere real', () => {
  assert.match(UI, /maker\.setAttribute\('role', 'region'\)/);
  assert.match(UI, /pill\.focus\(/);
  assert.match(UI, /maker\.focus\(/);
});

test('sheet cannot outgrow the screen (landscape, 200% zoom)', () => {
  const d = rule('#maker');
  assert.match(d, /max-height:calc\(100% - /);
  assert.match(d, /overflow-y:auto/);
});

test('?v= is at least 4 (CSS and JS changed in phase 5)', () => {
  const vs = [...read('index.html').matchAll(/\?v=(\d+)/g)].map(m => +m[1]);
  assert.ok(vs.length >= 2 && vs.every(v => v === vs[0]) && vs[0] >= 4, `versions: ${vs}`);
});
