# Classmate Plan: Maris (sperm whale)

- **Status:** Plan only (written by claude, 2026-12-13, at the user's request). No images generated and no Tripo credits spent. The open decisions in §9 belong to the user.
- **Who should read this:** every agent (Claude, Gemini, Codex) before touching Maris's assets, content, dialogue or code.
- **Roster slot:** `maris`, replacing `coming_soon_2` in `public/content/classmates.json` once she is playable.
- **Hard content rule** (AGENTS.md #6): clinical medical education focus, non-sexual. Maris is always in her one-piece swimsuit. Beach scenes are about surf, sun and breathing, never about the swimsuit or her body as display. No bath framing. Reproductive anatomy is covered only as academic content, the same way as for Linda and Vixen.

## 1. Source material (in the repo)

| File | What it is |
| --- | --- |
| `assets-src/concept/maris/maris-turnaround.jpg` | User's reference sheet: front, left, back and right A-pose turnaround, plus a top-down head view and blowhole close-up. **Primary modelling reference.** |
| `assets-src/concept/maris/maris-beach-scene.jpg` | User's key art: Maris wading ashore at a beach town, tiny beachgoers running from the surf. Mood and scale reference. |
| `assets-src/concept/maris/maris-profile.pdf` | User's character dossier (details, anthropometrics, palette, lore). Summarised in §2 and §3. |

## 2. Identity

- **Name:** Maris.
- **Species:** anthropomorphic sperm whale (*Physeter macrocephalus* hybrid), female, adult.
- **Personality:** soft-spoken, warm, deeply curious and calm; "the unhurried poise of the open ocean". Her gentle face and big expressive eyes contrast with her size and wide toothy smile.
- **Voice:** resonant, rumbling, carries across the shore. Subtle ear twitches when listening to distant sounds or surf.
- **Lore (short):** grew up in deep, sunlit water off busy coastal coves. At 50 m tall, a morning swim sends waves up the beach and the small furry crowds scramble out of the surf. She means no harm; beaches are her sunny, breezy place to relax and watch the world.

## 3. Look (from the sheet and the dossier)

| Trait | Spec |
| --- | --- |
| Height | **50 m (164 ft)**, also in game: she is 50 m tall in her own scenes (D-M1, decided). |
| Build | Petite-proportioned feminine figure, soft curves, balanced waist, hip and shoulder contours. |
| Head | Big squared sperm-whale "box" head: blunt, flat-fronted forehead (the spermaceti case) projecting forward over a narrow lower jaw. **Teeth in both jaws** (D-M2, decided). **No nostrils on the face:** her only airway opening is the blowhole. The box profile must read from every angle, including top-down. |
| Blowhole | Single S-shaped slit on top of the head, **front and left of the midline** (see §5.1). Shown on the top-down view and close-up. |
| Eyes | Teal-green, long dark lashes, set low at the back corners of the head, just above the mouth line. |
| Ears | "Shark-fin" ears placed laterally behind the eyes, whale skin outside with **just a little fluff** inside (cream). **Working ears** (D-M4, decided; see §5.4). |
| Hair | Shoulder-length layered waves, ocean-teal fading to seafoam tips. |
| Skin | **Whale skin, no fur** (D-M5, decided): the only fluff is the small tuft inside the ears; hair on the head. Slate-blue upper body with fine wrinkled-skin texture, cream-ivory underside (jaw, throat, belly, inner thighs, tail underside). Countershaded like a real whale. |
| Hands / feet | Five fingers, smooth slate skin. Plantigrade feet with five toes, cream soles. No fur pads or claws. |
| Tail | Full cetacean tail from the lower back, as long as her legs, with a small dorsal ridge and wide horizontal flukes with a central notch. |
| Outfit | One-piece swimsuit: deep navy base, ocean-teal wave pattern, crisscross straps across an open back, tail opening at the back. |

**Palette** (approximate hex picked from the dossier swatches; confirm against the sheet when texturing):

| Name | Use | Hex |
| --- | --- | --- |
| Slate-Blue | Primary skin and tail | `#5D6B85` |
| Cream-Ivory | Underside, inner ear, soles | `#EEDFC8` |
| Deep Navy | Swimsuit base | `#1D2E4A` |
| Ocean-Teal | Hair, swimsuit wave trim | `#27838C` |
| Seafoam | Hair tips, accents | `#7CC4B4` |

## 4. Scenarios (D-M3: clinic setting decided by the user; `surf`, `lounge`, `dive` are proposals not yet objected to)

Same pattern as Vixen: three everyday scenes where Maris is unaware of the Omnibus, plus a Clinical Exam scenario where she knows and helps.

| Id | Scene | Physiology focus | HR / RR (proposal) |
| --- | --- | --- | --- |
| `surf` | Surfacing in the shallows after a dive, water pouring off her shoulders (the key art). | Post-dive recovery: rapid series of blows at the surface, oxygen reloading, heart rate rising back from dive bradycardia. | 28 BPM / 5 breaths/min |
| `lounge` | Reclining on the beach in the sun, watching the boardwalk. | Resting baseline. Thermoregulation: dumping heat through the flukes and skin; countercurrent heat exchangers. | 18 BPM / 3 breaths/min |
| `dive` | Deep dive (exterior is dim blue water; her clicks are audible). | **Signature scenario:** dive reflex (bradycardia, peripheral vasoconstriction), lung collapse, myoglobin oxygen stores, echolocation clicks. | 8 BPM / breath-hold |
| `clinic` | Clinical exam (unlocked at 10% Maris discovery). **Maris lying on a big, empty beach near the ocean** (user, 2026-12-13): no town, no crowds, no table, just sand, surf and sky. Keeps it distinct from `lounge` (busy beach town). | Full 360° access, all 11 body systems. | 16 BPM / 3 breaths/min |

Heart and breathing rates are game values. They sit between measured large-whale values (sperm whales breathe roughly 3–6 times a minute at the surface between dives, and large whales' heart rates fall into single digits on deep dives) and what stays readable in the HUD. Gemini's content pass should cite sources for any number shown to the player.

**Dialogue (two-mode rule):**
- Outside `clinic`, Maris has **no awareness** of OMNI or the pilot. She puts odd internal sensations down to cold currents, a big wave, too much sun, a squid she swallowed, or "a click echoing back funny". Gentle, slow, curious tone, a little dreamy. In `dive` she speaks mostly in `*stage directions*` and clicks.
- In `clinic` she knows the Omnibus is inside and is warm, patient and genuinely fascinated by her own anatomy. She asks OMNI questions back.
- Sample (`blowhole`, `surf`, unaware): `"*snorts a burst of spray from her blowhole and blinks* Mm... something tickled on the way up. Probably sand. It's always sand."`
- Sample (`spermaceti_organ`, `clinic`, aware): `"So you're inside my forehead right now? Go gently. That's where my voice comes from."`

## 5. Sperm whale anatomy (the content brief)

Real *Physeter macrocephalus* anatomy, written for this game. Maris is a hybrid: her **head, airway, voice, hearing, blood and diving physiology are sperm whale**, her **limbs and torso frame are humanoid**, and her **tail is cetacean**. §5.8 says which applies where. Proposed new zone and anatomy ids are in `code` and are proposals until the content schema accepts them.

### 5.1 Head and nasal complex (the "box")
- The head is about **a quarter to a third of body length** in a real sperm whale, and the biggest structure in it is not the skull but the **nasal complex** sitting on top of the skull and jaw.
- **Spermaceti organ** (`spermaceti_organ`, also called the "case"): a huge oil-filled sac in the upper head, wrapped in a tough tendinous casing. It holds **spermaceti**, a waxy liquid oil.
- **Junk** (`junk`): the lower compartment, a stack of spermaceti-filled lens-shaped bodies separated by connective tissue. It is thought to be the homologue of the melon in other toothed whales and to focus the outgoing click.
- **Two nasal passages, very unequal:**
  - The **left naris** runs to the **single blowhole**, which sits **at the front of the head, offset to the left**. This is the breathing airway.
  - The **right naris** runs through the head to the **phonic lips** (`phonic_lips`, "monkey lips" / *museau de singe*) at the front of the head. It is used for sound, not breathing.
- **Air sacs:** a **frontal sac** against the front of the skull and a **distal sac** near the phonic lips. Together with the spermaceti organ they form the sound generator (§5.2).
- **Skull:** strongly **asymmetric** (left-right), with a deep basin (the supracranial basin) that cradles the spermaceti organ. The nostril bones are pushed far back ("telescoping"), which is why the blowhole is on top.
- **Maris's nasal passage follows whale anatomy (user, 2026-12-13).** She has **no paired nostrils on the face and no land-mammal nasal cavity** (no turbinates, no olfactory mucosa). Her airway is: **blowhole → left nasal passage → goosebeak larynx → trachea**. The right passage leads only to the phonic lips and air sacs (sound). This replaces the shared `nasal_cavity` zone for her with whale-specific zones: `blowhole`, `nasal_passage_left`, `nasal_passage_right`, `phonic_lips`, `spermaceti_organ`, `junk`. The Omnibus enters her airway **only through the blowhole** (`enter_blowhole`), which must be open (breathing animation) to pass.
- **Smell:** toothed whales (including sperm whales) have lost the olfactory bulbs and nerves, so she has essentially **no sense of smell**. A good comparison with Linda and Vixen. Dialogue should not have her sniffing things.
- **Clinical points for the game:** the blowhole is muscular and **closed at rest**; it opens actively for each breath, so it is sealed underwater without effort. Breathing and eating are fully separated (§5.3).

### 5.2 Sound: clicks and echolocation
- Sperm whales make **clicks**, not whistles. Air is pushed through the phonic lips, the click bounces back through the spermaceti organ, off the frontal sac, and out through the junk into the water.
- A single click has several evenly spaced pulses (the reflections inside the head), so the pulse spacing tells you the size of the head.
- **Echolocation clicks** while hunting; a fast **buzz** (creak) when closing on prey; social **codas** (patterned click rhythms) that differ between family groups.
- They are among the **loudest sounds made by any animal**: source levels around 230 dB re 1 µPa at 1 m (in water).
- Game hooks: the `dive` scenario plays her clicks; the HUD can show the click path (phonic lips → case → frontal sac → junk → water).

### 5.3 Mouth, jaw and swallowing
- **Lower jaw** (mandible): long and very **narrow**, set under the head like a rod. It carries roughly **18–26 pairs** of conical teeth.
- **Upper jaw:** in real sperm whales the upper teeth are **rudimentary and rarely erupt**; the lower teeth fit into **sockets in the upper gum**. **Maris has erupted teeth in both jaws (D-M2, decided, as in her art).** OMNI should point out in the clinic that this differs from a real sperm whale, whose upper teeth usually stay hidden in the gum.
- Sperm whales feed by **suction** (mainly squid) and swallow prey whole; teeth are not needed for chewing.
- **Separated airway:** the larynx forms a tall tube (the arytenoid and epiglottic cartilages, called the **"goosebeak"**, `goosebeak_larynx`) that plugs up into the nasal passage. Breathing goes straight from blowhole to trachea; food passes around it. In sperm whales the larynx sits off-centre to the left. Proposed tour point: the swallowed bolus going *around* the goosebeak.
- **Tongue:** small, muscular, used for suction.

### 5.4 Hearing (the ears)
- Real cetaceans have **no outer ear (no pinna)** and a pin-hole ear canal that is closed or plugged and plays little or no role in hearing.
- Sound reaches the inner ear mostly **through the lower jaw**: fat channels in the jaw (`acoustic_fat`, "acoustic fat") conduct sound to the **tympanoperiotic complex** (`tympanoperiotic`), the dense middle-and-inner-ear bones, which hang **outside the skull**, insulated by air-filled sinuses and foam. That isolation lets them tell which side sound comes from.
- **Maris's ears are working ears (D-M4, decided).** She hears through **two paths**:
  1. **In air (above water):** her external ears (pinna with a little fluff inside) funnel sound down an **open ear canal** to an eardrum and middle ear, like Linda and Vixen. Reuse the shared `ear_canal_*`, `middle_ear_*` and `auditory_tube_to_pharynx_*` zones, scaled to her (§10).
  2. **Underwater:** the real whale path, through the **acoustic fat** of the lower jaw to the **tympanoperiotic complex**.
  - The ear canal can **close** underwater (a muscular seal), which explains why the jaw path takes over when she dives. Mark this hybrid clearly in content: real sperm whales have no pinna and no working ear canal.
  - Ear twitches toward sounds (dossier) are real behaviour for her.

### 5.5 Breathing and lungs
- One breath goes from the blowhole straight down the trachea. The blow is aimed **forward and to the left** (a sperm whale field mark) because of the blowhole position.
- **Lungs:** relatively **small** for body size (they carry little of the dive oxygen), not lobed like a human's. The airways are stiffened with cartilage down to small branches, and the alveoli have their own muscle sphincters.
- **Flexible rib cage** with floating ribs: at depth the lungs **collapse** and air is pushed back into the stiff airways, which reduces nitrogen absorption (helps avoid decompression sickness).
- At the surface sperm whales take a long series of breaths, often around **50 blows in about 8–10 minutes**, before the next deep dive. Each breath exchanges most of the lung volume.
- A tracheal bronchus is present in cetaceans (an extra branch to the right lung above the main split).

### 5.6 Heart, blood and diving
- **Dives:** typically **400–1,200 m** for 40–60 minutes; recorded beyond **2,000 m** and over an hour.
- **Oxygen is stored in blood and muscle, not lungs.** Very high **myoglobin** in muscle (around 7 g per 100 g, which turns the muscle almost black), high haemoglobin and a large blood volume.
- **Dive reflex:** heart rate drops sharply (**bradycardia**), arteries to skin, gut and kidneys constrict, and blood goes mainly to the heart and brain.
- **Retia mirabilia** (`retia_mirabilia`): dense networks of small arteries in the chest and along the spine. They buffer blood pressure to the brain and store blood.
- **Aortic bulb:** a widened, elastic start of the aorta that keeps blood flowing between slow heartbeats.
- **Spleen** acts as a red-blood-cell store released on diving.
- **Countercurrent heat exchangers** in the flukes and flippers: arteries are wrapped in veins, so heat is kept in the core in cold deep water and can be dumped through the flukes after exertion in warm water (`lounge` scenario).
- **Brain:** about **8 kg**, the heaviest brain of any animal. Its blood supply comes largely through the retia, not directly through carotid-style arteries.

### 5.7 Digestion, kidneys and the rest
- **Stomach:** multi-chambered, as in other whales: a muscular **forestomach** (grinds, no glands, like a gizzard), a **main (fundic) stomach** with digestive glands, and a **connecting and pyloric** part. Squid beaks collect in the stomach.
- **Ambergris:** a waxy mass that can form in the **intestine** around indigestible squid beaks. Uncommon. A good clinic fact.
- **Intestine:** very long (many times body length); sperm whales are generally described as lacking a caecum. Check a source before quoting.
- **Kidneys:** **reniculate**: each kidney is made of hundreds of small "mini-kidneys" (reniculi), each with its own cortex, medulla and calyx (`reniculate_kidney`). Handles salt from seawater and prey.
- **Skin and blubber:** skin is smooth and wrinkled, constantly shed. Under it a thick **blubber** layer (fat, collagen) insulates, streamlines and stores energy. Maris has **real whale skin, no fur** (D-M5), with this wrinkled texture (§3); only the inside of her ears has a little fluff.
- **Tail and flukes:** the tail is driven **up and down** by massive back and belly muscles. The flukes have **no bones**: they are dense fibrous tissue. The caudal vertebrae stop at the fluke notch.
- **Reproductive (academic only, `clinic`):** female cetaceans have a **bicornuate uterus** and two **mammary glands** that open in slits beside the genital slit. Sperm whale pregnancy is about 14–16 months, among the longest of any mammal. Present only as text and clinic-level tours, like Linda and Vixen.

### 5.8 Hybrid rules (what Maris actually has)

| Region | Use | Notes |
| --- | --- | --- |
| Head and nose (spermaceti organ, junk, phonic lips, air sacs, skull asymmetry, blowhole, nasal passages) | **Sperm whale** | No facial nostrils, no nasal cavity, no smell. New zones. |
| Mouth and jaw | Sperm whale (narrow lower jaw, suction feeding, goosebeak larynx) | **Teeth in both jaws** (D-M2). |
| Ears | **Working** external ears and canal in air, plus whale jaw hearing underwater | D-M4. |
| Eyes | Sperm whale lens and oily tear film; she has eyelashes as design | |
| Airway and lungs | Sperm whale (collapsible, small, cartilage-stiff) | Inside a humanoid rib cage that is flexible. |
| Heart, blood, spleen, retia | Sperm whale | Signature diving content. |
| Stomach, intestine, kidneys | Sperm whale | Multi-chamber stomach and reniculate kidneys are new geometry. |
| Arms, legs, hands, feet, pelvis | **Humanoid** | Reuse the existing humanoid bones and limbs pipeline. |
| Tail and flukes | Cetacean | Caudal vertebrae from her sacrum, boneless flukes. |
| Skin | Cetacean (hairless, wrinkled, blubber) | Hair on head; a little fluff inside the ears. D-M5. |

## 6. Comparative teaching points (what Maris adds to the game)

1. **Separated breathing and swallowing** (goosebeak) vs Linda and Vixen, where the pharynx is shared.
2. **Sound made in the nose, not the larynx** (phonic lips) vs the larynx-based voice of a fox or wolf.
3. **Hearing through the jaw**, no working pinna.
4. **Oxygen stored in muscle** (myoglobin) and the **dive reflex**.
5. **Lungs that collapse on purpose.**
6. **Reniculate kidneys** and a **multi-chambered stomach**.
7. **Brain size record** and its retia blood supply.

## 7. Production plan

| Step | Owner (suggested, per PLAN §11.1) | Notes |
| --- | --- | --- |
| M1. User decisions (§9) | user | **All decided 2026-12-13.** Only the `surf` / `lounge` / `dive` scene list is still a proposal. |
| M2. Organized concept pack: split the turnaround into front/left/back/right, plus head top-down, expressions sheet, roster card, scenario cards | gemini | Same layout as `assets-src/concept/vixen/`. Add sheet and key art to Gallery → References → Maris. |
| M3. Tripo HD multiview model (4K textures) from the split turnaround | claude | Same pipeline as Linda's clinic model (`tools/prepare-linda-tripo.mjs`, `tools/build-linda-clinic.mjs`). Needs the user's OK on credits first. Estimate about the same as C5.10. |
| M4. Rig: humanoid skeleton plus tail chain (8–10 bones) and fluke bone; blowhole open/close, jaw and blink morphs; poses `pose_surf`, `pose_lounge`, `pose_dive`, `pose_clinic` | claude / codex | Blender. Collision bake must use the C5.9 skinned path. |
| M5. Scale handling: exterior scenes at 50 m, Omnibus sized up for her levels, camera ranges (see §10) | claude | |
| M6. New interior zones: `spermaceti_organ`, `junk`, `phonic_lips`, `blowhole`, `goosebeak_larynx`, `acoustic_fat`, `retia_mirabilia`, `reniculate_kidney`, multi-chamber stomach | claude (geometry) / gemini (content) | Others reuse shared zones with Maris tissue shading. |
| M7. Content batch: anatomy entries, OMNI lines, Maris lines per scenario, quiz items, all with sources | gemini | Self-check pass before handoff (PLAN §9 note). |
| M8. Voice, roster entry, unlock rule, changelog, release | gemini / codex | |

## 8. Things to keep consistent

- She is **Maris**, a sperm whale. Do not call her an orca, a shark or a dolphin. The ears are "shark-fin style" design ears only.
- The blowhole is **one** slit, **front-left** on top of the head. The turnaround shows it this way.
- Keep the box head silhouette in every pose and camera angle.
- Kind and calm, never menacing. The beach scene shows people running from the waves she makes, not from her.

## 9. Open decisions (user)

- **D-M1 Scale in game. DECIDED (user, 2026-12-13):** Maris is **50 m tall in her own scenes**, and the **Omnibus size is adjusted for her levels** (§10).
- **D-M2 Teeth. DECIDED:** teeth in **both upper and lower jaws**, as in the art.
- **D-M3 Scenarios. Clinic DECIDED:** she lies on a big empty beach near the ocean. `surf`, `lounge` and `dive` remain the working proposal.
- **D-M4 Ears. DECIDED:** working ears (§5.4).
- **D-M5 Skin. DECIDED:** whale skin; her ears just have a little fluff.
- **D-M6 Unlock. DECIDED:** unlocks at **50% Vixen discovery** (`unlockAfter: { classmateId: 'vixen', percent: 50 }`).
- **Nose. DECIDED (user):** her nasal passage follows whale anatomy (§5.1).

## 10. Scale and Omnibus size (D-M1, decided)

The user's rule: **Maris is 50 m tall in her own scenes; adjust the Omnibus size accordingly for her levels.**

How the bus is sized today (`src/game/systems/busScale.ts`):
- `BUS_LENGTH = 0.25` m at full size, about 15% of Linda's 1.65 m height.
- The size slider maps to a factor from 1 down to `MIN_WORLD_SCALE = 0.002` (0.5 mm).
- Flight speed is in **bus lengths per second**, and collision radius is 0.3 × bus length, so both follow the bus size automatically.

Plan for Maris's levels:
- **Classmate scale factor:** `MARIS_SCALE = 50 / 1.65 ≈ 30.3`. In Maris's levels, `BUS_LENGTH` and `MIN_WORLD_SCALE`'s resulting lengths are multiplied by this factor: full size ≈ **7.6 m**, smallest ≈ **15 mm**. The bus then has the same size *relative to her body* as it does to Linda and Vixen, so every passage, portal `maxBusScale`, autopilot setting and handling feel carry over unchanged.
- **Implement as a per-classmate value** (e.g. `sizeScale` on the classmate's scene/content config, default 1), read by `busLength`, `busRadius`, camera distances, fog and near/far planes, and the scanner range. Do not change the global constants: Linda and Vixen must stay exactly as they are.
- **Exterior scenes:** world at true scale: a beach town, pier and boardwalk with ~1.6 m tall beachgoers around a 50 m Maris. Camera far plane, shadow camera bounds, fog and LOD distances must cover at least ~500 m. Ocean and beach meshes sized for that.
- **Interior zones:** may be authored at the shared normalised size and scaled ×30.3 at load, or authored at true size. Either way the bus-to-wall ratio must match the other classmates. Physics and collision tolerances (e.g. skin offsets, BVH margins) that are in absolute metres need to scale too; check for any hard-coded metre values before reuse.
- **Precision:** 50 m bodies with millimetre-scale passages stay well within float32 range, but keep the camera near plane proportional to bus size, not fixed.
- **Clinic:** Maris lying on a big empty beach near the ocean (D-M3). Build a large open beach and shoreline at true scale; the ground is the exam surface.

## 11. Detailed Level & Entry Plan (4 Scenarios at 50 m Scale)

All four scenarios run at true **`50 m`** scale (`sizeScale ≈ 30.3`, `busScale` scaled proportionally, `AGENTS.md #6` non-sexual clinical education tone, one-piece navy/teal swimsuit in every exterior scene). Shared interior zone GLBs reuse Maris's deep oceanic rose-plum internal tissue tone (`tissuePalette.ts`: `hueShiftDeg: -10, saturationScale: 0.92, lightnessScale: 0.78`, uvula `#b8586e`, ambient `#f0ecf5`, fog hue shifted `-10°`) to reflect sperm whale high-myoglobin visceral/mucosal shading without duplicating shared GLB files.

| Scenario | Environment & Skin State | Pose, Physiology & Vitals | Exterior Portals (Bone-Attached) |
| --- | --- | --- | --- |
| `surf` **Coastal Shallows** | Wading waist-deep off a sunny coastal beach town (~1.6 m boardwalk buildings/figures for scale); `wetSkin` transitions `1.0 → 0.5` with splashing water droplets. | `pose_surf`: upright wading, gentle torso sway, blowhole active. Post-dive surface recovery (`28 BPM`, `5 breaths/min`). Bus spawns off her left cheek/shoulder facing the box head. | `enter_blowhole` (front-left top of head, animated open on exhale/inhale), `enter_mouth`, `enter_ear_left`, `enter_ear_right`, `enter_integumentary`. |
| `lounge` **Sunlit Beach** | Reclining peacefully on warm dry sand along the sunny boardwalk; `wetSkin ≈ 0.15` (patchy matte drying along upper back, damp belly/flukes). | `pose_lounge`: propping on elbows or stretched on warm sand, steady gentle breathing (`18 BPM`, `3 breaths/min`). Focus: basking thermoregulation & countercurrent fluke heat exchange. | `enter_blowhole`, `enter_mouth`, `enter_ear_left`, `enter_ear_right`, `enter_integumentary`. |
| `dive` **Abyssal Blue** | Submerged deep-water volume (`wetSkin = 1.0`, glossy dark slate), twilight blue depth fog, muffled low-pass ambiance, periodic visible/audible echolocation click pulses (`230 dB` stylized beam from `phonic_lips` → `junk`). | `pose_dive`: graceful swimming horizontal pitch, fluke strokes. Dive reflex bradycardia (`8 BPM`, breath-hold). Blowhole stays **tightly sealed underwater** so airway entry happens underwater only via `mouth` or interior, or open surface scenarios. | `enter_mouth` (suction-feeding jaw gap), `enter_ear_left`, `enter_ear_right` (low mandible `acoustic_fat` portal), `enter_integumentary` (blubber & high-myoglobin muscle). |
| `clinic` **Empty Ocean Beach** (unlocks at 50% Vixen) | Vast empty ocean beach (D-M3, zero buildings/table); dry matte slate skin with damp surf line near flukes. | `pose_clinic`: calm supine clinical rest (`16 BPM`, `3 breaths/min`), full 360° anatomical access across all 11 systems including textbook clinical reproductive anatomy. | `enter_blowhole`, `enter_mouth`, `enter_ear_left`, `enter_ear_right`, `enter_integumentary`, `enter_pelvis` (`reproductive_tract`, clinical only). |

## 12. Maris Dialogue Architecture & Script Plan

### Voice & Personality Bible
- **Voice timbre:** Native deep velvety contralto chest voice (`assets-src/voice/refs/maris.wav`, ~2 semitones below bright soprano leads, calm unhurried `~0.9×` phrasing, close studio clarity). Warm, curious, softly amused — *the unhurried poise of the open ocean*. Never snarky (`vixen`) or jittery; never menacing.
- **Two-Mode Rule:**
  1. **Unaware (`surf`, `lounge`, `dive`):** Completely unaware of OMNI or the mini Omnibus. Explains odd sensations naturally via ocean physics, surf mist, beach sand, cold thermoclines, swallowed squid, or click echoes. Zero forbidden meta-words (`omnibus`, `pilot`, `scanner`, `hull`, `shrink`, `teleport`).
  2. **Aware (`clinic`):** Welcomes OMNI as an explorer guest, asks fascinated physiological questions back, and occasionally mixes in warm, lighthearted giant-vs-tiny humor (clean PG warmth — charmed by how tiny/shiny you are, reassuringly gentle).
- **Strict Whale Anatomy Rule on Smell/Nostrils:** Maris has **zero** olfactory bulbs, nostrils, or sniffing lines (`[sniff]` must NEVER be used on Maris). Nasal-passage sensations in `blowhole` / `nasal_complex` reference **salt spray, valve pressure, air sacs, or resonant click echoes** instead!
- **Dive (`dive` scenario) rule:** While submerged in `dive`, spoken lines stay hushed or use `*stage directions*` (`[whispering]` murmured hums, soft ocean sighs) interspersed with echolocation click cues.

### Dialogue Keys & Representative Sample Bank
- `dialogue.json` sections: `omni`, `classmate` (clinic aware), `classmateUnaware` (`scenario:surf`, `scenario:lounge`, `scenario:dive`, `enterZone:*`, `scanZone:*`, `scanSystem:*`, `ramble@lounge`, `ramble@surf`, `idle`, `bump`).
- Signature audition bank (captured cleanly in [maris.wav](assets-src/voice/refs/maris.wav)):
  - `scenario:surf` (unaware): *"Easy there, little waves... nothing beats sun, salt spray, and a good deep breath."*
  - `scenario:lounge` (unaware): *"Mm, something tickled near my nose. Probably sand again."*
  - `scenario:dive` (unaware, serene): *"Down past the sunlight, it's just slow heartbeats... and my clicks echoing back."*
  - `spermaceti_organ` (`clinic`, aware): *"Inside my forehead? Go gently—that big oil chamber makes my voice."*
  - `greeting / exterior` (`clinic`, aware playful): *"Oh, look how tiny and cute you are down there! You look just bite-sized enough I might gobble you right up... Don't worry, tiny pilot, I'm gentle."*

## 13. Chatterbox Turbo Voice Production Guide (For All Agents)

Verified directly against `H:\AIGame\_voicegen\venv\Lib\site-packages\chatterbox\tts_turbo.py`:

1. **Reference Audio Length & Quality:**
   - `ChatterboxTurboTTS.prepare_conditionals()` slices **`DEC_COND_LEN = 10 s`** for `S3Gen` decoder timbre and **`ENC_COND_LEN = 15 s`** (`max 375 tokens`) for `T3` prosody conditioning, while averaging `VoiceEncoder` embeddings over the clip.
   - Keep `assets-src/voice/refs/maris.wav` as Maris's full audition master (`48.11 s`), and ensure the first 10–15 s contain clean, steady, well-paced chest voice without long dead air (or derive a trimmed 14 s dense cut before batch-generating 300+ Maris lines).
   - **Never DSP pitch-shift or time-stretch TTS outputs** (`librosa.effects.time_stretch` or phase-vocoder pitch shifts introduce metallic/robotic grain). Sculpt vocal depth natively in the reference WAV via **Gemini 3.8 Voice Design** (`POST /v1beta/voices`) or Kokoro pitch-shift *prior* to Turbo cloning polish (`make_refs.py` 2-pass Turbo polish).
2. **Active Generation Hyperparameters:**
   - Note: `cfg_weight`, `exaggeration`, and `min_p` are **ignored** by `ChatterboxTurboTTS` (see warning in `tts_turbo.py`).
   - Controls that actually shape expressiveness & cleanliness:
     - `temperature`: `0.62–0.68` for crisp deadpan/calm/sleepy clarity; `0.72–0.78` for warm/teasing/curious expressiveness (avoid `>= 0.85` on long clinical sentences, which causes trailing vocal fry/babble).
     - `top_p`: `0.88–0.92` (`0.95` default admits rare off-timbre glitches).
     - `top_k`: `80–120` keeps articulation sharp while preserving lively prosody.
     - `repetition_penalty`: `1.18–1.20` prevents stuttering or word loops without clipping short pauses.
3. **Paralinguistic Tag & Normalization Discipline (`spoken.py`):**
   - **Never stack two bracket tags side by side** (e.g., `[happy] [sigh]` or `[surprised] [sniff]`): Turbo often turns consecutive tags into an abrupt synthetic grunt or cuts off the first syllable. Always keep at most one leading delivery/sound tag, or place sound tags naturally at sentence boundaries.
   - Reserve `[laugh]` for explicit cheerful laughter (`linda`, explicit `*laughs*`); use `[chuckle]` for dry wit (`vixen`) and warm amused sighs (`maris`) so laughter stays natural instead of wheezy/drawn-out.
   - Add phonetic spellings for compound medical words Turbo stumbles on (`Biconcave` → `Bi-concave`, cranial nerves, units, acronyms) in `spoken.py`.
   - Score multi-seed attempts in `generate.py` by **both** word-rate `sane(dur, say)` AND max internal gap (`<= 0.95 s`) so dead-air hallucinations are rejected automatically.

