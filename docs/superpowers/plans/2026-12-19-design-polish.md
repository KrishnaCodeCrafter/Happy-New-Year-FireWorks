# Design Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make "Happy New Year, in code" look cohesive, crafted and shareable on phones opened from a WhatsApp link, without touching the show's timing or physics.

**Architecture:** The WebGL show is the one loud element. The DOM chrome (launch card, panel, buttons) inherits its terminal language through CSS tokens, one self-loaded monospace font, hairline borders and corner brackets. Canvas text and DOM text share the same font so the message looks identical on every device.

**Tech Stack:** Plain HTML/CSS/JS, WebGL2, Canvas 2D, Web Audio. No build step, no backend. Served by GitHub Pages.

**Spec:** "Design direction" below. Audience confirmed 2026-12-19: recipients open the link **on phones via WhatsApp**. Phone-first (360-430 px wide). Desktop only has to not break.

## Design direction

The machine speaks in phosphor green. The person speaks in marigold.

| Token | Value | Role |
|---|---|---|
| Void | `#000000` | ground |
| Panel | `rgba(0,3,1,.94)` | same black as the terminal window drawn on the canvas |
| Phosphor | `#2dff6a` | machine voice, primary action, focus ring |
| Marigold | `#ffc83d` | human voice: names, greeting, "Make yours" after the show |
| Ember | `#ff3b2f` | countdown, REC, errors only |
| Ash | `#9db0a4` | secondary text (about 9:1 on black) |

- **Type:** one monospace (Space Mono 400/700) for DOM and canvas. Mono keeps the decode/scramble effect from jittering. Sentence case, no all-caps eyebrows.
- **Shape:** 4 px radius, 1 px phosphor hairline (about 30% alpha), corner brackets borrowed from the canvas terminal. Glow only on the primary action. No 999 px pills.
- **Motion:** only in response to an action, plus a living final frame. Everything respects `prefers-reduced-motion`.
- **Avoid:** accent on one headline word, numbered steps, "->" on buttons, SaaS-card grids.

## Global Constraints

- No build step. Scripts are plain files sharing globals; load order stays `camera, show, audio, ui`.
- Do not change `TL` timings in `js/show.js` (locked to music bars of 1.98 s).
- Do not edit `js/engine.js` (it is typed on screen; line width matters. Lines must stay at or under 72 characters to fit the terminal).
- Bump `?v=` in `index.html` whenever CSS or JS changes.
- Share image must be absolute-URL, small, and JPEG (a grainy PNG of the final frame is megabytes).
- Phone widths 360-430 px must work first; 320 px must not break.

## Review Focus

- Font CDN slow or blocked: the show must still start within about 2.5 s using the fallback mono.
- Music fails to load: Launch card still enables and explains (existing `musicfail` path).
- 16-character names (and Hindi names): message and Launch headline must not overflow.
- 320-360 px wide phones: panel controls must not clip or overlap.
- `prefers-reduced-motion`: no scrambling, blinking, fades or strobing.
- iPhone notch and home indicator: nothing sits under system UI.

---

## Status

| Phase | State |
|---|---|
| 0 Baseline screenshots | you |
| 1 Share card | code done; needs your `og-image.jpg` and real URL |
| 2 Tokens and type | done (font now self-hosted, see Phase 7) |
| 3 Launch screen | done |
| 4 Show overlay | code done, checked in node (`node --test tests/`); needs your phone check |
| 5 Panel and end-state | code done, checked in node; needs your phone check (see Phase 5) |
| 6 Accessibility and polish | code done, checked in node; width sweep and Lighthouse are yours |
| 7 Ship | font self-hosted, README done; needs your URL, og-image.jpg and deploy |

---

### Phase 0: Baseline

- [ ] Serve with `python -m http.server 8000`. Screenshot at 390x844: launch, mid-typing, countdown, `/#end`, panel open, guest link `/?t=Asha&c=red`. Keep them for before/after.

### Phase 1: Share card (first impression in WhatsApp)

**Files:** Modify `index.html`, `js/ui.js`, `README.md`. Create `og-image.jpg` (generated).

- [x] Add `og:url`, `og:site_name`, `og:image:type/width/height/alt`, `twitter:title/description/image/image:alt`; point `og:image` at `og-image.jpg`.
- [x] Add dev helper `#shot` in `js/ui.js`: renders the finished frame, crops to 1200x630, downloads `og-image.jpg`.
- [ ] Run `/#shot`, move the file into the repo root, keep it small (aim under about 300 KB; WhatsApp is picky).
- [ ] Replace `YOUR-USERNAME` / repo in the absolute URLs once the final URL is known.
- [ ] Done when: pasting the deployed URL into WhatsApp shows the image (append `?x=1` to dodge WhatsApp's preview cache).

### Phase 2: Tokens and type

**Files:** Modify `css/styles.css`, `index.html`, `js/show.js`.

- [x] `:root` tokens in `css/styles.css`; no hardcoded colours outside `:root`.
- [x] Load Space Mono 400/700 (Google Fonts link with preconnect for now; self-hosting later, see Phase 7).
- [x] Loader in `index.html` waits for the font (max 2.5 s) before starting the scripts, so canvas text never draws in the fallback.
- [x] `const MONO` in `js/show.js` starts with `"Space Mono"`.
- [ ] Done when: `HAPPY NEW YEAR` renders in the same face on Chrome Android, iOS Safari and desktop Chrome.

### Phase 3: Launch screen

**Files:** Modify `css/styles.css`, `js/ui.js`, `index.html`.

- [x] Replace the emoji hero with a headline that decodes out of noise (Latin-only noise so the line never reflows), plus a blinking cursor.
- [x] Solid phosphor primary button, 56 px high, with an indeterminate loading bar while sound is prepared.
- [x] Hint text in Ash (contrast fix).
- [x] `role="dialog"`, `aria-modal`, focus the button when ready, rest of the page `inert` while open.
- [x] Fade the card out over 0.4 s while the show starts underneath.
- [x] Boot state in `index.html` so there is never an empty black frame.
- [ ] Done when: DevTools "Slow 3G" never shows an empty screen, and keyboard Tab lands only on the Launch button.

### Phase 4: Show overlay (the wow phase)

**Files:** Modify `js/show.js`, `js/camera.js` (small). Added `tests/phase4.test.mjs` (dev only, `node --test tests/`).

- [x] Terminal readable on a phone: the `node fireworks.js` line and the `[ARMED]` log are 30 stage-px (about 11 CSS px at 390 wide), last 5 rows. The typed code stays at 21 px: 72 columns at 21 px exactly fill the window, so a bigger size would clip every long line. (Ruling: "size only the key lines".)
- [x] Block cursor on: solid on the line being typed, then after the command, blinking (solid under reduced motion).
- [x] Re-balance the message: greeting cap 74 to 96 px, always at most 82% of the name line, so the name stays the largest. Baselines unchanged (905 / 1035), so Phase 5's bottom-sheet geometry still holds.
- [x] `PAL` object derived from the theme's `accent` (tones are the old Matrix greens as saturation/lightness at the accent's hue). The theme sets `--accent` / `--accent-rgb` on `:root`, and `camera.tint()` recolours the skyline lamps. Matrix and Classic keep the original look.
- [x] Living final frame: after `TL.end` the sea and rain keep moving at 0.4x speed, about 30 fps. Pauses on `document.hidden`; static under reduced motion.
- [ ] Optional: Devanagari greeting variant. Not done: Space Mono has no Devanagari, so it needs a second font in the loader.
- [ ] Done when: at 390x844 the `node fireworks.js` line and `[ARMED]` lines are readable without zoom. **Needs your eyes on a real phone**; Red and Tiranga should be checked the same way (`/?t=Asha&c=red`, `/?t=Asha&c=tiranga`).

### Phase 5: Panel and end-state (phone-first)

**Files:** Modify `css/styles.css`, `js/ui.js`, `js/show.js` (`fit`).

- [x] Phones: panel is a bottom sheet over the sea area; the stage does not resize when it opens (the message sits at about y 905-1035, clear of the bottom third). Desktop keeps the centred 440 px card. Known limit: on very short screens (about 640 px high) the sheet overlaps the name line; check on a real phone and shorten the sheet if needed.
- [x] Re-lay the panel rows: select on its own row, swatches on theirs with 44 px hit areas and visible names (Matrix, Crimson, Tiranga, Classic); 44 px hit areas on Replay, Hide, chips.
- [x] `aria-pressed` on swatches and chips; inline `role="alert"` validation instead of the placeholder swap; "Copied" confirmation.
- [x] Guest end-card: after `showend`, fade in Replay (ghost) and "Make yours" (marigold, 48 px). `/#end` now fires `showend` by hand, so `/?t=Asha#end` shows the end-card and `/#end` opens the panel.
- [ ] Done when: opening the panel leaves the `#stage` transform unchanged (checked in `tests/phase5.test.mjs`), and a keyboard-only run Launch -> Preview -> Get link -> Copy link works with visible focus (**needs your check**).

### Phase 6: Accessibility and polish

- [x] `prefers-reduced-motion` mode in the canvas overlay: no REC blink, no countdown fade or flash, no message scramble, fade or stagger; the end frame is static (phase 4 loop). Checked in `tests/phase6.test.mjs`. The fireworks themselves are unchanged.
- [x] `aria-live` region (`#live` in `index.html`) announces the final greeting including the name when the show ends; the canvas `aria-label` carries the same message and follows the panel's name and message.
- [ ] Test 320, 360, 390, 430 px widths and landscape (**yours**).
- [ ] Done when: Lighthouse accessibility is 95 or above and 200% zoom does not break the panel (**yours**).

### Phase 7: Ship

- [x] Bump `?v=` everywhere (now 7), update `README.md` (fonts, tokens, share card, accessibility).
- [ ] Phase 1 leftovers (**yours**): run `/#shot`, put `og-image.jpg` in the repo root, replace `YOUR-USERNAME` / repo in the three absolute URLs. `node --test tests/phase7.test.mjs` goes fully green when both are done.
- [ ] Deploy to Pages and re-test the WhatsApp preview with `?x=1` (**yours**).
- [x] Self-host the font: Space Mono 400/700 (latin and latin-ext woff2, about 65 KB total) in `fonts/`, `@font-face` in `css/fonts.css`, Google Fonts link and preconnects removed, the two latin files preloaded.
