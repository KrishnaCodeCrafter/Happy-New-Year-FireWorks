// ui.js : the Launch screen, Replay, the customise panel and the personal link. Loaded last.
// Needs: show.js (opt, THEMES, MSGS, applyOpts, fit, replay, loop, TL, esc, cap, clean, $)
//        audio.js (MUSIC, music, musicBuffer, playAll, stopMusic, readMp3)

const maker = $('maker'), pill = $('pill'), launch = $('launch');
// a "guest" opened a personal link (?t=Name): they only watch, they do not get the panel
const guest = !!(params.get('t') && opt.name);
document.body.classList.add('pre');
if (guest) document.body.classList.add('guest');
maker.classList.add('min');
// the panel is a labelled region; opening and hiding it moves focus (a hidden element would otherwise drop it)
maker.setAttribute('role', 'region'); maker.setAttribute('aria-label', 'Make yours'); maker.tabIndex = -1;
let launched = false, opened = false;
// while the Launch card is open, nothing behind it can be tabbed to or read by a screen reader
const setInert = on => document.querySelectorAll('#wrap,#replay,#maker,#pill,#mine').forEach(e => { e.inert = on; });

// ---- screen readers: the canvas label carries the real message (with the name), and a live region announces it when the show ends ----
const greeting = () => MSGS[opt.m].full(opt.name).filter(Boolean).join('. ');
const labelCanvas = () => $('ov').setAttribute('aria-label', 'A hacker terminal types firework code, then fireworks spell 2027. The message reads: ' + greeting() + '.');
labelCanvas();

// ---- note line under the panel ----
function note(msg, err) {
  const mo = $('mo'); if (!mo) return;
  mo.innerHTML = '<div class="note"></div>';
  mo.firstChild.textContent = msg;
  mo.firstChild.classList.toggle('err', !!err);
}
function syncChips() {
  maker.querySelectorAll('.chip').forEach(c => { c.classList.toggle('on', c.dataset.k === music); c.setAttribute('aria-pressed', c.dataset.k === music); });
}
// audio.js tells us when a song could not be loaded and it fell back to "fireworks only"
document.addEventListener('musicfail', e => { syncChips(); note('That song did not load, so this plays with fireworks only.', true); console.warn(e.detail); });

// ---- launch screen: browsers only allow sound after a tap, so the show starts from a button ----
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
launch.setAttribute('role', 'dialog');
launch.setAttribute('aria-modal', 'true');
launch.setAttribute('aria-labelledby', 'lh');
launch.innerHTML = `<div class="lc">
  <h1 id="lh"><span class="sr" id="lht"></span><span id="lhv" aria-hidden="true"></span><span class="cur" aria-hidden="true"></span></h1>
  <p id="lp"></p>
  <button type="button" id="go" disabled>Preparing sound…</button>
  <small>Best with sound on</small>
</div>`;
const headline = guest ? 'A surprise for ' + opt.name : 'Happy New Year, in code';
$('lht').textContent = headline;       // screen readers get the real text, not the noise
// the headline decodes out of noise, the same idea as the final message; the noise is Latin-only so the line never reflows
const NOISE = [...'#$%&@!?<>/{}01'];
function decodeIn(el, txt, ms) {
  if (REDUCED) { el.textContent = txt; return; }
  const t0 = performance.now();
  (function tick(now) {
    const p = Math.min(1, (now - t0) / ms);
    el.textContent = [...txt].map((c, i, a) => c === ' ' || i / a.length < p * 1.35 - 0.35 ? c : NOISE[Math.floor(Math.random() * NOISE.length)]).join('');
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}
decodeIn($('lhv'), headline, 1100);
$('lp').textContent = guest ? 'Someone sent you a New Year firework show.' : 'A terminal types the code. Then it fires.';

const ready = () => { $('go').disabled = false; $('go').textContent = 'Launch 2027'; $('go').focus({ preventScroll: true }); };
// mix the song and the booms while the person is still reading (needs no tap)
musicBuffer().then(ready).catch(() => {
  music = 'none';
  $('lp').textContent = 'The music could not load, so you will get the fireworks only.';
  musicBuffer().then(ready).catch(ready);
});
$('go').onclick = () => {
  launched = true;
  setInert(false);
  launch.classList.add('leaving');              // fades out over 0.4 s while the show starts underneath
  setTimeout(() => { launch.hidden = true; }, REDUCED ? 0 : 420);
  document.body.classList.remove('pre');
  playAll();            // must run inside this tap so the browser allows sound
  fit();
};

// ---- replay: button and the R key ----
// a guest's end-card (Replay, Make yours) is hidden while the show runs, so replaying hides it again
const again = () => { document.body.classList.remove('ended'); playAll(); };
$('replay').onclick = () => { if (launched) again(); };
addEventListener('keydown', e => {
  if (launched && e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !/INPUT|SELECT/.test(e.target.tagName)) again();
});

// when the show ends, offer the panel once; guests get the end-card (Replay, Make yours) instead
document.addEventListener('showend', () => {
  const live = $('live'); live.textContent = '';
  setTimeout(() => { live.textContent = greeting(); }, 50);   // cleared first, so a replay is announced again
  if (guest) { document.body.classList.add('ended'); return; }
  if (opened) return;
  opened = true; maker.classList.remove('min');
});

// ---- customise panel and personal link ----
pill.onclick = () => { maker.classList.remove('min'); maker.focus({ preventScroll: true }); };
const linkFor = () => {
  const q = new URLSearchParams({ t: opt.name });
  if (opt.c !== 'matrix') q.set('c', opt.c);
  if (opt.m) q.set('m', MSGS[opt.m].k);
  if (music !== 'mp3' && music !== 'none') q.set('s', music);
  return location.origin + location.pathname + '?' + q;
};
function makerUI() {
  const sw = Object.entries(THEMES).map(([k, p]) => `<button type="button" class="sw" data-c="${k}" aria-pressed="${k === opt.c}"><i style="background:linear-gradient(135deg,${p.sw})"></i><span>${p.name}</span></button>`).join('');
  const sel = MSGS.map((m, i) => `<option value="${i}"${i === opt.m ? ' selected' : ''}>${m.short}</option>`).join('');
  const chips = MUSIC.map(x => `<button type="button" class="chip${x.k === music ? ' on' : ''}" data-k="${x.k}" aria-pressed="${x.k === music}">${x.k === 'mp3' && userMp3Name ? esc(userMp3Name) : x.label}</button>`).join('');
  maker.innerHTML = `<div class="hd"><b>Make yours</b><button type="button" class="x">Hide</button></div>
    <div class="row" style="margin-top:0"><input id="mn" maxlength="16" placeholder="Name (friend, family, you)" aria-label="Name" aria-describedby="mnerr" autocomplete="off" value="${esc(opt.name)}"></div>
    <p class="note err" id="mnerr" role="alert"></p>
    <div class="row"><select id="ms" aria-label="Message">${sel}</select></div>
    <div class="row sws" role="group" aria-label="Colours">${sw}</div>
    <div class="row"><div class="chips" role="group" aria-label="Music">${chips}</div></div>
    <input type="file" id="mf" accept=".mp3,audio/mpeg" hidden>
    <div class="row acts"><button type="button" class="btn ghost" id="mk">Get link</button><button type="button" class="btn" id="mv">Preview</button></div>
    <div id="mo"></div>
    <p class="sr" id="st" role="status"></p>`;
  // once a link is shown, the Preview / Get link row steps aside so the sheet stays short; any edit brings it back
  const unlink = () => { maker.classList.remove('linked'); $('mo').textContent = ''; $('st').textContent = ''; };
  maker.querySelector('.x').onclick = () => { maker.classList.add('min'); pill.focus({ preventScroll: true }); };
  maker.querySelectorAll('.chip').forEach(c => c.onclick = () => {
    if (c.dataset.k === 'mp3') return $('mf').click();
    music = c.dataset.k; syncChips(); unlink(); playAll();
  });
  $('mf').onchange = async () => {
    const f = $('mf').files[0]; $('mf').value = '';
    if (!f) return;
    try {
      userMp3 = await readMp3(f); userMp3Name = f.name.replace(/\.mp3$/i, '').slice(0, 12);
      music = 'mp3';
      maker.querySelector('.chip[data-k="mp3"]').textContent = userMp3Name; syncChips();
      playAll();
    } catch (e) { note(e.message, true); }
  };
  maker.querySelectorAll('.sw').forEach(b => b.onclick = () => {
    opt.c = b.dataset.c; maker.querySelectorAll('.sw').forEach(x => x.setAttribute('aria-pressed', x === b)); applyOpts(); unlink(); playAll();
  });
  $('ms').onchange = () => { opt.m = +$('ms').value; labelCanvas(); unlink(); playAll(); };
  $('mn').oninput = () => {
    opt.name = cap(clean($('mn').value)); labelCanvas();
    $('mnerr').textContent = ''; $('mn').removeAttribute('aria-invalid'); unlink();
  };
  // an inline message (announced as an alert) instead of swapping the placeholder
  const needName = () => {
    if (opt.name) return true;
    $('mnerr').textContent = 'Type a name first.'; $('mn').setAttribute('aria-invalid', 'true'); $('mn').focus();
    return false;
  };
  $('mv').onclick = () => playAll();
  $('mk').onclick = () => {
    if (!needName()) return;
    const url = linkFor(), text = 'I launched a New Year firework for you: ' + url;
    $('mo').innerHTML = '<div class="url"></div><div class="row"><button type="button" class="btn ghost" id="mc">Copy link</button><a class="btn" id="mw" target="_blank" rel="noopener">Send on WhatsApp</a></div>';
    $('mo').querySelector('.url').textContent = url;
    $('mw').href = 'https://wa.me/?text=' + encodeURIComponent(text);
    maker.classList.add('linked');
    $('mc').focus();                              // the button that was pressed has stepped aside
    $('mc').onclick = () => navigator.clipboard.writeText(url).then(() => {
      $('mc').textContent = 'Copied'; $('st').textContent = 'Link copied';
      setTimeout(() => { if ($('mc')) $('mc').textContent = 'Copy link'; $('st').textContent = ''; }, 2000);
    }).catch(() => { $('mc').textContent = 'Copy the link above'; $('st').textContent = 'Could not copy. Copy the link above.'; });
  };
}
if (guest) {
  // someone opened a link made for them: when the show ends, an end-card fades in with Replay and a link to make their own
  const a = document.createElement('a'), bar = document.createElement('div');
  a.id = 'mine'; a.href = location.pathname; a.textContent = 'Make yours';
  bar.id = 'endcard'; bar.append($('replay'), a);
  document.body.appendChild(bar);
} else {
  makerUI();
}

// ---- #shot: dev helper that makes the link-preview image. Open /#shot on the local server; it downloads og-image.jpg ----
function shareShot() {
  const W = 1200, H = 630, k = $('cv').width / 1080, sh = Math.round(1080 * H / W), y0 = 646;   // a 1080 x 567 slice of the stage around the message
  __x.seek(TL.msg + 4.4);                       // draw and copy in the same task: the WebGL buffer is only readable right after it is drawn
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  for (const src of [$('cv'), $('ov')]) g.drawImage(src, 0, y0 * k, 1080 * k, sh * k, 0, 0, W, H);
  c.toBlob(b => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'og-image.jpg'; a.click();
    console.info('og-image.jpg is ' + Math.round(b.size / 1024) + ' KB. Put it next to index.html (aim for under about 300 KB).');
  }, 'image/jpeg', 0.84);
}

// ---- go ----
fit();
if (location.hash.includes('shot')) {
  launch.hidden = true; document.body.classList.remove('pre'); launched = true; shareShot();
} else if (location.hash.includes('end')) {   // #end jumps to the finished message (handy for testing)
  launch.hidden = true; document.body.classList.remove('pre'); launched = true; __x.seek(TL.msg + 4.4);
  document.dispatchEvent(new Event('showend'));   // the clock is frozen, so fire the end-state by hand: panel for makers, end-card for guests
} else {
  setInert(true);
  __x.seek(3);                                // a frame with the terminal typing, behind the Launch screen
}
requestAnimationFrame(loop);
