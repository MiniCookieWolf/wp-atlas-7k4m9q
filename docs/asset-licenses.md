# Wanderpaw Omnibus — Asset Licenses & Attribution Log

> **Policy (`PLAN.md §7.3`):**
> - Every third-party 3D asset pack, texture, HDRI, font, audio track, and SFX used in **Wanderpaw Omnibus** must be logged here with its exact **Source URL**, **Author**, and **License**.
> - Exterior room furniture and props (`C3.5`) must come exclusively from **CC0** (public domain) packs (e.g., Poly Haven, Kenney, Quaternius) — zero Tripo credits and zero non-commercial/incompatible licenses.
> - **Z-Anatomy (`CC BY-SA 4.0`)** is used **strictly as visual anatomical reference**; zero Z-Anatomy meshes are shipped in `public/models/`.

---

## 1. Exterior Room Asset Packs (`C3.5` — CC0 Only)

*(Claude: log every downloaded CC0 pack or individual model here as rooms are assembled in `C3.5`.)*

| Asset / Pack Name | Used In Room(s) | Source URL | Author | License | Notes / Modifications |
|---|---|---|---|---|---|
| **Furniture Kit 2.0** (table, stoolBar, tableRound, chair, loungeSofa, pillow, pillowLong, rugRectangle, rugRounded, tableCoffee, books, lampRoundFloor, sideTable, sideTableDrawers, bedSingle, bookcaseOpenLow, pottedPlant, plantSmall2) | `cafeteria`, `couch`, `bedroom`, `clinic` | https://kenney.nl/assets/furniture-kit | Kenney (www.kenney.nl) | CC0 1.0 (`License.txt` in the pack) | Downloaded 2026-12-07 to `assets-src/rooms/downloads/` (not shipped raw). Rescaled to Linda's fitted seat/table/bed/exam heights, recoloured to art-bible §5.3 flat materials, assembled by `assets-src/rooms/scripts/build_rooms.py` |
| **Food Kit 2.0** (plate-rectangle, apple, cup, glass, sandwich, mug) | `cafeteria`, `couch` | https://kenney.nl/assets/food-kit | Kenney (www.kenney.nl) | CC0 1.0 (`License.txt` in the pack) | Downloaded 2026-12-07. Kept the pack's 10 KB colour-map texture (webp in the shipped GLB); tray recoloured cream |
| Room shells, windows, patchwork quilt, throw blanket, framed prints, planet nightlight, curtains, clinical exam table, overhead lamp & vitals monitor | all four | — | Wanderpaw Omnibus (original) | Project | Simple box/sphere geometry in `build_rooms.py`. Totals: cafeteria 2.5k, couch 1.4k, bedroom 2.0k, clinic 1.0k tris |

---

## 2. Anatomical & Reference Standards

| Resource | Role | Source / Standard | License / Terms | Notes |
|---|---|---|---|---|
| **BodyParts3D** (DBCLS, v4.0 part-of tree) | **Shipped base meshes** for human-curriculum interior zones (esophagus, stomach, intestines, hepatobiliary, trachea, lungs, heart, brain), refitted to Linda in Blender (`PLAN.md §7.3`, user decision 2026-12-06) | https://dbarchive.biosciencedbc.jp/en/bodyparts3d/ | CC BY 4.0 — credit: "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International" | Raw OBJs (part-of + IS-A trees) in `assets-src/reference/bodyparts3d/` (not shipped). Modified: scaled/posed to Linda, inverted to lumen surfaces, retopologised, restyled. Lung lobes are our own volumes built around the BodyParts3D segmental bronchial trees (derived work, same credit) |
| **Fox turbinal model** (Wright et al. 2024, MorphoMuseuM M3#1551, doi:10.18563/m3.sf.1551) | Visual reference only for `nasal_cavity` | https://morphomuseum.com/specimens/view/1300 | No license stated — not shipped | Zero geometry shipped |
| **Z-Anatomy** | Visual anatomical reference only | https://www.z-anatomy.com/ | CC BY-SA 4.0 | Reference only — zero Z-Anatomy geometry shipped in game |
| **Terminologia Anatomica (TA2)** | Human / generalized visceral nomenclature | FIPAT / IFAA | Standard scientific nomenclature | Used for Latin terms in `public/content/linda/anatomy.json` |
| **Nomina Anatomica Veterinaria (NAV)** | Canid (*Vulpes vulpes*) cranial, dental, nasal & caudal nomenclature | ICVGAN | Standard scientific nomenclature | Used for fox-specific structures per `PLAN.md §7.5` |

---

## 3. Fonts & Typography (`public/ui/fonts/`)

*(All shipped fonts must be bundled locally for offline PWA compliance — no runtime CDN requests.)*

| Font Family | Usage | Source URL | Author | License | Notes |
|---|---|---|---|---|---|
| *System UI / Rounded / Monospace stacks* | Current Wave 1–3 UI (`src/styles/theme.css`) | OS-bundled | System | N/A | Replace or supplement with local SIL OFL fonts if bundled in `G4.3` |

---

## 4. Music & Sound Effects (`G4.2` / `C4.2`)

| Audio Asset | Usage | Source URL | Author | License | Notes |
|---|---|---|---|---|---|
| Procedural Web Audio Synthesizer (`src/audio/engine.ts`) | Scenario/zone-paced heartbeat (`lub-dub`) and breathing ambience, scanner hit/miss chime, zone-transition whoosh SFX | In-repo (`src/audio/engine.ts`) | Wanderpaw Omnibus project code | Project license | Zero external audio samples or third-party licenses needed; synthesized offline in-browser via Web Audio API |
| **Voice acting** (`public/voice/{omni,linda,vixen}/*.mp3`, 1,916 clips, 42.9 MB, `C5.3`) | Every Comms line spoken by OMNI, Linda and Vixen | Generated locally with `assets-src/voice/scripts/generate.py` | AI-generated: Wanderpaw Omnibus project (Gemini, Claude and ChatGPT collaboration) | Project | Voiced with **Chatterbox Turbo** (Resemble AI, MIT licence; clips carry Resemble's inaudible Perth watermark). No real person's voice was cloned. |
| Voice reference timbres (`assets-src/voice/refs/*.wav`, not shipped) | Character timbres that Chatterbox Turbo clones | Generated locally with `assets-src/voice/scripts/make_refs.py` | AI-generated: Wanderpaw Omnibus project | Project | OMNI and Linda references come from **Kokoro-82M** stock voices (hexgrad, Apache-2.0), re-rendered by Chatterbox Turbo. Vixen's reference (`refs/vixen.wav`) is a Chatterbox Turbo master take built from user-supplied material that the user confirmed is AI-generated project material (2026-12-13). |

---

## 5. Original Project Assets & AI-Generated References

- **Project-wide (user statement, 2026-12-13):** All voice and visual assets in Wanderpaw Omnibus are AI-generated, made in collaboration between Gemini, Claude and ChatGPT for the user. The exceptions are the third-party packs and references credited in sections 1 and 2.
- **Concept Art, Portraits & Texture References (`assets-src/concept/**`, `assets-src/textures/**`, `public/ui/portraits/**`):** Generated with Gemini API (`gemini-nano-banana-2.1`, `gemini-3-pro-image`, `gemini-3.1-flash-image`) with exact prompts and parameters logged in matching `.md` sidecars (`PLAN.md §7.3`).
- **3D Models (`public/models/linda/exterior.glb`, `public/models/omnibus/cockpit.glb`, interior zones):** Original project assets built via Tripo Studio (from approved concept art) + Blender cleanup/rigging/modeling, documented in `assets-src/models/**`.
- **Content & UI (`public/content/**`, `src/ui/**`):** Original Wanderpaw Omnibus IP.
