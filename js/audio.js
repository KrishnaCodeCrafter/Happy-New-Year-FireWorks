// audio.js : firework sounds, mixing, music loading and playback.
// Needs: show.js (TL, SHOW, replay, $, params)

// ---- sound: firework booms plus a tune, mixed once into one buffer for live play ----
const DUR = TL.end + 0.4;
// thump on launch, boom just after the flash (sound is slower than light), crackle for shells with embers.
// Written straight into samples: the same thing with ~1000 WebAudio nodes took about 15 s to mix.
function fireworkSounds(rate) {
  const L = new Float32Array(Math.ceil(DUR * rate)), R = new Float32Array(L.length);
  const hit = (when, freq, dur, vol, pan, crackle) => {
    const i0 = Math.round(when * rate), n = Math.round(dur * rate), p = (Math.max(-1, Math.min(1, pan)) + 1) * Math.PI / 4;
    const l = Math.cos(p), r = Math.sin(p); let y1 = 0, y2 = 0, prev = 0;
    for (let i = 0; i < n && i0 + i < L.length; i++) {
      const q = i / n, x = Math.random() * 2 - 1; let v;
      if (crackle) { v = (x - prev) * 0.6; prev = x; }
      else { const k = 1 - Math.exp(-6.283 * freq * 5 ** -q / rate); y1 += k * (x - y1); y2 += k * (y1 - y2); v = y2 * 3; }
      v *= vol * Math.exp(-9 * q); L[i0 + i] += v * l; R[i0 + i] += v * r;
    }
  };
  for (const s of SHOW) {
    const pan = (s.x - 540) / 700, b = TL.run + s.boom + 0.12;
    hit(TL.run + Math.max(0, s.up), 220, 0.35, 0.4, pan);
    hit(b, 1400, 0.12, 0.6, pan); hit(b, 260, 1.6, 1.5, pan);
    if (s.T.gap) for (let i = 0; i < 60; i++)
      hit(b + 0.7 + Math.random() * s.T.life * 0.7, 0, 0.03, 0.05 + Math.random() * 0.1, pan + Math.random() * 0.4 - 0.2, true);
  }
  return [L, R];
}
async function mix(song, rate) {
  const ac = new OfflineAudioContext(2, Math.ceil(DUR * rate), rate);
  const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
  const fx = ac.createGain(); fx.gain.value = song ? 0.55 : 1; fx.connect(comp);
  const fb = ac.createBuffer(2, Math.ceil(DUR * rate), rate), fs = ac.createBufferSource();
  fireworkSounds(rate).forEach((d, i) => fb.getChannelData(i).set(d));
  fs.buffer = fb; fs.connect(fx); fs.start(0);
  if (song) {
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = song; s.loop = true;
    g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(0.8, 0.05);
    g.gain.setValueAtTime(0.8, DUR - 2.2); g.gain.linearRampToValueAtTime(0, DUR - 0.2);
    s.connect(g).connect(comp); s.start(0);
  }
  const out = await ac.startRendering();
  let peak = 0; for (let c = 0; c < 2; c++) for (const v of out.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) for (let c = 0; c < 2; c++) { const d = out.getChannelData(c), k = 0.85 / peak; for (let i = 0; i < d.length; i++) d[i] *= k; }
  return out;
}
const MUSIC = [{ k: 'auld', label: 'Auld Lang Syne', src: 'auld-lang-syne' }, { k: 'drop', label: 'Midnight Drop', src: 'midnight-drop' }, { k: 'dhol', label: 'Desi Dhol', src: 'desi-dhol' }, { k: 'mp3', label: '+ MP3' }, { k: 'none', label: 'Fireworks only' }];
// music/ sits next to index.html, so a relative path works on GitHub Pages (project or user site)
const BASE = './';
const songFile = k => fetch(BASE + 'music/' + MUSIC.find(x => x.k === k).src + '.mp3').then(r => { if (!r.ok) throw new Error('The song did not load.'); return r.arrayBuffer(); }).then(b => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b));
let music = MUSIC.some(x => x.src && x.k === params.get('s')) ? params.get('s') : 'drop', userMp3 = null, userMp3Name = '';
const musicCache = {};
// Always mixed at 44.1 kHz so it can be prepared BEFORE the first tap (no AudioContext needed yet);
// the browser resamples it when it plays on a 48 kHz device.
const RATE = 44100;
function musicBuffer(rate = RATE) {
  const key = music + rate + (music === 'mp3' ? userMp3Name : '');
  if (musicCache[key]) return musicCache[key];
  const p = (music === 'none' ? Promise.resolve(null) : music === 'mp3' ? Promise.resolve(userMp3) : songFile(music)).then(b => mix(b, rate));
  p.catch(() => delete musicCache[key]);
  return musicCache[key] = p;
}
// The file is only decoded in this browser tab; it is never uploaded anywhere.
async function readMp3(file) {
  if (!/\.mp3$/i.test(file.name)) throw new Error('Only .mp3 files are allowed.');
  if (file.type && !/^audio\/(mpeg|mp3)$/i.test(file.type)) throw new Error('That is not an MP3 file.');
  if (file.size > 15e6) throw new Error('MP3 must be under 15 MB.');
  const head = new Uint8Array(await file.slice(0, 3).arrayBuffer());
  const id3 = head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33, sync = head[0] === 0xff && (head[1] & 0xe0) === 0xe0;
  if (!id3 && !sync) throw new Error('That is not a real MP3 file.');
  try { return await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await file.arrayBuffer()); }
  catch { throw new Error('Could not read this MP3.'); }
}
let actx = null, playing = null;
function audioCtx() {
  // must be created / resumed inside a tap or click, which ui.js does when "Launch" is pressed
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  actx.resume(); return actx;
}
function stopMusic() { if (playing) { try { playing.stop(); } catch {} playing = null; } }
// Mix, then start sound and picture together. Created synchronously first so Safari still counts it as part of the tap.
async function playMusic() {
  stopMusic();
  const ac = audioCtx(), mine = playMusic.id = {}, buf = await musicBuffer();
  if (mine !== playMusic.id) return;         // another song was tapped while this one loaded
  const s = ac.createBufferSource(); s.buffer = buf; s.connect(ac.destination);
  replay();
  s.start(); playing = s;
}
// If a song cannot be loaded, play the fireworks alone and tell the page (ui.js listens).
function playAll() {
  return playMusic().catch(e => {
    if (music === 'none') { replay(); return; }
    music = 'none';
    document.dispatchEvent(new CustomEvent('musicfail', { detail: e.message }));
    return playMusic().catch(() => replay());
  });
}
