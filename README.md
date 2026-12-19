# Happy New Year, in code

A terminal types firework code, then real-physics fireworks spell **2027**, all in the browser (WebGL2 + Web Audio).
Pure static frontend: no build step, no backend.

## Run locally

```
python -m http.server 8000
```
Open http://localhost:8000 (do not open `index.html` by double-click; the page loads files with `fetch`).

Handy URLs:
- `/?t=Asha&c=red&m=love&s=dhol` personal link (name, colours, message, song)
- `/#end` jump straight to the finished message (testing)
- `/#shot` render the finished frame and download `og-image.jpg` (the link-preview image, see below)

## Files

```
index.html        markup, meta tags, font preloads, script loader
css/fonts.css     @font-face for Space Mono (self-hosted)
css/styles.css    design tokens (:root) and all UI styles
fonts/            Space Mono 400/700 woff2 (latin and latin-ext), SIL Open Font License
js/engine.js      firework physics (also typed out on screen, then executed)
js/camera.js      WebGL2 renderer
js/show.js        options, timeline, terminal / countdown / message overlay
js/audio.js       sound mixing and music
js/ui.js          Launch card, Replay, customise panel, personal link, #shot helper
tests/            dev-only checks, run with: node --test tests/phase4.test.mjs tests/phase5.test.mjs tests/phase6.test.mjs tests/phase7.test.mjs (no browser needed)
music/            auld-lang-syne.mp3, midnight-drop.mp3, desi-dhol.mp3
og-image.jpg      link-preview image (made with /#shot)
docs/superpowers/plans/   the design-polish plan and its status
```

Scripts are plain (non-module) files that share globals, so load order matters: camera, show, audio, ui.

## Look and feel

- One typeface, **Space Mono**, used by the page and by the canvas message. It is self-hosted (`fonts/`, declared in `css/fonts.css`), so there is no third-party request and nothing for a content blocker to stop. To try another, replace the files in `fonts/` and `css/fonts.css`, then change `--mono` in `css/styles.css`, `MONO` in `js/show.js`, the two `document.fonts.load` names in the `index.html` loader, and the two preload links.
- Space Mono has no Devanagari, so a Hindi name falls back to the system mono font. That is fine on the page; the canvas message uses the same fallback.
- Colours live as tokens at the top of `css/styles.css`. Phosphor green is the machine's voice (terminal, buttons), marigold is the person's voice (names, greeting), ember red is for the countdown and errors only.
- The loader waits up to 2.5 s for the font, so the canvas never draws the message in a fallback face.
- Each theme in `js/show.js` (`THEMES`) has an `accent` and a `key` colour. `paint()` derives the whole terminal palette (`PAL`) from them, sets `--accent` / `--accent-rgb` for the page UI, and recolours the skyline lamps. To add a theme, give it those two colours.
- After the show ends, the last frame keeps moving slowly (sea, rain). It pauses in a hidden tab and stays still for `prefers-reduced-motion`. In that mode the REC dot, countdown and message also stop animating.
- Accessibility: the Launch card is a modal dialog, the panel is a labelled region, and when the show ends a live region announces the greeting with the name. The canvas `aria-label` carries the same message.

## Link preview image (WhatsApp, Telegram, X)

1. Run the local server and open http://localhost:8000/#shot. It downloads `og-image.jpg` (1200x630).
2. Put the file next to `index.html`. Keep it small (aim for under about 300 KB; check the size in the browser console).
3. In `index.html`, replace `YOUR-USERNAME` / repo name in `og:url`, `og:image` and `twitter:image` with the real URL. Image URLs must be absolute.
4. After deploying, test by pasting the link into WhatsApp with `?x=1` on the end. WhatsApp caches previews, so a fresh query string shows the new one.

## Deploy (GitHub Pages)

1. Push to GitHub.
2. Settings > Pages > Deploy from a branch > `main` / `(root)`.
3. Open `https://<username>.github.io/<repo>/`.
4. Finish the link-preview steps above.

After changing a CSS/JS file, bump the `?v=` number in `index.html` (it appears in the `fonts.css` link, the `styles.css` link and the loader script) so visitors get the new version. `node --test tests/phase7.test.mjs` checks that all three match.
