# Plan: Sinterklaas Hiking Puzzle Game

Build a small React + TypeScript + Vite game with a canvas-rendered top-down hiking route and React-rendered menus, dialogue, and puzzles. Ship a complete five-stage playable version early, then personalize and polish it; freeze features by 31 November and keep the final week for release checks. Baseline assumes stylized placeholder character descriptions until personal details are supplied, a Dutch walk invitation as the ending, and a GitHub Pages deployment.

## Milestones

1. **M1: Playable slice (16–23 Oct, 8–12 hours; must-have).** Set up Vite/React/TypeScript, a 320×180 canvas map with one landscape, one controllable hiker, collision/path movement, D-pad and keyboard input, one puzzle, and the full solve → stamp → hidden-letter loop. Save/checkpoint progress in localStorage and show a basic Dutch completion screen. This leaves a playable game at the end of the first milestone.
2. **M2: Complete route (24–30 Oct, 8–12 hours; must-have).** Add five landscape data entries (forest, dunes, heath, hills, beach), stage-to-stage progression, map landmarks/NPC interaction, stamp collection, letter collection, and final-word validation. Reuse the same two low-complexity puzzle modules (sequence/pattern and memory) with different data rather than requiring five unique mechanics.
3. **M3: Personal content and art (31 Oct–6 Nov, 8–12 hours; must-have).** Fill the title and game content with “Hee goade mee”, personalized hiker/group character descriptions, short hints/jokes, and Dutch Sinterklaas and Piet rhyming hints. Add consistent pixel-art sprites and a content-driven invitation ending. Keep all dialogue, labels, stage puzzle data, character sprite IDs/descriptions, letters, final word, and invitation details editable in JSON.
4. **M4: Responsive polish and resilience (7–13 Nov, 8–12 hours; must-have).** Refine phone portrait/landscape layouts, touch controls, dialog/puzzle sizing, loading/error/recovery states, keyboard access, save validation/reset, and pixel scaling. Add a title screen, stamp/letter book, and brief restart/continue flow. **Nice-to-have:** add one short match-3-style puzzle only if the five-stage game is already complete and testing is on schedule; otherwise keep the two baseline puzzle types.
5. **M5: Release candidate and deployment (14–21 Nov, 6–10 hours; must-have).** Complete cross-browser and real-phone checks, fix release-blocking issues, build and deploy on GitHub Pages, verify the deployed URL and saved progress, and stop feature work by 21 November.
6. **Release buffer (22–28 Nov; must-have).** Reserve this week for one final smoke test, content corrections, and deployment rollback/redeploy if needed. Avoid new mechanics or art additions. Share the link only when ready for 5 December.

## Architecture

- `src/app/` — `App.tsx` owns the screen shell and game flow; React components for title, HUD/stamp book, dialogue, puzzle overlay, final reveal, and mobile controls.
- `src/game/state/` — typed game state and reducer/actions for current stage, hiker position, solved puzzle IDs, earned stamps/letters, and screen mode. State transitions, not canvas rendering, decide stage unlocks and puzzle completion.
- `src/game/map/` — `MapCanvas` React wrapper, canvas renderer, tile/collision map data, and pointer/keyboard input. Canvas owns only the walkable overview scene and hiker/NPC sprites; React owns menus, dialogue, puzzle UI, and progression. Keep the frame loop and transient movement in refs/plain modules so each animation frame does not trigger React renders; publish only meaningful events such as reaching/interacting with a character or stage exit.
- `src/game/persistence/` — versioned localStorage read/write, runtime validation, safe fallback for corrupt/old data, and an explicit reset action. Persist at checkpoints and meaningful transitions, not every animation frame.
- `src/game/puzzles/` — small shared puzzle contract and registry mapping a data `type` to a React puzzle component and rule module. Start with sequence/pattern and memory. Match-3 is a separate optional module with a capped small board and move/goal limit; do not add an engine dependency unless implementation research shows a clear benefit.
- `src/content/game.json` and `src/content/content.ts` — editable Dutch strings and game content; the TypeScript boundary checks imported JSON against `GameContent` using `satisfies`. Include stage/puzzle configuration, dialog/hints, NPC appearance descriptions and sprite IDs, stamp/letter, final word, and reveal copy.
- `public/assets/` — sprite sheets and tilesets, plus `src/assets/manifest.json` (or equivalent typed manifest) mapping stable IDs to asset paths and atlas rectangles. Rendering refers to IDs rather than filenames/coordinates so placeholder art can be replaced without changing game logic.
- `tests/` — focused unit tests for movement/collision, puzzle rules, progression/letter order, and persistence; browser smoke tests for the core loop and responsive layouts.

### Relevant files

- `package.json`, `vite.config.ts`, `tsconfig.json` — minimal React/TypeScript/Vite setup; configure Vite `base` for the chosen GitHub Pages path.
- `src/app/App.tsx` and `src/game/state/` — screen orchestration and authoritative progression state.
- `src/game/map/` — canvas-only rendering and movement/input boundary.
- `src/game/puzzles/` — shared puzzle contract and independently testable puzzle implementations.
- `src/content/game.json` — personalization and all player-facing Dutch content.
- `src/assets/manifest.json`, `public/assets/`, `ASSETS.md` — swappable sprites and license/attribution record.
- `.github/workflows/deploy.yml` — build and publish the production site to GitHub Pages.
- `index.html` — document metadata including `noindex`.

## Testing and deployment

1. Unit tests cover tile collision, movement bounds, each puzzle's win/loss/invalid-input rules, stamp/letter ordering, final-word completion, and save/restore including malformed or outdated data.
2. Run the production build and test the app at its deployed GitHub Pages subpath, not only the local root path; confirm assets resolve and there are no console errors.
3. Test the entire route using desktop keyboard and a real phone in portrait and landscape (at minimum Safari on iPhone or Chrome on Android, matching available devices). Check D-pad press/release/cancel behavior, scroll prevention only while using controls, dialogs, puzzle taps, text fit, pixel scaling, reload/continue, and reset.
4. Test progress persistence after refresh and closing/reopening the page; test a clean browser profile for first-run behavior and the ending.
5. Run a final manual Dutch content pass for spelling, rhymes, names, final letters/word, and invitation details.
6. Deploy to GitHub Pages with a GitHub Actions workflow. Configure Vite `base` for the repository path, then verify the published route, assets, save behavior, and console before sharing.

## Decisions and scope

- Five stages are the must-have scope; a sixth stage and unique puzzle per stage are excluded from baseline.
- Sequence/pattern and memory are the baseline puzzle types. The requested short Candy Crush-style puzzle is a nice-to-have single-stage module, only after the full baseline is playable and on schedule. Spot-the-difference and sliding puzzles are not baseline scope.
- Use a D-pad on touch devices and arrows/WASD on desktop; avoid a virtual joystick and pathfinding controls.
- JSON is the editable content source, with typed checking at the import boundary. Personal descriptions, final word, and exact invitation details remain placeholders until supplied.
- Prefer CC0 or permissively licensed assets with clear terms; record asset name, source URL, license, and required attribution in `ASSETS.md`. Avoid assets with unclear or incompatible licenses. Keep one palette and use temporary sprites until replacements are ready.
- GitHub Pages is the selected target. An unlisted URL and `noindex` reduce accidental discovery but do not provide access control; the static client bundle and public repository/site can be inspected. Do not treat this as protection for sensitive information. Check GitHub Pages availability for the account/repository before M5; if private publishing is required and unavailable on the current plan, use a host with suitable access controls or keep the reveal generic until the link is shared.
- No backend, accounts, analytics, external APIs, multiplayer, or heavy game engine.

## Risks and mitigations

- **Touch controls:** Controls can stick, scroll the page, or behave inconsistently across devices. Use pointer events with release/cancel handling, constrain `touch-action` to the control area, and test on a real phone early in M1/M4.
- **Asset consistency and licensing:** Asset packs can vary in scale, palette, and license. Prefer one source/style, normalize sprites to a fixed tile grid and palette, keep a manifest, and record licenses before shipping.
- **Scope creep and deadline:** Five scenes plus bespoke puzzles can expand. Reuse puzzle mechanics and art structures, keep match-3 optional, freeze features by 21 November, and reserve 22–28 November for fixes.
- **Late personal content:** Personal details may arrive late. Ship placeholder-backed JSON and lock final strings/letters by 15 November; keep all content replaceable without code edits.
- **Save and deployment path:** Save data or GitHub Pages path handling can fail. Version and validate saves, test refresh/reopen, configure Vite `base`, and verify the deployed route and assets before sharing.
- **Surprise privacy:** Use an unguessable/unshared URL and `noindex`, avoid sharing the repo or preview URL, but assume no actual secrecy for public static content.

## Personal details to provide later

Before the final content pass, supply names/nicknames, hair/clothing/hat details, partner and group traits, inside jokes, favorite coffee stop, and exact walk invitation/date/place. The plan remains implementable with placeholders until then. Also confirm whether the GitHub repository/site may be public. The recommendation is to accept soft secrecy (unshared URL plus `noindex`) for this family gift; choose access-controlled hosting if the reveal must not be inspectable before 5 December.
