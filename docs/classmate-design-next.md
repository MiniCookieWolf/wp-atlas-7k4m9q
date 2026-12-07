# Next Classmate Design Spec (`G5.2`)

- **Status:** Written specification ready for user approval (zero image or Tripo credits spent yet).
- **Goal:** Select Classmate #2 to expand comparative physiology beyond *Vulpes vulpes* while keeping the adult clinical accuracy bar (`TA2` + `NAV` nomenclature).

---

## Option A (Recommended): Milo — North American River Otter (*Lontra canadensis*)

- **Why Milo fits next:** Shares generalized mammalian organ topology in torso/brain (so BodyParts3D base meshes adapt cleanly just like Linda), while adding striking aquatic diving physiology across respiratory, circulatory, renal, and integumentary systems.
- **Appearance & Outfit (`docs/art-bible.md` palette harmony):** Sleek chestnut-brown pelage (`#6B4423`) with warm silver-cream cheeks/chest (`#E8DEC8`), stout muscular swimming tail, webbed paws, and a mustard-amber & charcoal university swim-team rash-guard vest (`#C9822B` / `#2A3448`).
- **Personality:** Calm, athletic, data-curious hydrobiology/kinesiology major who loves comparing breath-hold telemetry with OMNI.

### Scenarios (3)
1. **Campus Pool Deck (`pool`):** Warm-down after swim intervals — elevated cardiac stroke volume and brisk ventilatory recovery (`~92 BPM`, `~20 breaths/min`).
2. **Study Lounge (`couch`):** Resting baseline physiology (`~60 BPM`, `~11 breaths/min`, prominent baseline diving sinus arrhythmia).
3. **Nap Pod (`sleeping`):** Deep parasympathetic recovery (`~46 BPM`, `~8 breaths/min`).

### Signature Comparative Structures (Batch Preview)
- **Reniculate (multilobular) kidneys (`system: "urinary"`):** Unlike humans' smooth-surfaced unipapillary-fused cortex or canid unipyramidal kidneys, otters possess lobulated reniculate kidneys packed with discrete functional reniculi—built to clear osmotic loads efficiently.
- **Splenic erythrocyte reservoir (`system: "circulatory"` / `"lymphatic"`):** Enlarged spleen storing oxygenated red blood cells released under sympathetic contraction during sustained dives.
- **Diving bradycardia reflex (`heart`):** Marked vagal heart-rate drop paired with peripheral vasoconstriction conserving oxygen for brain and myocardium.
- **Valvular external nares & meatus (`nasal_cavity` / `head`):** Reflex muscular closure sealing airways and ear canals underwater.
- **Interdigital webbing & waterproof underfur (`integumentary`):** Dense interlocking guard hairs trapping an insulating air layer around the body.

### Sample Dialogue (OMNI + Milo)
- **OMNI (`enterZone:nasal_cavity`):** `"Entering Milo's nasal vault. Notice the muscular narial seal—completely watertight before every plunge."`
- **OMNI (`dive_bradycardia`):** `"Heart rate plunging cleanly on submersion: classic mammalian dive reflex redirecting cardiac output to myocardium and cortex."`
- **Milo (`cafeteria` / `pool`):** `"Hold steady by the spleen—give me a long underwater lap and watch those packed red blood cells mobilize."`

### Estimated Credit Cost (Requires Explicit User OK Before Generating)
- **Concept sheets + UI card (`Gemini API`):** 4 images (Milo front/side/back turnaround + expressions + `milo.webp` card + scenarios), negligible credit cost (~$0.15–$0.25 API usage).
- **3D Model (`Tripo Studio`, Claude):** ~30 credits (same budget as `C1.5` Linda exterior).

---

## Option B (Alternative): Soren — Barn Owl (*Tyto alba*)

- **Why Soren:** High-contrast avian anatomy module for learners who want non-mammalian systems — unidirectional parabronchial lung + 9 air sacs, syrinx (vocal organ replacing mammalian larynx phonation), crop / proventriculus / ventriculus (gizzard), 14 cervical vertebrae, pneumatic bones, and asymmetric external ear apertures for vertical acoustic triangulation.
- **Trade-off:** Requires new non-BodyParts3D interior geometry across respiratory and digestive zones (more Blender work before flyable).

---

## Decision Needed (`U` / `G5.2`)
Let Gemini know whether you want **Option A (Milo the River Otter)** or **Option B (Soren the Barn Owl)** for Classmate #2, and confirm if you approve generating Milo's turnaround/expression concept sheets (`4` Gemini API images).
