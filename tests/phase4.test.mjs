// Phase 4 checks (show overlay). Run from the repo root:  node --test tests/
//
// There is no browser in the dev loop, so this loads the real js/camera.js and js/show.js into a
// vm context with a recording 2D canvas and a stub WebGL, then checks what they draw and when.
// Dev-only: nothing in the page loads this folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const size = font => parseFloat(/([\d.]+)px/.exec(font)[1]);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const near = (a, b, tol) => rgb(a).every((v, i) => Math.abs(v - rgb(b)[i]) <= tol);
const MONO_EM = 0.612;                       // Space Mono advance width, in em

// a canvas context that records every call and property set; text is measured as Space Mono
const mkCtx = ops => {
  const st = { font: '10px sans-serif', globalAlpha: 1, fillStyle: '#000000', strokeStyle: '#000000', textAlign: 'left' };
  return new Proxy(st, {
    get(t, k) {
      if (k === 'measureText') return s => ({ width: [...String(s)].length * MONO_EM * size(t.font) });
      if (k === 'getImageData') return (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
      if (k in t) return t[k];
      return (...a) => { ops.push({ op: k, a, font: t.font, fill: t.fillStyle, align: t.textAlign }); };
    },
    set(t, k, v) { t[k] = v; ops.push({ op: 'set', k, v }); return true; },
  });
};

function boot(search = '') {
  const all = [], ovOps = [], uniforms = [], css = {}, events = [];
  const rm = { matches: false }, clock = { now: 0 };
  const gl = new Proxy({}, {
    get(t, k) {
      if (typeof k === 'symbol') return undefined;
      if (k === 'getUniformLocation') return (p, n) => n;
      if (k === 'getShaderParameter' || k === 'getProgramParameter') return () => true;
      if (k === 'getExtension') return () => ({});
      if (k === 'uniform1f') return (loc, v) => { uniforms.push([loc, v]); };
      return k in t ? t[k] : (t[k] = () => ({}));
    },
  });
  const els = {};
  const el = id => (els[id] ??= {
    id, width: 1080, height: 1920, clientWidth: 390, clientHeight: 844, offsetHeight: 0, style: {},
    classList: { contains: () => false },
    getContext(type) { return type === 'webgl2' ? gl : (this.ctx ??= mkCtx(id === 'ov' ? ovOps : all)); },
  });
  const document = {
    hidden: false, body: {},
    getElementById: el,
    createElement: () => ({ width: 0, height: 0, getContext: () => mkCtx(all) }),
    documentElement: { style: { setProperty: (k, v) => { css[k] = v; } } },
    dispatchEvent: e => { events.push(e.type); },
  };
  const sb = {
    document, location: { search }, performance: { now: () => clock.now }, console, Event, URLSearchParams,
    matchMedia: q => (/reduced-motion/.test(q) ? rm : { matches: false }),
    requestAnimationFrame: () => 0, addEventListener() {}, ENGINE_SRC: read('js/engine.js'),
  };
  sb.window = sb;
  vm.createContext(sb);
  for (const f of ['camera', 'show']) new vm.Script(read(`js/${f}.js`), { filename: `js/${f}.js` }).runInContext(sb);
  const api = new vm.Script('({ THEMES, PAL, MSGS, opt, TL, applyOpts, drawOverlay, loop, replay, get SHOW() { return SHOW; } })').runInContext(sb);
  return { api, sb, all, ovOps, uniforms, css, events, rm, clock, document, rec: () => { const ops = []; return { o: mkCtx(ops), ops }; } };
}

test('timings are untouched (locked to the music)', () => {
  const T = boot().api.TL, close = (a, b) => Math.abs(a - b) < 1e-9;
  assert.ok(close(T.code, 0.5) && close(T.run, 12.56) && close(T.cmd, 9.2) && close(T.log, 9.6));
  assert.ok(close(T.count, 12.56 - 1.98) && close(T.msg, 12.56 + 11.2 + 1.2) && close(T.end, 12.56 + 11.2 + 9.4));
});

test('the command and [ARMED] log are 30 stage-px or more, 5 rows, inside the window', () => {
  const h = boot(), { o, ops } = h.rec();
  h.api.drawOverlay(o, 10.4);
  const text = ops.filter(x => x.op === 'fillText');
  const armed = text.filter(x => x.a[0] === '[ARMED]');
  const shells = text.filter(x => x.a[0].startsWith('shell '));
  const cmd = text.find(x => x.a[0] === 'node fireworks.js');
  const prompt = text.find(x => x.a[0] === 'root@2027:~#');
  assert.equal(armed.length, 5);
  assert.equal(shells.length, 5);
  assert.ok(cmd && prompt, 'command line is drawn');
  for (const x of [cmd, prompt, ...armed, ...shells]) {
    assert.ok(size(x.font) >= 30, `${x.a[0]} is ${size(x.font)}px`);
    assert.ok(x.a[1] + [...x.a[0]].length * MONO_EM * size(x.font) <= 1043, `${x.a[0]} runs past the window`);
  }
  for (const x of armed) assert.ok(x.a[2] >= 1270 && x.a[2] <= 1440, `row at y ${x.a[2]} leaves the window`);
});

test('block cursor: on the typing line, then after the command, blinking; gone at launch', () => {
  const h = boot(), T = h.api.TL;
  const at = t => { const { o, ops } = h.rec(); h.api.drawOverlay(o, t); return ops.filter(x => x.op === 'fillRect' && x.fill === h.api.PAL.accent).length; };
  assert.equal(at(3), 1, 'one cursor while the code types');
  assert.equal(at(T.code - 0.1), 0, 'no cursor before typing starts');
  const seen = new Set();
  for (let t = T.cmd + 0.6; t < T.run - 0.05; t += 0.1) seen.add(at(t));
  assert.deepEqual([...seen].sort(), [0, 1], 'cursor blinks after the command');
  assert.equal(at(T.run + 0.3), 0, 'no cursor once the letters fall');
  h.rm.matches = true;
  for (let t = T.cmd + 0.6; t < T.run - 0.05; t += 0.1) assert.equal(at(t), 1, 'reduced motion: cursor stays solid');
});

test('the Matrix palette keeps its current look', () => {
  const { PAL } = boot().api;
  assert.equal(PAL.accent, '#2dff6a');
  for (const [k, legacy] of Object.entries({ text: '#86f7a4', bright: '#e2ffe9', dim: '#3f9c5c', gutter: '#1f6b3a', op: '#58c97c', bar: '#050b07' }))
    assert.ok(near(PAL[k], legacy, 8), `${k} ${PAL[k]} drifted from ${legacy}`);
  assert.ok(near(PAL.city.win, '#2bd45f', 8) && near(PAL.city.hi, '#b9ffd0', 8) && near(PAL.city.lamp, '#35ff74', 8));
  assert.equal(PAL.tok[''], PAL.text);
  assert.equal(PAL.tok.f, PAL.accent);
  assert.equal(PAL.tok.n, PAL.bright);
  assert.equal(PAL.tok.c, PAL.dim);
  assert.equal(PAL.tok.o, PAL.op);
});

test('the theme sets --accent / --accent-rgb and every terminal colour', () => {
  const h = boot(), { THEMES, PAL } = h.api;
  const GREEN = /2dff6a|45,\s?255,\s?106|86f7a4|3f9c5c|1f6b3a|e2ffe9|58c97c|050b07/i;
  const colours = ops => ops.flatMap(x => (x.op === 'set' ? [String(x.v)] : x.fill ? [String(x.fill)] : []));
  assert.deepEqual(Object.keys(THEMES).filter(c => !THEMES[c].accent || !THEMES[c].key), [], 'every theme has accent and key');
  for (const c of Object.keys(THEMES)) {
    h.api.opt.c = c; h.api.applyOpts();
    const th = THEMES[c];
    assert.equal(h.css['--accent'], th.accent, `${c} --accent`);
    assert.equal(h.css['--accent-rgb'], rgb(th.accent).join(','), `${c} --accent-rgb`);
    assert.equal(PAL.accent, th.accent);
    const used = new Set();
    for (const t of [3, 10.4]) { const { o, ops } = h.rec(); h.api.drawOverlay(o, t); colours(ops).forEach(v => used.add(v)); }
    assert.ok(used.has(th.accent), `${c}: accent is used by the terminal`);
    const leaks = [...used].filter(v => GREEN.test(v));
    if (th.accent === '#2dff6a') assert.ok(leaks.length > 0, 'sanity: the scan sees Matrix green');
    else assert.deepEqual(leaks, [], `${c} still draws Matrix green`);
  }
});

test('a personal link paints its theme before the first frame', () => {
  assert.equal(boot('?t=Asha&c=tiranga').css['--accent'], '#ff9933');
  assert.equal(boot('?t=Asha&c=red').css['--accent'], '#ff5a50');
  assert.equal(boot().css['--accent'], '#2dff6a');
});

test('skyline lamps follow the theme and come back for Matrix', () => {
  const h = boot();
  const fills = () => h.all.filter(x => x.op === 'set' && x.k === 'fillStyle').map(x => x.v);
  h.all.length = 0; h.api.opt.c = 'red'; h.api.applyOpts();
  assert.ok(fills().includes(h.api.PAL.city.win), 'red lamps are painted');
  assert.ok(!fills().includes('#2bd45f'), 'no Matrix-green windows in Red');
  h.all.length = 0; h.api.opt.c = 'matrix'; h.api.applyOpts();
  assert.ok(fills().includes('#2bd45f'), 'Matrix windows are back');
});

test('message: fits the stage, greeting grows, the name line stays the largest', () => {
  const h = boot(), { MSGS, opt, TL } = h.api;
  for (const [mi, m] of MSGS.entries()) for (const name of ['', 'Al', 'Asha', 'Abcdefghijklmnop', 'अनुराधाशर्माजी']) {
    opt.m = mi; opt.name = name;
    const { o, ops } = h.rec(); h.api.drawOverlay(o, TL.msg + 3);
    const lines = ops.filter(x => x.op === 'fillText');
    const want = [...m.full(name)].filter(Boolean).map(s => s.toUpperCase());   // spread: m comes from the vm realm
    const tag = `${m.k} / "${name}"`;
    assert.deepEqual(lines.map(x => x.a[0]), want, `${tag}: text`);
    for (const x of lines) assert.ok([...x.a[0]].length * MONO_EM * size(x.font) <= 960.5, `${tag}: "${x.a[0]}" overflows`);
    if (lines.length === 2) {
      assert.ok(size(lines[1].font) > size(lines[0].font), `${tag}: name line is not the largest`);
      assert.deepEqual([lines[0].a[2], lines[1].a[2]], [905, 1035], `${tag}: baselines moved`);
    } else assert.equal(lines[0].a[2], 930, `${tag}: baseline moved`);
  }
  opt.m = 0; opt.name = 'Asha';
  const { o, ops } = h.rec(); h.api.drawOverlay(o, TL.msg + 3);
  assert.ok(size(ops.find(x => x.op === 'fillText').font) >= 90, 'greeting grew from 74 px');
  opt.name = '';
  const one = h.rec(); h.api.drawOverlay(one.o, TL.msg + 3);
  assert.equal(size(one.ops.find(x => x.op === 'fillText').font), 104, 'a lone greeting is unchanged');
});

test('after the show the final frame stays alive on a slow clock, and pauses when it should', () => {
  const h = boot(), { api, uniforms, ovOps, events } = h, T = api.TL;
  const renders = () => ovOps.filter(x => x.op === 'clearRect').length;
  const camT = () => uniforms.filter(([k]) => k === 't').at(-1)[1];
  const endMs = (T.end + 0.02) * 1000;

  api.loop(1000);
  assert.equal(renders(), 1);
  assert.deepEqual(events, []);

  api.loop(endMs);                                         // the show ends: final frame + showend
  assert.equal(renders(), 2);
  assert.deepEqual(events, ['showend']);
  const tEnd = camT();
  assert.ok(Math.abs(tEnd - (T.end - T.run)) < 1e-6, 'the final frame is drawn at TL.end');

  let now = endMs + 10;
  api.loop(now);
  assert.equal(renders(), 2, 'throttled to about 30 fps');
  for (let i = 0; i < 50; i++) { now += 40; api.loop(now); }   // 2 s of real time
  assert.equal(renders(), 52, 'it keeps rendering after the show');
  assert.ok(Math.abs(camT() - tEnd - 0.8) < 0.03, `the clock runs at 0.4x (moved ${camT() - tEnd})`);
  assert.deepEqual(events, ['showend'], 'showend fires once');

  h.document.hidden = true;
  const n = renders();
  api.loop((now += 40)); api.loop((now += 40));
  assert.equal(renders(), n, 'paused while the tab is hidden');
  h.document.hidden = false;
  api.loop((now += 40));
  assert.equal(renders(), n + 1, 'resumes');

  h.rm.matches = true;
  const m = renders();
  api.loop((now += 40)); api.loop((now += 40));
  assert.equal(renders(), m, 'reduced motion: the final frame is static');
  h.rm.matches = false;

  h.clock.now = now; api.replay();                         // replay runs the show again, then ends again
  api.loop(now + 500);
  assert.equal(renders(), m + 1);
  api.loop(now + (T.end + 0.02) * 1000);
  assert.deepEqual(events, ['showend', 'showend']);

  const k = renders();                                     // seek freezes the picture (used by #end and #shot)
  h.sb.__x.seek(T.msg + 4.4);
  assert.equal(renders(), k + 1);
  api.loop(now + 99999);
  assert.equal(renders(), k + 1, 'a seeked frame stays frozen');
});

test('reduced motion from the start: the final frame is drawn once and stays still', () => {
  const h = boot(); h.rm.matches = true;
  const renders = () => h.ovOps.filter(x => x.op === 'clearRect').length, endMs = (h.api.TL.end + 0.02) * 1000;
  h.api.loop(endMs);
  assert.equal(renders(), 1);
  assert.deepEqual(h.events, ['showend']);
  h.api.loop(endMs + 100); h.api.loop(endMs + 200);
  assert.equal(renders(), 1);
});

test('?v= is bumped in both places in index.html', () => {
  const vs = [...read('index.html').matchAll(/\?v=(\d+)/g)].map(m => +m[1]);
  assert.ok(vs.length >= 2, 'stylesheet link and loader both carry ?v=');
  assert.ok(vs.every(v => v === vs[0]) && vs[0] >= 3, `versions: ${vs}`);
});

test('engine.js: lines wider than the 72-column terminal (report only, the file is not to be edited)', t => {
  const long = read('js/engine.js').split('\n').map((l, i) => [i + 1, l.length]).filter(([, n]) => n > 72);
  t.diagnostic(long.length ? `lines over 72 columns: ${long.map(([i, n]) => `${i}(${n})`).join(', ')}` : 'all lines fit');
});
