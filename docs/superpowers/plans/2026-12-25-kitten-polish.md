# Christmas Kitten: Polish Plan

**Goal:** make the greeting clearer, livelier and easier to send.
**Spec:** the approved design (one page, name in link, original art, tap to start, phone first).
**Constraints:** plain HTML/CSS/JS, no build step, no server. Existing `#to=Name` links keep working.

## Approaches
| Option | Gain | Cost |
|---|---|---|
| A. Polish the current canvas (chosen unless you say otherwise) | Keeps the text-art look, no dependencies | Art stays built from simple shapes |
| B. Rebuild with a WebGL library (PixiJS) | Smoother glow and particles | Rewrite plus a dependency |
| C. Hand-drawn sprite frames | Best-looking kitten | Needs an artist; hard to change |

## Phase 1: Readability and smoothness (do first)
- [x] Greeting: smooth glowing script lettering instead of character blocks, with a dark backing so the moon and window don't cut through it. Check: a 20-character name reads on a 360px-wide screen.
- [x] Hearts: move them so the greeting does not cover them.
- [x] Speed: cache kitten frames by pose instead of redrawing every frame; keep tail and head motion. Check: steady frame rate with 4x CPU slowdown.
- [x] Frame counter and "30 fps" label show real values.

## Phase 2: Kitten and animation
- [x] Fur: shading (light top, darker edges), chest patch, paw toes, inner-ear detail.
- [x] Fill: sweep the fur in smoothly, with no dark hole in the middle.
- [x] Idle life: breathing, blinking, ear twitch, tail curl.
- [x] Wake-up: stretch before the yawn, eyes open in stages.
- [x] Bauble: kitten watches it and bats it with a paw.
- [x] Tap the kitten after the show: mew and hearts.

## Phase 3: Room and atmosphere
- [x] Tree: brighter, layered branches, twinkling lights, clear star.
- [x] Fireplace with flickering glow.
- [x] Snow in two depths, only behind the window glass.
- [x] Comet: brighter trail with sparks.

## Phase 4: Sound
- [x] Softer music-box tune (original), purr while asleep, better mew, sparkle on the comet.
- [x] Mute button, remembered; sound stops when the tab is hidden.

## Phase 5: Sending it
- [x] Share button (phone share sheet, copy as fallback).
- [x] "From" name: `#to=Priya&from=Asha`.
- [x] Link preview title and image once the site address is known.
- [x] "Make your own" button at the end.

## Phase 6 (optional): New Year version
- [x] `&theme=newyear`: fireworks and "Happy New Year".

## Every phase ends with
Screenshots at 1s, 3s, 6s, 9s and 13s, no console errors, long and non-Latin names checked, then you look at it on your phone.
