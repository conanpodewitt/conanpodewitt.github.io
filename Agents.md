# Agent reference — conanpodewitt.github.io

Personal website for **Conan (Po) Dewitt**. Static files on GitHub Pages, custom domain `conanpodewitt.com`.

**No build step, no npm, no runtime CDN.** Sketchy Bootswatch chrome (header + footer) with a vendored Three.js monitor in `<main>`. Do not add Google Fonts, CDNs, analytics, or auto-loaded embeds.

This is **not** the old CRT/CSS3D desktop. CV copy lives **on the monitor screen**, not in the Sketchy header. Do not rebuild CSS3D monitors or companion models unless asked.

## Keep this file current

When you learn something durable about this repo — layout, vendor gotchas, how to preview, verification pitfalls, content rules — **edit `Agents.md` in the same turn**. Put the fact in the section it belongs to; do not append a session diary. Skip one-off noise (a hung Chrome PID, a typo you already fixed). The next agent should not have to rediscover it.

## Live site

| What | Value |
| --- | --- |
| Custom domain | https://conanpodewitt.com |
| Repo | https://github.com/conanpodewitt/conanpodewitt.github.io |
| CNAME | `conanpodewitt.com` |

Default remote branch is `main` (Pages). Work on `dev`.

Preview from the repo root: `python3 -m http.server 8000`. ES modules will not run from `file://`.

**Port 8000 is often already taken.** Conan commonly leaves that server running. `Address already in use` is not a failed preview. Check first (`lsof -nP -iTCP:8000 -sTCP:LISTEN` or `curl -sI http://127.0.0.1:8000/`). If it is serving this tree, reuse it. Only bind another port when 8000 is a different process.

## Layout

```
index.html                                      page shell (header, #viewport, footer, import map)
src/monitor.js                                  monitor quads (hull, pocket, boss, screen)
src/desktop.js                                  screen desktop: canvas texture + face-view overlay
src/resumeContent.js                            resume copy for in-monitor apps (no phone)
src/sketchSolid.js                              quad authoring: cream face + unique crease ink
static/vendor/three/three.module.js             Three.js r185.1 WebGL build (MIT; imports ./three.core.js)
static/vendor/three/three.core.js               Three.js r185.1 core
static/vendor/three/addons/controls/OrbitControls.js
static/css/bootstrap.css                        Bootswatch Sketchy 5.3.6, local @font-face
static/fonts/                                   cabin-sketch.woff2, neucha-latin.woff2, neucha-cyrillic.woff2
static/files/conanpodewitt.pdf                  resume download
static/images/                                  favicon.ico, face.png (header), pioneer.png (unused)
```

`.gitignore` `/vendor` ignores a **root** `vendor/` only (Jekyll/bundler). `static/vendor/` is committed.

Import map in `index.html`:

- `"three"` → `./static/vendor/three/three.module.js`
- `"three/addons/"` → `./static/vendor/three/addons/`

r185 is **two** build files, not one. `three.module.js` does `from './three.core.js'`; both must sit in the same directory or the monitor never starts. `OrbitControls.js` imports `'three'` only — without the import map that addon 404s. Do not vendor extra empty `addons/*` trees from the old CRT experiment.

## Page structure

Sticky cream header + full-bleed `#viewport` + cream footer. `body` is a column flex; `html,body` are `overflow: hidden` so the page does not scroll.

- Header column: `.site-inner` is `50vw` (max 980px, min 320px); `90vw` below 1000px.
- Header is name (`h1` ~1.85rem, `line-height: 1`) plus tagline left under it. No LinkedIn / GitHub / Email / Resume in the bar (parked for a later screen-reader / plain mode). Restore with `btn-outline-primary btn-sm`: LinkedIn `https://www.linkedin.com/in/conanpodewitt/`, GitHub `https://github.com/conanpodewitt`, `mailto:conanpodewitt@gmail.com`, resume `static/files/conanpodewitt.pdf`. `.header-left` is `width: fit-content`. `.header-top` padding `0.4rem 0`. Header height stays face-capped at 56px on `md+`.
- Face photo (`static/images/face.png`) is `56px`, right side on `md+`; CSS `spinY` 5s loop. Hidden on small screens. Mid-spin it looks like a thin sliver — that is the 3D rotate, not a crop bug.
- `<main>` is `flex: 1; min-height: 0`. `#viewport` fills it. Canvas is transparent (`alpha: true`) so `--cream-page` shows through.
- Footer: `© 2026 Conan (Po) Dewitt. All rights reserved.` Padding `0.3rem 0`, type `0.8rem`. Chrome is kept compact so the viewport gets the leftover height.

Theme overlay (in `index.html` `:root`):

| Token | Value |
| --- | --- |
| `--cream-page` | `#FEFAE0` |
| `--cream-nav` / `--cream-footer` | `#FAEDCD` |
| `--text-color` | `#000000` |
| `--muted-color` | `#401F3E` |
| `--accent` | `#861657` |

Headings use Sketchy’s **Cabin Sketch**; body uses **Neucha**. Both are self-hosted via `@font-face` in `bootstrap.css`.

## Monitor scene

**Rule:** every real crease is a quad edge; every inked quad edge gets a sketch stroke. Do not harvest `PlaneGeometry` tessellation edges. Coplanar bezel strips are fill-only (`ink: false`); pocket/boss walls and hull sides use `ink: true`. Shared edges are stored once.

- `src/sketchSolid.js` — `addQuad(a,b,c,d, mat, ink)`, unique creases/verts, cream `BufferGeometry` (two triangles, `DoubleSide`, polygon offset), `buildInk(group, scale)` with wobble tubes (`STROKE_WORLD` `0.0055` / scale) and joint spheres.
- `src/monitor.js` — only `addQuad` calls. Hull is `±0.5`. Front panel 80% area, bottom gap ×3. **Lips on the monitor faces stay that size.** Pocket **recesses** `inset/2` and boss **extrudes** `inset×3`, both with **45° walls** (inner/outer faces shrink by that depth on all four sides). Tapered walls stay pocket cream; the **recessed floor only** is the screen (`userData.role = "screen"`, `FrontSide`). No extra vendor. No scene lights.
- **Screen desktop:** taupe `#6B5A4A` wallpaper with **small icons in two columns at the top-left** (tile ~14% of screen width), not a stretched grid. Orbit shows a `CanvasTexture` on the screen quad. Face-view swaps in an HTML overlay `#screen-desktop` fitted to the projected screen rect. In-monitor apps (Summary, Experience, Education, Skills) cover that rect; Close returns to icons. GitHub / LinkedIn `window.open` new tabs (`noopener,noreferrer`). Copy is in `src/resumeContent.js` (PDF facts; MPE ended Nov 2025; no phone). Overlay is not CSS3D and is only interactive while face-on and not tweening. Wheel dollies unless an app is open (then the app scrolls).
- **Leave face-view:** click empty canvas (miss the monitor). Before the overlay hides, snapshot it onto the screen `CanvasTexture` so orbit shows the last desktop/app (including scroll). App state stays in the DOM; coming back to face-view restores it. Close is only the in-app Close button. Initial orbit (never entered) is the small-icon painter.
- **Face view:** click the screen from the **front** (not a drag; screen is `FrontSide` so the back of the monitor cannot pick it) to tween the camera so that square is face-on and framed (~12% margin, then **25% further out**). Orbit is off. Resize while framed refits the square and the overlay.
- Hull, bezels, and pocket walls are one cream `#FAEDCD`. Boss walls stay a slightly darker cream. There is no lighting. Accent `#861657` is for links and icon marks, not the hull fill.
- Face-view look-at is the monitor’s Y origin on the screen plane (not the screen’s geometric centre) so the extra bottom bezel does not sit the monitor low in the frame. Distance is still screen-fit × 1.25.
- Monitor group scale is **1.4** on landscape (`aspect >= 1`) and **1.08** on a tall/narrow viewport so it fills without clipping. `minDistance` tracks scale (`1.1 × scale`). `OrbitControls`: drag/touch orbit, wheel/pinch zoom, **no pan**, no auto-rotate, damping on.
- `ResizeObserver` on `#viewport`; pixel ratio capped at 2.
- Animation pauses while the tab is hidden.
- If WebGL cannot start, a one-line fallback is shown in `#viewport` (`WebGL is not available in this browser.`). Headless Chrome with `--disable-gpu` always hits this; it is not a site regression.

## Verification

- Reuse port 8000 when it is already this repo (see Preview). Do not fight the existing server.
- Headless monitor screenshots need a software GL path: `--enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader --enable-webgl`. Do **not** pass `--disable-gpu`.
- `src/monitor.js` runs a continuous `requestAnimationFrame` loop, so Chrome `--virtual-time-budget` never settles and the process hangs. Screenshot with a process timeout, or CDP `Page.captureScreenshot` after `Runtime.evaluate`.
- Confirmed: canvas fills leftover height between header and footer; page does not scroll; drag-orbit works; all network is same-origin (three.module + three.core + OrbitControls + local fonts). No YouTube iframe.

## Content

CV copy is **inside the monitor desktop**, not in the header/footer. Resume PDF: `static/files/conanpodewitt.pdf` (not an icon).

Phone number stays off the public page (it may still appear in the PDF). Do not invent jobs, dates, or skills. Do not mark the master’s as in progress — MPE ended Nov 2025.

Contact email: `conanpodewitt@gmail.com`.

## Conventions

- External links: `rel="noopener noreferrer"` and `target="_blank"` to match the header buttons.
- User-initiated navigations only. No YouTube iframe.
- Do not restyle Sketchy by editing the 12k-line `bootstrap.css` unless the task is specifically “update Bootswatch”. Page layout and cream palette live in the `<style>` block in `index.html`.
- Do not load Bootstrap, fonts, or Three.js from a CDN at runtime. Vendor into `static/`.

## Runtime network

Every asset the page auto-loads is same-origin: Bootstrap CSS, local woff2 fonts, face/favicon, `src/monitor.js` → `src/desktop.js` + `src/resumeContent.js`, and vendored Three (`three.module.js` → `./three.core.js`, OrbitControls via the import map). No Google Fonts, no jsDelivr/unpkg, no YouTube iframe.

Header still has **no outbound links** (contact buttons are parked). GitHub and LinkedIn open from desktop icons on user click only. Resume PDF stays in `static/files/`. Three.js still contains unused `fetch` / `ImageLoader` helpers; `src/monitor.js` does not call them. URLs inside vendor comments and `xmlns='http://www.w3.org/2000/svg'` data-URIs are not network requests.

## Do not

- Introduce Vite/npm as a required deploy path unless Pages is switched to a GitHub Action and `node` is available.
- Load Three.js or fonts from a CDN.
- Rebuild the CRT / CSS3D desktop unless the user explicitly asks.
- Put CV copy in the Sketchy header, or a phone number anywhere on the public page.
- Treat `pioneer.png` as live content (it is unused).
- Invent jobs, dates, or skills.
