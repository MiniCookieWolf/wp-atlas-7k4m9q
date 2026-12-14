# Wanderpaw Omnibus: Agent Instructions

This project is built by two AI agents, **Claude** and **Gemini**, working for the user.

1. Read **[PLAN.md](PLAN.md)** before doing anything. It is the source of truth (design, tech stack, contracts, roadmap, collaboration rules).
2. Read the latest entries in **[docs/HANDOFF.md](docs/HANDOFF.md)** to see what the other agent did last.
3. Claim a task in PLAN.md §9 (`[~]` + your tag) before editing files.
4. When you finish, mark the task `[x]` and add a HANDOFF.md entry (format in PLAN.md §11.3).
   - After every game update, write concise player-facing notes in the shared `src/data/changelog.ts`. For each new version, prepend a dated entry with a short title. Group changes shipping together and preserve published history.
   - Before publishing, run `npm run changelog` to sync the repository changelog and package versions. Include these files in the update and report the version and highlights to the user.
5. Decisions listed in PLAN.md §10 belong to the user. Ask; don't decide.
6. When investigating or fixing Autopilot pathing, check **[docs/AUTOPILOT_ISSUES.md](docs/AUTOPILOT_ISSUES.md)** (and runtime telemetry in `localStorage['wanderpaw.autopilotFailures']` / `window.__WANDERPAW_AUTOPILOT_FAILURES__`) first, and record newly discovered or resolved cases there.
7. Hard content rule: clinical medical education focus and non-sexual — no bath, nudity, or fetish framing; anatomical access is presented cleanly in academic/clinical examination contexts (including the clinical patient exam table scenario). Original IP only ("Wanderpaw Omnibus", never "Magic School Bus").
