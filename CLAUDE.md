# Hee goade mee?

A Sinterklaas hiking platformer for the owner's mum. React + TypeScript + Vite; Kaplay renders the
platformer, gameplay lives in the fixed-tick simulation in `src/game/sim.ts`.

- Requirements: `REQUIREMENTS.md` (keep it up to date when the owner asks for something new).
- Assets and licences: `ASSETS.md`; custom sprites come from `python tools/make-sprites.py`.
- Checks: `npm run build`, `npm run lint`, `npm test`. `npm run dev` has a DEV level switcher
  (bottom right, or Alt+1…5).

## Workflow

After finishing a change and before reporting it as done, run the `game-reviewer` agent with the
owner's request and the list of changed files. Fix its blocker and should-fix findings, then run it
again; stop when it returns PASS or after three rounds, and tell the owner about anything left
open.
