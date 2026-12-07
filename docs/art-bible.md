# Wanderpaw Omnibus — Art Bible

> **Status:** Wave 0 (`G0.1`) — Visual reference for 3D modeling, materials, lighting, concept art, and UI/HUD.
> **Audience:** Gemini (UI, concept sheets, SVG minimap, content), Claude (Tripo/Blender models, shaders, lighting, HUD integration), and the project owner.
> **Related docs:** [PLAN.md](../PLAN.md), [docs/writing-style.md](writing-style.md) (upcoming `G0.2`), [docs/asset-licenses.md](asset-licenses.md) (upcoming).

---

## 1. Visual Pillars, Tone & Anatomical Fidelity

### 1.1 Core Visual Pillars
1. **Warmth & Wonder ("Science Museum with Personality"):**
   Every character, room, and organ cavity should feel inviting, tactile, and curious—styled in a cohesive Pixar-inspired 3D aesthetic with generous silhouettes, soft rounded edges, expressive eyes, and warm-vs-cool light contrast.
2. **Readable Stylized Anatomy, Zero Gore:**
   Interior cavities look crisp, luminous, and cleanly sculpted like a high-end museum exhibit brought to life. Tissues show subtle moisture and organic layering without harsh realism, open wounds, blood splatter, or shock/horror framing.
3. **Strictly Educational & Non-Sexual (Hard Content Rule):**
   All exterior outfits, camera framing, character poses, and interior zones are strictly classroom-safe and clinical/educational. Entering the mouth, nostrils, or ears is staged as a cheerful "guided body tour" in a glowing explorer bus. No fetish or suggestive framing anywhere.
4. **Original IP Only:**
   The Omnibus, characters, emblems, and UI belong 100% to **Wanderpaw Omnibus**. Never evoke or reuse colors, silhouettes, names, or motifs from existing educational bus franchises.

### 1.2 Medical-Graduate Anatomical Fidelity Within Stylized 3D
Per project direction (**Decision D4**), **Wanderpaw Omnibus** pairs stylized, appealing 3D forms with **medical-graduate-grade macroscopic and functional accuracy**:
- **Exact Landmarks & Nomenclature:** Every scannable mesh uses accurate **Terminologia Anatomica (TA2)** terms for generalized human-curriculum organs and **Nomina Anatomica Veterinaria (NAV)** terms for *Vulpes vulpes* (red fox) cranial, dental, auditory, and caudal structures (`PLAN.md §7.5`).
- **Proportion vs. Topology:** Macroscopic relationships (vessel branching order, chamber/valve topology, muscle fiber direction, pharyngeal regions, lobar divisions, dental formula) must remain anatomically faithful even when surface micro-noise is stylized for mobile clarity and low polygon counts.
- **Clinical Textbook Reproductive Inclusion (Decision D4):** All **11 body systems**—including `reproductive`—are represented at a strictly clinical textbook level (neutral structural diagrams/models, calm museum palette, zero sexualization). `reproductive` is included in `BODY_SYSTEMS` in `src/data/types.ts`.

### 1.3 Linda's Hybrid Anatomy Boundary (`PLAN.md §7.5`)

```
┌─────────────────────────────────────────────────────────────────────────┐
│ LINDA (ANTHRO RED FOX) — ANATOMICAL DOMAIN MAP                          │
├─────────────────────────────────┬───────────────────────────────────────┤
│ VULPES VULPES (NAV)             │ GENERALIZED MAMMAL / HUMAN (TA2)      │
│ • Cranium & elongated rostrum   │ • Thoracic cavity & mediastinum       │
│ • Wet rhinarium & alar grooves  │ • 4-chamber heart & great vessels     │
│ • Vomeronasal organ / incisive  │ • Bilobed/trilobed lung curriculum    │
│   papilla & prominent palatine  │   (explicitly note species lobe notes │
│   rugae (count `needsReview`)   │   in funFact where helpful)           │
│ • Canid heterodont dentition:   │ • Abdominal GI tract (stomach, small/ │
│   I 3/3, C 1/1, P 4/4, M 2/3    │   large intestine, hepatobiliary)     │
│   = 42 teeth; P4/M1 carnassials │ • Pelvic urinary & textbook           │
│ • Pinnae + cutaneous marginal   │   reproductive layout                 │
│   pouch (Henry's pocket)        │ • Generalized primate/mammal-like     │
│ • Caudal vertebrae (tail)       │   bipedal limb & torso musculature    │
│ • Mystacial & superciliary      │ • Cortical lobes, cerebellum &        │
│   vibrissae (whiskers)          │   brainstem                           │
├─────────────────────────────────┴───────────────────────────────────────┤
│ HYBRID BRIDGE ZONE (Pharynx / Soft Palate):                             │
│ • Canid-proportioned elongated hard/soft palate + pharyngeal vault.     │
│ • Canids lack a distinct palatine uvula; model a smooth caudal free     │
│   border of the soft palate (`velum palatinum`) and never depict or     │
│   reference a human-style uvula.                                        │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Body System Color Palettes, Materials & Accessibility

### 2.1 Master Palette for All 11 Body Systems
System colors must remain harmonious under warm key lighting, clearly distinguishable in both interior zones and X-ray overlays, and separable for players with color-vision deficiency (deuteranopia/protanopia/tritanopia) via paired surface motifs and badge icon geometry (`G3.4`).

| System ID (`system`) | Primary Hex | Secondary Hex | Accent / Glow Hex | Zone Fog Tint Hex | Surface Motif & Badge Cue (Color-Blind Safe) |
|---|---|---|---|---|---|
| `digestive` | `#E88B7D` (Warm Peach-Coral) | `#C96559` (Terracotta Mucosa) | `#FFD2B8` (Warm Apricot) | `#3D1D1A` | Longitudinal/rugal folds · **Coil/J-pouch icon** |
| `respiratory` | `#F09CA8` (Soft Rose) | `#D16E80` (Alveolar Berry) | `#FFE0E6` (Airway Pink) | `#3A1C24` | Cartilage C-rings / honeycombs · **Paired lung lobes icon** |
| `circulatory` | `#C73642` (Oxygenated Crimson) | `#3A6FB8` (Deoxygenated Cobalt) | `#FF737D` (Pulse Coral) | `#29121B` | Smooth branching lumen · **Chambered heart icon** |
| `nervous` | `#F2D15B` (Myelin Gold) | `#7E68C4` (Axon Violet) | `#FFF3A8` (Synapse Spark) | `#1B1733` | Sulci/gyri & glowing tracts · **Branched neuron icon** |
| `skeletal` | `#EFE8D8` (Warm Ivory) | `#CFC3AB` (Cortical Bone) | `#FFF9EC` (Specular Cream) | `#24211C` | Dense trabecular/ridge shading · **Femur/skull icon** |
| `muscular` | `#B84C4C` (Striated Brick) | `#E2CFC9` (Aponeurosis Tendon) | `#E67B73` (Fiber Highlight) | `#2E1616` | Parallel fascicle striations · **Spindle fiber icon** |
| `endocrine` | `#D98C3E` (Glandular Amber) | `#A65C24` (Follicular Ochre) | `#FFD580` (Hormone Glow) | `#302010` | Lobulated/clustered acini · **Droplet/orb pair icon** |
| `lymphatic` | `#74B87E` (Sage-Jade) | `#4C8A5C` (Nodal Forest) | `#B8F0BE` (Lymph Mist) | `#16291C` | Beaded vessel & node clusters · **Shield-node icon** |
| `urinary` | `#D9AD4E` (Warm Goldenrod) | `#A8584A` (Renal Sienna) | `#FCE49C` (Filtrate Glow) | `#2B2314` | Cortical-medullary pyramids · **Bean-duct icon** |
| `integumentary` | `#D4622A` (Fox-Russet) | `#F5E2CE` (Dermal Cream) | `#FFBA82` (Follicle Warmth) | `#2E1D14` | Hex-scale / follicle grid · **Layered skin-hair icon** |
| `reproductive` | `#B57C99` (Muted Clinical Plum-Rose) | `#8A5874` (Slate-Mauve) | `#E8BFD4` (Soft Orchid) | `#281B24` | Smooth clinical cross-hatch · **Clinical textbook diagram emblem** |

> **Palette Separation Check:** `digestive` leans warm peach-coral (`#E88B7D`), `respiratory` leans cool pastel rose (`#F09CA8`), `muscular` leans deep striated brick (`#B84C4C`), and `reproductive` sits in muted clinical mauve-plum (`#B57C99`) so adjacent pelvic/abdominal overlays never visually blur together.

### 2.2 PBR Tissue Material Recipes (Mobile GPU Friendly)
Use Three.js `MeshStandardMaterial` by default; reserve `MeshPhysicalMaterial` (clearcoat) only for focal hero surfaces on `Medium`/`High` quality tiers so shader compilation and fill-rate stay within the 30+ FPS mobile budget.

| Material Archetype | Typical Zones / Parts | Roughness | Metalness | Clearcoat (Med/High) | Texture Strategy |
|---|---|---|---|---|---|
| **Wet Mucosa** | Mouth, palate, pharynx, esophagus, stomach | `0.18 – 0.30` | `0.00` | `0.65` (roughness `0.15`) | Soft normal map + subtle specular variation; warm peach/rose diffuse |
| **Moist Serosa / Parenchyma** | Liver, spleen, lung pleura, external organs | `0.28 – 0.40` | `0.00` | `0.40` (roughness `0.25`) | Smooth low-frequency organic bump; no sharp noise |
| **Vessel Wall (Artery/Vein)** | Heart chambers, aorta, capillary bed | `0.25 – 0.38` | `0.02` | `0.35` | Subtle longitudinal fiber normal; gentle emissive pulse on High/Med |
| **Enamel & Dentin** | Incisors, canines, premolars, carnassials, molars | `0.14 – 0.22` | `0.00` | `0.75` | Warm ivory-white (`#F8F4EC`) with subtle cervical cream gradient (`#E8DFC8`) |
| **Cortical Bone & Cartilage** | Skull, vertebrae, hyoid, tracheal rings | `0.55 – 0.72` (bone) / `0.35` (cartilage) | `0.00` | `0.00` | Matte warm ivory (`#EFE8D8`), bluish-pearl hyaline cartilage (`#C9D9E6`) |
| **Striated Muscle** | Tongue intrinsic/extrinsic, pharyngeal constrictors, myocardium | `0.45 – 0.60` | `0.00` | `0.15` | Directional fiber normal + pale tendon insertion gradient (`#E2CFC9`) |
| **Neural Tract / Synapse** | Brain, cranial nerves, enteric plexus | `0.32 – 0.45` | `0.05` | `0.20` | Soft violet/gold base + subtle emissive mask (`emissiveIntensity: 0.25–0.6`) |
| **Stylized Fur (Linda / Wolf)** | Exterior character models | `0.75 – 0.88` | `0.00` | `0.00` | Sculpted fur tufts + painted AO/gradient albedo (no alpha-card hair shells!) |

---

## 3. Lighting, Atmosphere & Performance Tiers

### 3.1 Exterior Scenario Lighting
Every exterior shot uses a **three-point stylized Pixar-like rig**: warm directional key light (casting soft shadows on Med/High), cool sky/environmental fill, and a dedicated rim light to separate Linda's fur silhouette from the room.

| Scenario | Key Light | Fill / Ambient | Rim Light | Mood & Visual Cue |
|---|---|---|---|---|
| **Cafeteria** | Warm midday window sun (`#FFF1D6`, ~4800K, intensity `1.8`) | Cool daylight bounce (`#B8D6F5`, hemisphere `0.75`) | Crisp sky rim (`#C7E4FF`) | Bright, energetic lunchroom; sunlit dust motes; clear view into open mouth for chewing cycle |
| **Couch** | Golden afternoon lamp/sun (`#FFDCA8`, ~3800K, intensity `1.4`) | Soft lavender-slate indoor fill (`#A7B4D9`, hemisphere `0.65`) | Warm peach rim (`#FFB98A`) | Cozy, relaxed lounge rhythm; visible slow chest rise/fall |
| **Bedroom** | Cool serene moonlight (`#9BB8EB`, ~7000K, intensity `0.95`) | Deep indigo shadow fill (`#343E66`, hemisphere `0.50`) | Soft warm bedside nightlight bounce (`#FFC982`) | Calm, restful sleep; gentle breathing and muted ambient contrast |

### 3.2 Interior Zone Lighting & Fake-SSS Approach
Real-time subsurface scattering (SSS) shaders are too expensive for mid-range phones. Achieve a lush, translucent museum look cheaply:
1. **Hemisphere + Warm Core Fill:** Pair the system's **Fog Tint Hex** (ground/shadow color) with a softened **Accent/Glow Hex** (sky color) so crevices stay rich instead of turning muddy black.
2. **Omnibus Explorer Headlights:** A soft `SpotLight` attached to the bus nose (`#FFF6E5`, wide `45°` cone, smooth `penumbra: 0.7`) whose `distance` and intensity scale proportionally with `busScale`, making the world feel genuinely vast when miniaturized.
3. **Fake-SSS Rim & Wrap:** Use low-saturation warm emissive tint (`emissiveIntensity: 0.06–0.12`) in deep red-orange/pink plus a subtle Fresnel rim in custom/standard materials so back-lit folds glow like warm translucent tissue.
4. **Soft Depth Fog:** `THREE.FogExp2` matched to the zone's Fog Tint Hex (`§2.1`), tuned so the immediate 10–15 bus lengths stay crystal clear while distant bends fade smoothly into mystery.

### 3.3 Quality Tiers & Mobile Performance Budget (`PLAN.md §5`)
Target: **30+ FPS** on a mid-range mobile phone, **≤100,000 triangles** on screen, **≤150 draw calls**, **≤8 MB** compressed per interior zone, **≤15 MB** initial download.

| Setting | `low` | `medium` (Default Mobile) | `high` (Desktop / Flagship) |
|---|---|---|---|
| **DPR / Render Scale** | `1.0` (capped) | `min(devicePixelRatio, 1.5)` | `min(devicePixelRatio, 2.0)` |
| **Max Texture Size (KTX2)** | `1024 px` | `1536 – 2048 px` | `2048 px` |
| **Post-Processing (`@react-three/postprocessing`)** | **OFF** | **Light Bloom only** (`mipmapBlur`, subtle threshold `0.85`) | **Bloom + subtle Vignette** |
| **Shadows** | **OFF** (baked AO in vertex/albedo) | Soft single key shadow (`1024×1024`) | Soft PCF shadows (`2048×2048`) |
| **Material Specular** | `MeshStandardMaterial` only (no clearcoat) | Clearcoat on hero focal meshes | Full clearcoat + environment reflection probe |
| **Ambient Micro-Particles** | Reduced (25% count) | Normal (e.g., floating motes/saliva sparkles) | Full (plus subtle depth bokeh) |

---

## 4. Character & Vehicle Design Specifications

### 4.1 Linda — First Classmate (Anthro Red Fox)
- **Role & Personality:** Cunning, warm, teasing, encouraging student classmate (`PLAN.md §2`).
- **Proportions:** Stylized Pixar-like **~5.5 to 6 heads tall**, slim athletic frame, expressive oversized eyes (~1/3 muzzle width each), generous fluffy tail (~85% of leg length, soft S-curve silhouette), digitigrade-hinted casual sneaker stance for charming readable legs without complex rigging distortion.
- **Cranial & Dental Design Note:** Slightly broadened/friendly muzzle tip so when her jaw opens in the **Cafeteria** scenario, the Omnibus (`busScale ≤ 0.25`) has a clear, unclipped flight path past the incisors and canines into the oral cavity.
- **Fur & Eye Palette:**
  - Primary Coat (back, crown, upper muzzle, outer tail): **Rust-Orange** `#D4622A` with subtle warm highlights `#EA8445`
  - Secondary Coat (cheeks, chin, chest ruff, belly, tail tip): **Warm Cream** `#F7EBDA`
  - Markings (ear backs, lower forearms/stockings, nose rhinarium): **Warm Charcoal-Espresso** `#2D2628`
  - Inner Ear Fur: **Soft Peach-Cream** `#F2D2BE`
  - Eyes: **Emerald-Amber Gradient Iris** (`#3D9970` outer ring warming to `#D99B26` near pupil) with bright specular catchlights
- **Outfit (Practical & Non-Sexual across Sit, Sleep & Eat poses):**
  - **Knit Sweater Vest:** **Deep Sage-Teal** `#3A7D74` with subtle cable/rib texture, layered over a crisp **Warm Cream Collared Shirt** `#F8F2E6` with neatly rolled-up forearm sleeves (leaves wrist/forearm markings visible).
  - **Trousers:** **Cuffed Navy-Slate Chinos** `#344259` with an **Amber-Tan Explorer Belt** `#C4833E` (trousers prevent skirt clipping during Couch sitting and Bedroom curled poses).
  - **Footwear:** **Canvas Low-Top Sneakers** in `#F4ECE0` cream & `#D4622A` rust trim, shaped cleanly for anthro paws.
- **Concept Sheet 3-Expression Targets (`G0.3`):**
  1. **Clever Grin:** One brow slightly cocked, playful half-smile, bright attentive ears.
  2. **Ticklish / Surprised:** Wide eyes, ears angled slightly back, suppressed giggle ("Hey! That's my palatine rugae!").
  3. **Warm Encouraging Smile:** Soft relaxed brow, gentle open smile, head slightly tilted toward the viewer.

### 4.2 Player Wolf — Student Pilot (**Decision D2**)
- **Role & Personality:** Custom-named silent/lightly voiced student explorer piloting the Omnibus.
- **Proportions:** **~5.5 to 6 heads tall**, sturdy friendly student silhouette matching Linda's world scale so both characters look like classmates in the same school.
- **Fur & Eye Palette (D2):**
  - Primary Coat (crown, muzzle bridge, outer limbs, dorsal tail): **Timber Gray** `#6E7782`, shaded to **Slate Charcoal** `#4A525C` on ear rims and tail tip
  - Secondary Coat (cheeks, jaw, chest, inner paws, ventral tail): **Warm Cream** `#EFE7D8`
  - Nose Rhinarium: **Deep Slate-Black** `#252930`
  - Eyes: **Warm Amber-Gold** `#D68F2D`
- **Outfit (D2):**
  - **Flight Jacket:** Cropped **Navy Explorer Flight Jacket** `#243A5E` with **Amber-Gold Piping & Shearling/Collar Lining** `#E09A36`, stitched Wanderpaw patch on left sleeve.
  - **Headgear:** **Brass-and-Amber Aviator Goggles** (`#C4833E` frame, `#56DFCF` cyan-mint anti-glare lenses) resting comfortably on the forehead between the wolf ears.
  - **Lower Outfit:** **Dark Charcoal Utility Trousers** `#2F3642` and **Amber-Trimmed Explorer Boots** `#4F3B2D`.
- **First-Person Cockpit Presence (`cameraMode === 'first'`):**
  - In cockpit view, only the player wolf's **forearm sleeves** (navy cuff with amber trim) and **furred paws** gripping the steering yoke appear near the bottom edges, keeping the windshield unobstructed.

### 4.3 The Omnibus — Exterior & Cockpit
- **Design Identity:** Original rounded retro-futuristic miniature science submarine-bus—**never** a boxy yellow school bus. Feels agile, buoyant, and safe inside soft biological tissues.
- **Color Palette:**
  - Hull Primary: **Marigold-Amber** `#E89B2D` (high-visibility warm explorer shell against cool/pink organic interiors)
  - Lower Trim & Engine Pods: **Deep Expedition Teal** `#266973`
  - Upper Dome & Roof: **Warm Ivory** `#F4ECE0`
  - Hardware, Rivets & Bezel Trim: **Brushed Explorer Brass** `#C4833E`
  - Optics, Size Rings & Scanner Glow: **Cyan-Mint** `#56DFCF`
- **Key Exterior Features:**
  - **Panoramic Bubble Windshield:** Large wrap-around tinted glass dome (`opacity ~0.25` from outside) revealing the silhouette of the pilot wolf and OMNI's core inside.
  - **Soft Hover-Bumpers:** Rounded translucent rubberized bumper rails around nose and flanks—visually communicates "safe to bump tissue walls without hurting Linda" (`PLAN.md §4.1`).
  - **Scale-Capacitor Thruster Rings:** Two glowing cyan-mint rings circling the rear/side nacelles whose pulse frequency hints at current `busScale`.
  - **Dorsal / Nose Scanner Emitter:** Compact brass-mounted cyan lens above the windshield that emits a delicate light cone when scanning.
  - **Emblem:** Stylized **Wanderpaw Compass** (a clean four-toed paw print inscribed inside a brass compass ring) on the side doors and rear hatch.
- **First-Person Cockpit Interior (`cockpit.glb`):**
  - **Framing Rule:** Cockpit geometry occupies **≤28–32% of the vertical screen** at the bottom and thin side A-pillars, guaranteeing **≥65–70% clear viewport** for flying and scanning on phones.
  - **Dashboard Layout (Left → Right):**
    - **Left Console:** Analog-meets-digital **Size Gauge** (logarithmic scale rings from Macro to Capillary) with warm amber needle/arc.
    - **Center Console (OMNI's Physical Avatar):** A compact faceted **brass-and-glass holographic prism** (`#56DFCF` core) that displays clean minimal geometric waveform bars / single expressive dry-wit eye-arc—visually matching **OMNI's drier, deadpan witty AI persona (Decision D3)**.
    - **Right Console:** **Speed Gauge** (`#56DFCF` arc) + subtle zone/boost indicator light.
    - **Foreground:** Rounded explorer yoke (`#243A5E` grip with `#C4833E` brass hub) flanked by the player wolf's paws (`D2`).
    - **Windshield Projection:** Subtle diegetic scanner crosshair ring subtly etched onto the glass center (`opacity 0.35`, pulses `#56DFCF` on valid target hover/aim).

---

## 5. Scale Ladder, Camera Framing & Zone Architecture

### 5.1 Bus Scale Ladder (`busScale`: `1.0` → `0.0`)
Because `PLAN.md §4.1` scales camera near-plane, speed, and collision radius alongside `busScale`, the visual world reinforces scale shifts continuously:

| Scale Band | `busScale` Range | Representative Location | Visual Scale Cues |
|---|---|---|---|
| **Exterior Room** | `1.00 – 0.60` | Cafeteria table, living room couch, bedside | Omnibus (~25 cm toy/drone scale at `1.0`) hovering beside full-size Linda; crisp room architecture |
| **Entrance Threshold** | `0.59 – 0.22` | Approaching open mouth, nostrils, or ear canal | Subtle depth fog begins; Linda's teeth/whiskers/rhinarium tower overhead like monuments |
| **Macro Organ Lumen** | `0.21 – 0.06` | Oral cavity, pharynx, esophagus, stomach, heart chambers | Visible mucosal folds, soft suspended fluid motes, wide cathedral-like biological caverns |
| **Micro / Capillary** | `0.05 – 0.00` | Terminal bronchioles, alveoli, capillary beds | Dense atmospheric scatter, glowing erythrocytes / gas-exchange sacs, high-contrast rim lights |

### 5.2 Hand-Built Interior Zone Geometry (`PLAN.md §4.2`)
- **Inverted-Normal Vaults & Curves:** Build interior chambers as deliberately sculpted enclosed volumes and spline tubes—never view an exterior mesh from inside.
- **Landmark Contrast for Raycast Scanning:** Each scannable `anatomyId` mesh needs a clear silhouette separation, distinct material value shift (±12–18% lightness vs surrounding wall), or structural ridge so players can effortlessly aim the crosshair or tap it on a small phone screen.
- **Clean Entrances:** Mouth, nostrils, and auditory canals must provide clearly lit, unobstructed funnel geometry with soft visual breadcrumbs (gentle cyan/warm ambient pull) guiding the player toward the transition volume.

### 5.3 Exterior Rooms (`Cafeteria`, `Couch`, `Bedroom`)
Keep exterior rooms warm, readable, and polygon-light (**≤25k tris for the room**) so Linda + Omnibus hold the spotlight:
- **Cafeteria:** Warm birch tabletop (`#DFC39B`), ceramic lunch tray, crisp apple/sandwich props (providing chewing context), muted sage-and-cream school dining wall behind soft bokeh depth.
- **Couch:** Plush warm mustard-ochre fabric sofa (`#C9913D`, providing strong contrast against Linda's sage-teal vest `#3A7D74`), soft cream-and-plum throw blanket, warm floor lamp, framed science posters slightly blurred in background.
- **Bedroom:** Cozy wooden bedframe, folded patchwork quilt (slate-blue & amber), bedside star/planet nightlight, soft window drapes catching moonlight.

---

## 6. UI & HUD Visual Direction (Single Cohesive Theme)

### 6.1 Theme: "Field Guide Brass & Glass"
One unified theme across menus, scan cards, and HUD (`PLAN.md §9 G1.4`) blending deep translucent instrument glass (cockpit/HUD) with warm museum-card parchment (Field Journal & Scan Cards):

| Token Role | Hex / Value | Usage |
|---|---|---|
| `hud-surface` | `rgba(24, 33, 48, 0.78)` + backdrop blur | Floating flight controls, corner badges, top bar |
| `hud-border` | `rgba(196, 131, 62, 0.45)` | Subtle warm brass hairline frames |
| `card-surface` | `#FAF5EB` (Warm Parchment) | Scan popup card, Field Journal pages, Level/Scenario cards |
| `card-ink` | `#1F2937` (Deep Slate Ink) | High-contrast body text (`> 10:1` WCAG AAA contrast on parchment) |
| `card-muted` | `#5B6575` | Latin names, secondary labels |
| `accent-primary` | `#E89B2D` (Omnibus Marigold) | Primary buttons (`Play`, `Scan`, `Enter`), active tabs |
| `accent-scanner` | `#56DFCF` (Cyan-Mint) | Crosshair lock-on, OMNI hologram icon, teleport highlights |
| `accent-linda` | `#D4622A` (Fox Rust) | Linda reaction dialogue border & portrait frame |
| `accent-omni` | `#266973` / `#56DFCF` | OMNI subtitle/dialogue bar |
| `danger-muted` | `#C73642` | Reset progress confirmation only |

### 6.2 Typography Direction
*(Bundle all font files locally under `public/ui/fonts/`—never load Google Fonts or external CDNs at runtime—so the PWA works 100% offline. Verify open licenses such as SIL OFL and log every font in `docs/asset-licenses.md`.)*
- **Display / Headings (UI & Part Titles):** Friendly geometric rounded sans (e.g., *Nunito* or *Fredoka* weight `700`) — approachable museum signage feel.
- **Body / Anatomy Functions:** Clean, highly legible humanist sans (e.g., *Plus Jakarta Sans* or *Inter*, `16px` base scaled by `settings.textScale`) — fast reading on phones.
- **Latin Nomenclature (*Terminologia Anatomica* / *NAV*):** Italicized serif or italic body style (`font-style: italic`) with a soft pill border so students quickly separate common names from formal Latin terms.
- **Telemetry / Gauges (`busScale`, `speed`, `% complete`):** Tabular monospace (`font-variant-numeric: tabular-nums`) so numbers never jitter while flying.

### 6.3 Mobile-First Ergonomics & Safe Areas (`PLAN.md §5`)
- **Minimum Touch Targets:** All interactive controls **≥48×48 CSS px**; primary actions (`Scan`, `Camera Toggle`, `Virtual Joystick base`) **≥56×56 CSS px**.
- **Safe Areas:** Pad all screen edges with `env(safe-area-inset-top/right/bottom/left)` so rounded phone corners, camera cutouts, and home indicators never clip controls.
- **No Hover-Only Interactions:** Every tooltip, scan lock, and system detail must work via tap, drag, or button press.
- **Dual-Orientation Layout:**

```
LANDSCAPE (Preferred — Handheld Flight)
┌────────────────────────────────────────────────────────────────┐
│ [Pause] [Zone / Scenario Pill]    [Minimap] [X-Ray] [Journal] │
├────────────────────────────────────────────────────────────────┤
│ [Size]                                                  [Cam]  │
│  ┃                                                      [▲Up]  │
│  ┃               ( + ) Crosshair / Tap Target           [▼Dn]  │
│                                                                │
│  ( 🕹 Move )          [ Subtitle / OMNI ]         (( SCAN ))   │
│  [Speed ━━●━━]         (Look-drag on right half)               │
└────────────────────────────────────────────────────────────────┘

PORTRAIT (Simplified — Quick Inspection & One-Handed Navigation)
┌──────────────────────────────────┐
│ [Pause] [Zone Pill]  [Map] [📖]  │
├──────────────────────────────────┤
│ [Size]                     [Cam] │
│          ( + ) Target      [XRay]│
│                                  │
│    [ Compact OMNI Subtitle ]     │
├──────────────────────────────────┤
│ (🕹 Move)   [▲][▼]    (( SCAN )) │
│ [Speed ━━●━━]                    │
└──────────────────────────────────┘
```

### 6.4 2D Body Map (`minimap.svg`) Spec (`G2.3`)
- Clean, stylized front orthographic silhouette of Linda (including fox ears and curled side tail for instant species recognition) drawn in warm slate linework (`#2F3A4D`) on a translucent dark/parchment card.
- Region `<g>` / `<path>` IDs (`head`, `neck`, `thorax`, `abdomen`, `pelvis`, `tail`, `limbs`) match `minimapRegion` in `anatomy.json` and `classmate.json`.
- Active `activeSystem` highlights only matching anatomical outlines inside the silhouette using the exact **System Primary Hex** (`§2.1`).
- Player Omnibus marker: high-contrast `#56DFCF` blinking beacon with directional heading triangle (`busPosition.heading`).

---

## 7. Asset Pipeline & Concept-to-3D Checklist

### 7.1 Concept Sheet Requirements (`G0.3`)
Every concept sheet saved to `/assets-src/concept/` must:
1. Include a matching `<filename>.md` sidecar documenting the **exact prompt, tool/model name, version, seed (if available), and date** (`PLAN.md §7.3`).
2. **Tripo-Ready Turnarounds (Linda & Player Wolf & Omnibus Exterior):**
   - Neutral **A-pose** (arms ~35–40° away from torso, fingers relaxed and separated, tail extended cleanly without overlapping legs).
   - **Front, Side (Left/Right), and Back** views aligned horizontally on a **plain flat neutral mid-gray background (`#8A8E96`)**.
   - Even, soft, shadowless studio lighting (no dramatic noir shadows or rim lighting baked into the reference turnaround!).
   - Closed/neutral mouth on the primary turnaround + separate mouth-interior/expression callouts so Tripo generates clean topology.
3. **Wait for Explicit User Approval (`U2`)** before spending Tripo credits on 3D generation (`C1.5` / `C2.5`).

### 7.2 3D Export & Mesh Naming Rules (`PLAN.md §6.2 & §7.3`)
- **Z-Anatomy Reference & BodyParts3D Exception Rule:** Use **Z-Anatomy** (`CC BY-SA 4.0`) strictly as visual anatomical reference (raw reference only; never ship Z-Anatomy meshes). Per user decision (2026-12-06, `PLAN.md §7.3`), **BodyParts3D** (DBCLS, `CC BY 4.0`, no share-alike) base meshes may be refitted to Linda in Blender and shipped for the human-curriculum torso/brain interior zones with the credit line in `docs/asset-licenses.md` and on the Credits screen. Canid head/neck zones (`mouth`, `nasal_cavity`, `pharynx`) have no shippable open mesh and are modeled cleanly from scratch using published fox CT/turbinal references. Log every third-party font, audio, HDRI, pack, or base-mesh exception in `docs/asset-licenses.md`.
- **Mesh Naming Contract:** Every scannable sub-mesh inside exported GLBs **must** be named identically to its `snake_case` `anatomyId` key in `public/content/<classmate>/anatomy.json` (e.g., `carnassial_tooth`, `palatine_rugae`, `epiglottis`, `esophagus_upper_sphincter`).
- **Non-Scannable Architecture:** Every non-scannable mesh (room walls, mucosal tunnel backdrops, collision shells, Omnibus trim) **must** begin with a leading underscore `_` (e.g., `_env_cafeteria_wall`, `_tunnel_mucosa_backdrop`, `_collision`). `tools/validate-content` treats any mesh without a leading `_` as a scannable `anatomyId`.
