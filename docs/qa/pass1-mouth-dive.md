# Visual QA Pass 1 — Mouth Dive & Placeholder Tunnels (`G3.8`)

- **Date:** 2026-12-06
- **Build / Target:** `http://localhost:5173` (Vite dev server; C3.1 seamless zone loader + placeholder tunnels)
- **Viewports Tested:** Phone Portrait (`390×844`), Phone Landscape (`844×390`), Tablet (`768×1024`)
- **Console / Page Errors:** **0 console errors, 0 pageerrors**

## Flow & Transition Matrix

| Check | Result | Evidence / Notes |
|---|---|---|
| Level Select & `linda.webp` card | PASS | Card art renders cleanly with all-anthro cafeteria classmates, no humans, no clipped text ([`01-level-select.png`](pass1/01-level-select.png)). |
| Cafeteria Exterior spawn (`390×844`) | FAIL (UI) | Scene renders cleanly, but top HUD bar overflows horizontally ([`02-cafeteria-exterior-390.png`](pass1/02-cafeteria-exterior-390.png)). |
| Mouth Dive (`3.03 mm`, Boost) `exterior` → `mouth` | PASS | Smooth whoosh transition into placeholder `mouth` tunnel; preloaded `nasal_cavity.glb` and `pharynx.glb` ([`03-mouth-tunnel-390.png`](pass1/03-mouth-tunnel-390.png)). |
| Tunnel Forward `mouth` → `pharynx` | PASS | Smooth transition to `pharynx`; preloaded `esophagus.glb` and `trachea.glb` alongside `nasal_cavity.glb` ([`04-pharynx-tunnel-390.png`](pass1/04-pharynx-tunnel-390.png)). |
| Tunnel Back `pharynx` → `mouth` | PASS | Flying backward (`S + Boost`) smoothly returned to `mouth` (`Head`). |
| Return Portal `mouth` (lips) → `exterior` | **FAIL** | Flying back through the lips ring in `mouth` failed to trigger return to `exterior`; bus clipped outside the tunnel mesh into dark space. |
| Teleport Modal Return to Exterior | PASS | Opening Body Map & Teleport ([`08-teleport-modal-844x390.png`](pass1/08-teleport-modal-844x390.png)) and selecting **Exterior** cleanly restored Linda & Cafeteria ([`05-return-exterior-390.png`](pass1/05-return-exterior-390.png)). |
| Phone Landscape (`844×390`) Controls | PARTIAL | X-Ray, Camera (`3rd`/`1st`), Map, Journal, and Pause modals work; minor Minimap / `▲ Up` overlap ([`06-hud-landscape-844x390.png`](pass1/06-hud-landscape-844x390.png)). |
| Tablet (`768×1024`) Controls | PASS | Clean HUD layout with zero overlap or clipping ([`07-hud-tablet-768x1024.png`](pass1/07-hud-tablet-768x1024.png)). |

## Bug List

### 1. [Blocker / Zone] Lips return portal in `mouth` does not exit to `exterior` (Owner: Claude · C3.1)
- **Observed:** Returning from `pharynx` → `mouth` works, and flying back to the cream lips entrance ring reaches the end of the `mouth` tunnel, but does not trigger the `exterior` swap. Continuing backward/forward around the lips lets the bus clip outside the placeholder tunnel tube into dark space.
- **Workaround verified:** Teleporting to **Exterior** via the Body Map modal cleanly restores the cafeteria exterior with Linda visible at real scale.

### 2. [HUD Layout] Top bar horizontal overflow at `390×844` (Owner: Gemini · `Hud.tsx` / `theme.css`)
- **Observed:** At `390px` width ([`02-cafeteria-exterior-390.png`](pass1/02-cafeteria-exterior-390.png)), `X-Ray` wraps onto 2 lines (`61.6px` tall), `Map` is clipped on the right edge, and the `3rd` camera toggle button is pushed completely off-screen right.

### 3. [HUD Contrast] Translucent white HUD buttons low-contrast on light scenes (Owner: Gemini · `theme.css` / `Hud.tsx`)
- **Observed:** `[≡]`, `X-Ray`, `Journal`, `Map`, `3rd`, `▲ Up`, `▼ Dn`, and `Boost` use pale translucent backgrounds with white text, becoming very hard to read against tan cafeteria walls and bright peach interior mucosa ([`03-mouth-tunnel-390.png`](pass1/03-mouth-tunnel-390.png), [`04-pharynx-tunnel-390.png`](pass1/04-pharynx-tunnel-390.png)). Dark frosted slate chips (`Exterior · Cafeteria`, `Size`, `Speed`) stay sharp everywhere.

### 4. [HUD Overlap] Center-top status toast overlaps `Size` slider at `390×844` (Owner: Gemini · `Hud.tsx`)
- **Observed:** Status toasts (`"Arrived at exterior."`, `"No catalogued structure in range"`) overlap the lower edge of the `Size` slider box at narrow portrait widths ([`05-return-exterior-390.png`](pass1/05-return-exterior-390.png)).

### 5. [HUD Overlap] `▲ Up` button overlaps bottom of Minimap at `844×390` (Owner: Gemini · `Hud.tsx`)
- **Observed:** At short landscape height (`390px`), `▲ Up` overlaps the bottom border of the `Minimap` by ~5–6 px ([`06-hud-landscape-844x390.png`](pass1/06-hud-landscape-844x390.png)).

## Expected Placeholder / Sandbox Notes (Not Bugs Yet)
- **Bus lighting in placeholder `pharynx`:** Omnibus appears backlit/dark inside the placeholder tube ([`04-pharynx-tunnel-390.png`](pass1/04-pharynx-tunnel-390.png)); revisit in `C3.2`/`C3.3` interior zone lighting.
- **Closed mouth mesh:** Exterior entrance sphere sits cleanly in front of Linda's mouth; open mouth geometry awaits `C3.0`.
- **Sandbox note:** `window.__wanderpaw` could not be evaluated directly because `page.evaluate` is disabled in the browser test sandbox; preload fetches (`mouth.glb`, `nasal_cavity.glb`, `pharynx.glb`, `esophagus.glb`, `trachea.glb`) and zone transitions were verified via network requests and HUD indicators.
