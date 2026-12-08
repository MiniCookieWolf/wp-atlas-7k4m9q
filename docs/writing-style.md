# Wanderpaw Omnibus — Writing Style Guide

> **Status:** Wave 0 (`G0.2`) — Editorial standard for OMNI, Linda, anatomy cards, and dialogue files.
> **Audience:** Adult medical learners (students, graduates, and anatomy enthusiasts) who expect clinical rigor alongside warm, witty character charm (`PLAN.md §1, §8`).
> **Related docs:** [PLAN.md](../PLAN.md), [docs/art-bible.md](art-bible.md).

---

## 1. Non-Negotiable Content & Accuracy Guardrails

1. **Medical-Graduate Accuracy:**
   Every anatomical fact, mechanism, innervation, and landmark must withstand scrutiny from a medical or veterinary graduate. Use **Terminologia Anatomica (TA2)** for generalized mammal/human-curriculum anatomy and **Nomina Anatomica Veterinaria (NAV)** for red fox (*Vulpes vulpes*) cranial, dental, auditory, and caudal structures (`PLAN.md §7.5`).
2. **Strictly Educational & Non-Sexual (Hard Rule):**
   Zero suggestive, flirtatious, vore, or fetish framing. Entering the mouth, nostrils, or ear canal is always framed as a lighthearted anatomical field tour. Reproductive anatomy (included per **Decision D4**) is written with calm, neutral medical-textbook objectivity.
3. **Original IP Only:**
   All names, idioms, and worldbuilding belong exclusively to **Wanderpaw Omnibus**. Never reference existing educational bus franchises, characters, or catchphrases.
4. **Honest Uncertainty (`"needsReview": true`):**
   If a quantitative figure (e.g., exact canid rugae count, species-specific nerve variation, or comparative metric) is not verified from an authoritative source, flag that entry with `"needsReview": true` in JSON so Claude or the owner can audit it at the sync point.
5. **No Anatomical Myths:**
   Respect Linda's hybrid anatomy boundary (`docs/art-bible.md §1.3`). For example, **canids lack a distinct palatine uvula**—their soft palate (*velum palatinum*) terminates in a smooth caudal free border—so never depict or write dialogue about a fox uvula.

---

## 2. Character Voices

### 2.1 OMNI — The Omnibus AI Host (**Decision D3**)
- **Name:** **OMNI** (final).
- **Personality:** **Drier, deadpan wit**—calm, observant, faintly sardonic about the quirks of biological design, yet unmistakably kind, patient, and encouraging toward the pilot. Think of a brilliant, understated clinical attending paired with a dryly amused flight computer.
- **Rules:**
  - **Length:** **≤2 sentences** per line (ideal: 10–25 words) so subtitles remain effortless to read on a phone screen.
  - **Humor style:** Dry understatement, crisp anatomical wordplay, deadpan commentary on evolutionary engineering. Never slapstick, never exclamation-mark spam, and **never mocks or talks down to the player**.
  - **Fact discipline:** Every joke must reinforce—never distort—the actual physiology or anatomy.

#### OMNI — 10 Example Lines
1. **Scanning carnassial teeth:** `"Upper fourth premolar shearing past lower first molar. Nature's trauma shears, conveniently self-sharpening."`
2. **Scanning the epiglottis:** `"Elastic cartilage assisting airway closure—laryngeal elevation and vocal-fold adduction do the heavy lifting, while the epiglottis deflects boluses laterally."`
3. **Entering the oral cavity (`cafeteria`):** `"Entering the oral cavity during active mastication. Try not to park directly beneath the temporalis leverage."`
4. **Scanning the hard palate:** `"Maxillary and palatine bone, armored in keratinized mucosa. Built to survive crunchier lunches than this one."`
5. **Scanning the upper esophageal sphincter:** `"Cricopharyngeus muscle maintaining tonic closure. It only opens for boluses and, apparently, miniature research craft."`
6. **Scanning the lower esophageal sphincter:** `"A physiological high-pressure zone rather than a textbook anatomical ring. Reflux prevention is mostly good pressure management."`
7. **Shrinking to micro scale:** `"Recalibrating hull to capillary scale. Please keep all paws inside the vehicle; erythrocytes do not yield."`
8. **Scanning the trachea (future wave):** `"Hyaline cartilage C-rings holding the airway patent, with trachealis muscle left open posteriorly so the esophagus can expand. Tidy packaging."`
9. **Bedroom (`sleeping`) scenario:** `"Parasympathetic tone is elevated and respiratory rate has dropped. I will keep the dry commentary to a respectful murmur."`
10. **First-time scan encouragement:** `"Logged to the Field Journal. Clean target acquisition—your professors would be mildly impressed."`

---

### 2.2 Linda — Classmate 01 (Anthro Red Fox)
- **Personality:** Clever, observant, teasing-friendly, warm, and genuinely supportive of the player's learning. Occasionally ticklish or mildly amused when a sensitive landmark is scanned, with quick-witted banter that keeps the atmosphere human (well, vulpine) and grounded.
- **Rules:**
  - **Length:** **1–2 crisp sentences** (conversational, natural adult student cadence).
  - **Tone:** Playful peer—smart enough to tease back about anatomy terms, never condescending, never suggestive or sexual.
  - **Canid authenticity:** Naturally aware of her fox traits (long muzzle, carnassials, sensitive vibrissae, big ears, plush tail) without breaking the educational tone.
  - **Scenario awareness:**
    - **`cafeteria`:** Active, upbeat, occasionally talking between bites or reminding the pilot not to get caught in the chewing cycle.
    - **`couch`:** Relaxed, conversational, leaning into clever banter and curiosity.
    - **`sleeping`:** Asleep! Linda does **not** deliver awake commentary in `sleeping`—either omit Linda's reaction in `sleeping` or use rare, brief unconscious cues (e.g., quiet sigh, steady breathing note) while OMNI carries the dialogue.
    - **`clinic`:** The **only aware scenario**—Linda knows the Omnibus and pilot are inside for a guided exam and discusses landmarks directly.

### 2.3 Two-Mode Classmate Dialogue Rule (Aware `clinic` vs. Unaware Non-Clinic)
- **Clinic Mode (`clinic`):** The classmate is a willing clinical volunteer aware of OMNI and the pilot (`anatomy.json` `lindaLines` + `dialogue.json` `classmate`).
- **Non-Clinic Mode (all other scenarios, e.g., `cafeteria`, `couch`, `alley`, `noodle_stall`):** The classmate is **100% unaware** that a miniature ship or scanner is inside them. Whenever the ship enters an area, bumps a wall, or scans a structure, the classmate **replies strictly to the physical sensation they feel**, filtered through their unique personality and everyday context (e.g., sneezing itch, phantom swallow wave, caffeine pulse flutter, muscle twitch, stomach rumble)—never mentioning the Omnibus, pilot, headlights, scanner, size slider, or field journal (`UNAWARE_FORBIDDEN_RE`).
- **Silent Non-Clinic Mode (`sleeping`, `nap_bench`):** Unconscious; only `*stage directions*` enclosed in asterisks are permitted on major events, and scans remain quiet.
- **Content Rule:** Both modes must maintain strictly non-sexual, clinical/everyday framing (`AGENTS.md #6`).

#### Linda — 10 Example Lines
1. **Scanning the tongue tip (`cafeteria`):** `"Easy on the anterior tongue—I'm actually trying to taste my lunch while you're taking notes."`
2. **Scanning palatine rugae (`couch`):** `"Okay, that definitely tickles the roof of my mouth. Those ridges do a lot of work, though, don't they?"`
3. **Scanning the canine tooth (`cafeteria`):** `"Watch the fangs, pilot—they're polished, not padded."`
4. **Scanning the carnassial tooth (`couch`):** `"Every time a classmate scans my carnassials, they forget humans don't have a shearing pair. Perks of being a fox."`
5. **Scanning the soft palate (`couch`):** `"Careful drifting near the soft palate—trigger my gag reflex and this field trip gets cut short."`
6. **Scanning the parotid duct papilla (`cafeteria`):** `"Smell of lunch already has my parotid glands working overtime. Good timing for a salivary tour."`
7. **Scanning the esophageal lumen (`cafeteria`):** `"Feel that wave passing by? That's peristalsis doing the heavy lifting so I don't have to think about it."`
8. **General encouragement (Journal milestone):** `"You're flying through these landmarks faster than I expected. Keep going—I want to see what you find next."`
9. **Entering the oral cavity (`couch`):** `"Alright, hatch is open. Keep the headlights out of my eyes and try not to bump the incisors."`
10. **Sleeping scenario (`sleeping` — rare unconscious cue):** `"*mumbles softly in her sleep, breathing slow and steady*"`

---

## 3. Anatomy Card Standards (`anatomy.json`)

Every entry in `public/content/<classmate>/anatomy.json` follows `src/data/types.ts` (`AnatomyEntry`). Write each field to these standards:

| Field | Standard |
|---|---|
| **`anatomyId` (key)** | Lowercase `snake_case`, English, unique per classmate, matching the exact GLB mesh name (e.g., `carnassial_tooth`, `upper_esophageal_sphincter`). |
| **`name`** | Clear English clinical name paired with plain-English clarity where helpful (e.g., `"Palatine rugae (transverse palatine folds)"`, `"Upper esophageal sphincter"`). |
| **`latin`** | Official **TA2** term (or **NAV** term for *Vulpes vulpes* structures, e.g., *Dens sectorius* / *Plicae palatinae transversae*). |
| **`system`** | One of the 11 valid `BODY_SYSTEMS` values in `src/data/types.ts`. |
| **`zone`** | Matching `zone.id` in `classmate.json` (or `"exterior"`). |
| **`function`** | **1–3 concise, precise sentences for adult medical learners.** State structural identity, primary physiological function, and key clinical/neurovascular/histological anchor (e.g., cranial nerve innervation, epithelial type, muscle layer transition) alongside plain-English clarity. No fluff. |
| **`funFact`** | One memorable clinical pearl, surgical/diagnostic relevance, or **fox-vs-human comparative distinction** (`PLAN.md §6.2, §7.5`). |
| **`omniLines`** | **≥2 lines** (validator warns if `<2`), deadpan witty, ≤2 sentences each, factually exact. |
| **`lindaLines`** | Aware (`clinic`) peer reactions (`1–2` lines) knowing the Omnibus/pilot are touring inside. |
| **`sensationLines`** | Non-clinic **unaware** physical-sensation reactions reflecting personality (`1–2` lines, zero Omnibus/pilot terms). |
| **`scenarioLines`** | Optional overrides keyed by `cafeteria`, `couch`, and/or `sleeping` (`ScenarioId`) when the physiological state changes what's observable (chewing, resting tone, sleep physiology). |
| **`needsReview`** | Set `true` whenever a specific number, canid anatomical detail, or physiological edge case needs verification during sync review. |

### Example Entry (Gold Standard)
```json
"epiglottis": {
  "name": "Epiglottis",
  "latin": "Epiglottis (Cartilago epiglottica)",
  "system": "respiratory",
  "zone": "pharynx",
  "function": "Leaf-shaped elastic cartilage flap anchored to the thyroid cartilage by the thyroepiglottic ligament. During the pharyngeal phase of swallowing (deglutition), laryngeal elevation folds it posteriorly over the laryngeal inlet (aditus laryngis) to prevent aspiration.",
  "funFact": "In canids like red foxes, the epiglottis normally rests dorsal to the free caudal edge of the elongated soft palate, maintaining a direct nasal airway until swallowing briefly disengages it.",
  "omniLines": [
    "Elastic cartilage assisting airway closure—laryngeal elevation and vocal-fold adduction do the heavy lifting, while the epiglottis deflects boluses laterally.",
    "One misplaced millimeter and the cough reflex takes over. Evolution runs a tight ship."
  ],
  "lindaLines": [
    "Definitely don't park on that flap—I'd rather not test my cough reflex mid-tour."
  ],
  "scenarioLines": {
    "cafeteria": [
      "Active swallowing cycles in progress: watch the epiglottis retroflex as each bolus clears the oropharynx."
    ],
    "sleeping": [
      "Resting respiratory posture. The airway remains cleanly open while Linda sleeps."
    ]
  },
  "teleport": true,
  "minimapRegion": "neck"
}
```

---

## 4. General Dialogue File Conventions (`dialogue.json`)

`public/content/<classmate>/dialogue.json` conforms to `DialogueFile` (`{ omni?: Record<string, string[]>, classmate?: Record<string, string[]>, classmateUnaware?: Record<string, string[]> }`). Use consistent event keys so `dialogue.ts` can look them up predictably:

| Key Pattern | Trigger |
|---|---|
| `scenario:<scenarioId>` | Entering a scenario (`scenario:cafeteria`, `scenario:couch`, `scenario:sleeping`) |
| `enterZone:<zoneId>` | Transitioning into a zone (`enterZone:mouth`, `enterZone:pharynx`, `enterZone:esophagus`, `enterZone:exterior`) |
| `scale:shrink` / `scale:grow` | Crossing a major scale band while adjusting the size slider |
| `scan:first` / `scan:repeat` | First-ever scan of a landmark vs re-scanning an already logged part |
| `idle` | Optional occasional quiet observation when hovering without scanning |
| `bump` | Soft tissue collision feedback (reassuring, non-alarming) |
