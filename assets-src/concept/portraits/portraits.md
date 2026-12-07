# Dialogue Side-Chat Portraits (`public/ui/portraits/*.webp`)

- **Tool / Model:** Gemini API (`gemini-3.1-flash-image` + `gemini-nano-banana-2.1`)
- **Output Format:** `256x256` WebP (`quality=88`) in `public/ui/portraits/`, full-res `.png` sources in `assets-src/concept/portraits/`
- **Generated:** 2026-12-07

## Sources & Prompts
- `linda-warm`: Generated directly via Gemini API (`gemini-3.1-flash-image`, `1:1` head-and-shoulders close-up of Linda matching `linda-turnaround.png`, sage-teal vest + cream shirt on `#1a2438`).
- `linda-teasing`: Extracted left bust from Gemini-generated `assets-src/concept/linda-expressions.png` (`gemini-nano-banana-2.1`) onto `#1a2438` portrait backdrop via `build_portraits.py`.
- `linda-curious`: Extracted center bust from Gemini-generated `assets-src/concept/linda-expressions.png` (`gemini-nano-banana-2.1`) onto `#1a2438` portrait backdrop via `build_portraits.py`.
- `linda-sleepy`: Derived from `linda-warm` via `build_portraits.py` (peaceful closed-eyes twilight variant) while `gemini-3.1-flash-image` returned HTTP 503 capacity errors.
- `omni-deadpan`: Generated directly via Gemini API (`gemini-3.1-flash-image`, `1:1` brushed brass bezel + cyan holographic optic visor on `#121b2e`).
- `omni-alert`: Generated directly via Gemini API (`gemini-3.1-flash-image`, `1:1` brushed brass bezel + amber-coral caution hologram on `#121b2e`).
- `omni-scanning`: Derived from `omni-deadpan` via `build_portraits.py` (active cyan-mint scanning reticle & sweep arcs) while `gemini-3.1-flash-image` returned HTTP 503 capacity errors.
