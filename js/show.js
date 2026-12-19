// show.js : options, themes, the timeline, and the terminal / countdown / message overlay.
// Needs: camera.js (camera) and window.ENGINE_SRC (set by index.html from js/engine.js).
const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const clean = s => (s || '').replace(/[^\p{L}\p{M}\p{N} ]/gu, '').trim().slice(0, 16);
const SRC = window.ENGINE_SRC.replace(/\s+$/, '');
const { SALT, shell, draw } = new Function(SRC)();

// ---- options: firework colours and message ----
// set: salts for each shell in turn, digit: salts of 2027, ui: message and name colour, sw: button
// name: shown under the swatch in the panel
// accent: the UI and terminal colour (--accent), key: the terminal's keyword and prompt colour
const THEMES = {
  matrix:  { name: 'Matrix', set: [['barium', 'titanium'], ['charcoal'], ['strontium', 'titanium'], ['aqua', 'barium'], ['titanium', 'barium'], ['charcoal', 'strontium'], ['barium'], ['strontium', 'charcoal']], digit: ['titanium', 'barium'], ui: ['#ffffff', '#ffc83d'], sw: '#0c2,#9fb', accent: '#2dff6a', key: '#ff4040' },
  red:     { name: 'Crimson', set: [['strontium'], ['titanium', 'strontium'], ['strontium'], ['charcoal']], digit: ['titanium', 'strontium'], ui: ['#ff5a50', '#ffffff'], sw: '#f22,#700', accent: '#ff5a50', key: '#ffc83d' },
  tiranga: { name: 'Tiranga', set: [['calcium'], ['titanium'], ['barium']], digit: null, ui: ['#ffffff', '#ff9933'], sw: '#f93 30%,#fff 45%,#fff 55%,#193 70%', accent: '#ff9933', key: '#2fd067' },
  real:    { name: 'Classic', set: [['charcoal'], ['strontium', 'titanium'], ['barium'], ['aqua', 'titanium'], ['calcium', 'sodium'], ['sodium'], ['sodium', 'strontium'], ['strontium'], ['charcoal'], ['barium', 'sodium'], ['aqua']], digit: ['titanium', 'sodium'], ui: ['#ffffff', '#ffd84d'], sw: '#f43,#fb2,#3d6,#2cc', accent: '#2dff6a', key: '#ff4040' },
};
// two lines: what is said, and to whom
const MSGS = [
  { k: 'hny',     short: 'Happy New Year',    full: n => ['Happy New Year', n] },
  { k: 'mubarak', short: 'Naya saal mubarak', full: n => ['Naya saal mubarak', n] },
  { k: 'love',    short: 'I love you',        full: n => ['Happy 2027', n ? 'I love you ' + n : 'I love you'] },
  { k: 'cheers',  short: 'Cheers to 2027',    full: n => ['Cheers to 2027', n] },
];
const cap = n => n ? n[0].toUpperCase() + n.slice(1) : '';
const opt = {
  name: cap(clean(params.get('t'))),
  c: Object.hasOwn(THEMES, params.get('c')) ? params.get('c') : 'matrix',
  m: Math.max(0, MSGS.findIndex(x => x.k === params.get('m'))),
};

// glyph -> points around its centre, the stars of a pattern shell
function glyph(ch, size, gap) {
  const c = document.createElement('canvas'); c.width = c.height = 600;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.font = '700 ' + size + 'px "Avenir Next","Helvetica Neue",Arial,sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 300, 300);
  const px = g.getImageData(0, 0, 600, 600).data, out = [];
  for (let y = 0; y < 600; y += gap) for (let x = (y / gap % 2) * gap / 2; x < 600; x += gap)
    if (px[(y * 600 + Math.round(x)) * 4 + 3] > 128) out.push([x - 300 + (Math.random() - .5) * 9, y - 300 + (Math.random() - .5) * 9]);
  return out;
}
const DIGITS = [...'2027'].map(d => glyph(d, 400, 18));

// the show: [boom time, x, y, radius, type]. One music bar is 1.98 s, so 2027 opens exactly 5 bars after the first burst
const Y = 11.2;
const PLAN = [
  [1.3, 540, 560, 470, 'willow'], [3.3, 285, 620, 320, 'peony'], [3.9, 790, 470, 340, 'chrys'], [4.8, 500, 740, 290, 'peony'],
  [5.5, 310, 400, 340, 'chrys'], [5.7, 800, 760, 220, 'ring'], [6.5, 720, 430, 370, 'peony'], [7.0, 260, 700, 280, 'chrys'],
  [7.5, 560, 520, 420, 'willow'], [8.1, 820, 650, 270, 'peony'], [8.4, 240, 440, 280, 'peony'],
  [Y + 2.6, 190, 1110, 170, 'peony'], [Y + 2.9, 890, 1080, 170, 'peony'], [Y + 3.6, 400, 1130, 180, 'chrys'],
  [Y + 4.6, 260, 480, 420, 'willow'], [Y + 4.9, 820, 460, 420, 'willow'], [Y + 5.3, 540, 390, 450, 'willow'],
];
// ---- palette: every terminal colour is derived from the theme's accent, so Red and Tiranga recolour the whole show ----
// The tones are saturation / lightness pairs taken from the original Matrix greens, applied at the accent's hue.
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgbHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
function hueOf(h) {
  const [r, g, b] = hexRgb(h).map(v => v / 255), mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (!d) return 0;
  return 60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4);
}
function tone(hue, s, l) {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l), f = n => { const k = (n + hue / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return rgbHex([f(0), f(8), f(4)].map(v => v * 255));
}
const PAL = { tok: {}, city: {} };
function paint() {
  const th = THEMES[opt.c], T = (s, l) => tone(hueOf(th.accent), s, l);
  Object.assign(PAL, { accent: th.accent, rgb: hexRgb(th.accent).join(','), key: th.key, text: T(88, 75), bright: T(100, 94), dim: T(42, 43), gutter: T(55, 27), op: T(51, 57), bar: T(37, 3) });
  // syntax colours of the typed code: '' plain, k keyword, f function, s string, n number, c comment, o operator
  Object.assign(PAL.tok, { '': PAL.text, k: PAL.key, f: PAL.accent, s: '#ffffff', n: PAL.bright, c: PAL.dim, o: PAL.op });
  Object.assign(PAL.city, { win: T(66, 50), hi: T(100, 86), lamp: T(100, 60) });
  // the page UI reads these two tokens (css/styles.css), so buttons, hairlines and focus rings follow the theme
  document.documentElement.style.setProperty('--accent', PAL.accent);
  document.documentElement.style.setProperty('--accent-rgb', PAL.rgb);
  camera.tint(th.accent === THEMES.matrix.accent ? null : PAL.city);   // Matrix and Classic keep the original skyline
}

let SHOW = [];
function applyOpts() {
  if (applyOpts.c === opt.c) return;
  applyOpts.c = opt.c;
  paint();
  const { set, digit } = THEMES[opt.c];
  SHOW = PLAN.map((p, i) => shell(...p, ...set[i % set.length]));
  DIGITS.forEach((pts, i) => SHOW.push(shell(Y + i * 0.16, 171 + i * 246, 560, 130, 'digit', ...(digit || [[['calcium'], ['titanium'], ['titanium'], ['barium']][i][0], null]), pts)));
}
applyOpts();

// ---- syntax colours for the typed code ----
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function tokens(line) {
  const re = /(\/\/.*$)|("[^"]*")|\b(const|let|for|if|return|function|new|continue)\b|\b(\d+\.?\d*)\b|([A-Za-z_]\w*)(?=\s*\()|([=+\-*/%<>?:!&|]+)/g;
  const out = []; let last = 0, m;
  while ((m = re.exec(line))) {
    if (m.index > last) out.push(['', line.slice(last, m.index)]);
    out.push([m[1] ? 'c' : m[2] ? 's' : m[3] ? 'k' : m[4] ? 'n' : m[5] ? 'f' : 'o', m[0]]);
    last = re.lastIndex;
  }
  if (last < line.length) out.push(['', line.slice(last)]);
  return out;
}
const FS = 21, LH = 30, LINES = SRC.split('\n'), TOTAL = SRC.length;
const TOK = LINES.map(tokens);
const STARTS = []; { let s = 0; for (const l of LINES) { STARTS.push(s); s += l.length + 1; } }

// ---- timeline (seconds), locked to the music ----
const TL = { code: 0.5, run: 12.56 };   // one more music bar (1.98 s) than before, so the code has time
TL.cmd = 9.2;                  // node fireworks.js
TL.log = 9.6;                   // shells get armed one by one
TL.count = TL.run - 1.98;       // 3, 2, 1: one bar, a third each
TL.cps = TOTAL / (TL.cmd - 0.25 - TL.code);
TL.msg = TL.run + Y + 1.2;
TL.end = TL.run + Y + 9.4;

const typeText = (s, t0, cps, t) => s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));
const clamp = x => Math.max(0, Math.min(1, x));
const lineAt = n => { let li = 0; while (li + 1 < LINES.length && STARTS[li + 1] <= n) li++; return li; };
const VIEW_H = 940;
const scrollFor = li => Math.max(0, 18 + (li + 1) * LH - VIEW_H + 90);
const octx = $('ov').getContext('2d');
$('ov').width = $('cv').width; $('ov').height = $('cv').height;
function render(t) {
  camera(SHOW, t - TL.run, draw);
  const k = $('ov').width / 1080;
  octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, $('ov').width, $('ov').height); octx.setTransform(k, 0, 0, k, 0, 0);
  drawOverlay(octx, t);
}

// fit the stage in the window. The panel is a bottom sheet over the sea, so opening it never moves or resizes the stage
function fit() {
  const w = $('wrap').clientWidth, h = $('wrap').clientHeight;  // not innerWidth: mobile grows it to fit the 1080px stage
  const s = Math.min(w / 1080, h / 1920);
  $('stage').style.top = h / 2 + 'px';
  $('stage').style.transform = `translate(-50%,-50%) scale(${s})`;
}
addEventListener('resize', fit);

// the animation clock. ui.js starts the loop. At the last frame of the show it fires a "showend" event, then the final
// frame stays alive: the sea and rain keep moving on a slow clock, at about 30 fps. It holds still while the tab is
// hidden, and for people who asked for reduced motion.
const RMQ = matchMedia('(prefers-reduced-motion: reduce)');
const LIVE_SLOW = 0.4, LIVE_MS = 33;
let start = performance.now(), frozen = null, ended = false, liveT = 0, liveAt = 0, last = start;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;   // a long gap (tab was away) never jumps the clock
  if (frozen === null) {
    const t = (now - start) / 1000;
    if (t < TL.end) render(t);
    else if (!ended) { ended = true; liveT = 0; liveAt = now; render(TL.end); document.dispatchEvent(new Event('showend')); }
    else if (!document.hidden && !RMQ.matches) {
      liveT += dt * LIVE_SLOW;
      if (now - liveAt >= LIVE_MS) { liveAt = now; render(TL.end + liveT); }
    }
  }
  requestAnimationFrame(loop);
}
const replay = () => { frozen = null; ended = false; start = performance.now(); };

window.__x = { TL, play: replay, seek(t) { frozen = t; render(t); } };

// ---- terminal, countdown and message, drawn live on the overlay canvas ----
// same face as the page (--mono in css/styles.css), so the message looks identical on every phone
const MONO = '"Space Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace';
const LS = 30, LLH = 35;   // the command and [ARMED] log: 30 stage-px is about 11 CSS px on a 390 px wide phone
const JUNK = [...'०१२३४५६७८९#$%&@!?<>/{}01'];
const rnd = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
// text that starts as noise and locks in letter by letter
const decode = (txt, p, t) => [...txt].map((c, i, a) => c === ' ' || i / a.length < p * 1.35 - 0.35 ? c : JUNK[Math.floor(rnd(i, Math.floor(t * 18)) * JUNK.length)]).join('');
function drawOverlay(o, t) {
  o.textBaseline = 'alphabetic'; o.textAlign = 'left'; o.globalAlpha = 1;
  const gone = t - TL.run;                  // after launch the letters drop out of the terminal like rain
  if (gone < 1.1) {
    // whole lines slide in one by one, scroll is continuous
    const a = clamp(1 - gone / 0.35), lf = clamp((t - TL.code) / (TL.cmd - 0.25 - TL.code)) * (LINES.length + 1), li = Math.min(LINES.length - 1, Math.floor(lf)), fr = lf >= LINES.length ? 1 : lf - li, n = t < TL.code ? 0 : STARTS[li] + LINES[li].length + 1, sc = scrollFor(Math.min(lf, LINES.length) - 1);
    o.globalAlpha = a;
    // hacker window: black glass, glowing hairline, corner brackets, scanlines, status bar
    o.fillStyle = 'rgba(0,3,1,.93)'; o.fillRect(36, 200, 1008, 1250);
    o.shadowColor = PAL.accent; o.shadowBlur = 24; o.strokeStyle = `rgba(${PAL.rgb},.55)`; o.lineWidth = 1.5; o.strokeRect(36, 200, 1008, 1250); o.shadowBlur = 0;
    o.strokeStyle = PAL.accent; o.lineWidth = 4;
    for (const [x, y, dx, dy] of [[30, 194, 1, 1], [1050, 194, -1, 1], [30, 1456, 1, -1], [1050, 1456, -1, -1]]) { o.beginPath(); o.moveTo(x + dx * 46, y); o.lineTo(x, y); o.lineTo(x, y + dy * 46); o.stroke(); }
    o.fillStyle = PAL.bar; o.fillRect(37, 201, 1006, 48);
    o.fillStyle = `rgba(${PAL.rgb},.35)`; o.fillRect(37, 249, 1006, 1);
    o.font = `700 24px ${MONO}`; o.fillStyle = PAL.accent; o.fillText('┌──(root㉿2027)-[~/fireworks]', 56, 233);
    o.textAlign = 'right'; o.fillStyle = RMQ.matches || Math.floor(t * 2) % 2 ? '#ff3030' : '#7a1515'; o.fillText('● REC', 1022, 233);
    o.fillStyle = PAL.dim; o.font = `20px ${MONO}`; o.fillText(`ssh 10.20.27.1  ·  ${LINES.length} lines`, 920, 233); o.textAlign = 'left';
    o.strokeStyle = `rgba(${PAL.rgb},.3)`; o.lineWidth = 1; o.setLineDash([6, 6]); o.beginPath(); o.moveTo(36, 1200); o.lineTo(1044, 1200); o.stroke(); o.setLineDash([]);
    o.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 251; y < 1450; y += 4) o.fillRect(37, y, 1006, 2);
    o.shadowColor = `rgba(${PAL.rgb},.7)`; o.shadowBlur = 8;
    // the terminal's block cursor (the only filled rectangle in the accent colour)
    const caret = (x, y, size) => { o.fillStyle = PAL.accent; o.fillRect(x + 1, y - size * 0.9, size * 0.55, size * 1.15); };
    // code
    o.save(); if (gone < 0) { o.beginPath(); o.rect(38, 252, 1004, VIEW_H); o.clip(); }
    o.font = `${FS}px ${MONO}`;
    const cw = o.measureText('M').width;
    for (let i = 0; i <= Math.min(LINES.length - 1, Math.ceil(lf)); i++) {
      const fi = gone < 0 ? clamp(lf - i) : 1;
      const y = 258 + (i + 1) * LH - sc + (1 - fi) * 22;
      o.globalAlpha = a * fi;
      if (y < 245 || y > 252 + VIEW_H + 30) continue;
      if (gone < 0) { o.fillStyle = PAL.gutter; o.textAlign = 'right'; o.fillText(String(i + 1), 92, y); o.textAlign = 'left'; }
      let x = 112, left = Infinity;
      for (const [c, txt] of TOK[i]) {
        if (left <= 0) break;
        const part = txt.slice(0, left); left -= part.length; o.fillStyle = PAL.tok[c];
        if (gone < 0) { o.fillText(part, x, y); x += part.length * cw; }
        else for (const ch of part) {
          if (ch !== ' ') { const r = rnd(x, i); o.globalAlpha = clamp(1.1 - gone * (0.9 + r * 0.5)); o.fillText(ch, x, y + gone * gone * (500 + r * 1500)); }
          x += cw;
        }
      }
      // the cursor sits at the end of the line being typed, solid while typing
      if (gone < 0 && i === li && lf < LINES.length && t >= TL.code) { o.globalAlpha = a; caret(x, y, FS); }
    }
    o.restore();
    // log: the real list of shells in this show. 30 px, so only the last 5 fit; the code above stays at 21 px
    // because engine.js is typed here and 72 columns at 21 px exactly fill the window
    o.globalAlpha = a; o.font = `${LS}px ${MONO}`;
    const lw = o.measureText('M').width;
    if (t >= TL.cmd) {
      const typed = typeText('node fireworks.js', TL.cmd, 40, t), px = 58 + 13 * lw;
      o.fillStyle = PAL.key; o.fillText('root@2027:~#', 58, 1240); o.fillStyle = PAL.bright; o.fillText(typed, px, 1240);
      // solid while typing, then blinking (solid for reduced motion)
      if (gone < 0 && (typed.length < 17 || RMQ.matches || Math.floor((t - TL.cmd) * 2) % 2 === 0)) caret(px + typed.length * lw, 1240, LS);
    }
    const m = Math.min(SHOW.length, Math.floor((t - TL.log) * 24)), at = Math.max(0, m - 5);
    for (let i = at; i < m; i++) {
      const s = SHOW[i], y = 1282 + (i - at) * LLH, salt = Object.keys(SALT).find(k => SALT[k] === s.c1);
      o.fillStyle = PAL.accent; o.fillText('[ARMED]', 58, y); o.fillStyle = PAL.text;
      o.fillText(`shell ${String(i + 1).padStart(2, '0')}/${SHOW.length}  ${s.type.padEnd(7)} ${salt.padEnd(10)} stars ${s.v.length}`, 58 + 8 * lw, y);
    }
    o.shadowBlur = 0;
  }
  // countdown
  if (t >= TL.count && t < TL.run) {
    const p = (t - TL.count) / 0.66, n = String(3 - Math.floor(p)), q = p % 1, jit = 0;
    const fin = RMQ.matches ? 1 : clamp((t - TL.count) / 0.25); o.globalAlpha = 0.72 * fin; o.fillStyle = '#000'; o.fillRect(0, 0, 1080, 1920);
    o.textAlign = 'center'; o.font = `700 680px ${MONO}`;
    // reduced motion: each digit stays solid for its whole second, with no fade in or out
    o.globalAlpha = RMQ.matches ? 1 : clamp(q * 5) * clamp((1 - q) * 6); o.fillStyle = '#ff2424'; o.shadowColor = '#ff0000'; o.shadowBlur = 60; o.fillText(n, 540 + jit, 1010); o.shadowBlur = 0;
    o.globalAlpha = fin; o.font = `700 40px ${MONO}`; o.fillText('LAUNCH SEQUENCE', 540, 1120);
  }
  // message
  if (t >= TL.msg) {
    const [a, b] = MSGS[opt.m].full(opt.name).map(x => x.toUpperCase()), ui = THEMES[opt.c].ui, p = (t - TL.msg) / 0.9;
    o.textAlign = 'center'; o.globalAlpha = RMQ.matches ? 1 : clamp(p * 4);
    // the largest size at which txt fits the 960 px safe width, never above max
    const fitSize = (txt, max) => { o.font = `700 100px ${MONO}`; return Math.min(max, 100 * 960 / o.measureText(txt).width); };
    const line = (txt, size, y, col, p) => {
      o.font = `700 ${size}px ${MONO}`; o.lineJoin = 'round'; o.lineWidth = 10; o.strokeStyle = 'rgba(0,0,0,.75)';
      const d = RMQ.matches ? txt : decode(txt, clamp(p), t); o.strokeText(d, 540, y);
      o.fillStyle = col; o.shadowColor = col; o.shadowBlur = 30; o.fillText(d, 540, y); o.shadowBlur = 0;
    };
    // the name line is the largest; the greeting is capped at 82% of it, so a long name never gets out-shouted
    const sb = b ? fitSize(b, 140) : 0, sa = b ? Math.min(fitSize(a, 96), sb * 0.82) : fitSize(a, 104);
    line(a, sa, b ? 905 : 930, ui[0], p);
    if (b && (RMQ.matches || p > 0.35)) line(b, sb, 1035, ui[1], p - 0.35);
  }
  o.globalAlpha = 1; o.textAlign = 'left';
}
