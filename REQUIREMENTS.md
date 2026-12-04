# Requirements

The living list of what the game must do, used by the `game-reviewer` agent and by anyone changing
the game. `PLAN.md` is the original plan; where they differ, this file wins. Update it whenever the
owner asks for something new or changes their mind.

## Purpose and audience

- A Sinterklaas surprise for the owner's mum ("Hee goade mee?"). Story: Johan (her husband) was
  naughty, so Sinterklaas and Piet put him in a sack to take him to Spain; Anita (the hiker) chases
  them through five stages to rescue him.
- Each stage ends with Piet walking his round with a sack. Jumping on him makes him drop it (he
  goes dizzy, then runs off). The sacks of stages 1-4 are empty; the last sack holds Johan. There
  are no puzzles and no secret letters or final word.
- The start screen shows the kidnapping: Piet sneaks up on Johan with an open sack while
  Sinterklaas looks on, then carries him off in the sack towards Spain ("HELP!"), as a two-frame
  pixel-art scene.
- The ending shows Anita and Johan on the terrace of a bos-café, toasting with a beer over a plate
  of bitterballen (a two-frame pixel-art scene on the final screen).
- The last stage's showdown takes place on the deck of Sinterklaas's steamboat (stoomboot), moored
  at the quay at the end of the beach. Sinterklaas throws pepernoten at Anita until Piet drops the
  last sack.
  Piet walks behind Sinterklaas there, so Anita has to jump over Sinterklaas to reach him
  (landing on his head bounces her over; he can't be stomped).
- The player is a non-gamer: the game must be forgiving, readable and never require pixel-perfect
  play on the main route.
- All player-facing text is Dutch.

## Platform and tech

- React + TypeScript + Vite; React owns menus, story/reward screens and HUD.
- **Kaplay** renders the platformer. Gameplay runs in the pure-TypeScript fixed-tick simulation
  (`src/game/sim.ts`, 120 Hz); Kaplay only draws, interpolating between ticks and snapping to whole
  pixels. Do not move gameplay back into Kaplay's physics.
- Works with keyboard (arrows/WASD, space) and touch buttons on phones; keyboard input must keep
  working when the canvas does not have focus.
- Sound: synthesised effects for actions (jumping, stomping, eating pepernoten (a crunchy nom nom; an optional recording
  `public/assets/audio/eat.mp3` replaces it), hits, water, rustpunten,
  Piet's sack, Sinterklaas's throws, the rescue) and the song "Hee goade mee" looping in the
  background from `public/assets/audio/Hee gaode mee.mp3` (supplied by the owner; without it the
  game runs silently apart from effects). A mute button in the top bar silences everything and
  is remembered.
- Smooth: steady 60 fps, no visible jitter, low CPU per frame (batched/culled static scenery).
- The top bar shows only the title and the mute button (no stamp counter; the owner asked for it
  to go).
- Progress is saved in localStorage and survives reloads; corrupt saves fall back safely.
- Dev-only tools (level switcher, `window.__hikeWorld`) must not ship in the production bundle.
- Published to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`; lint, tests
  and build must pass first. The build uses relative paths (`base: './'`), so every runtime asset
  URL must be built from `import.meta.env.BASE_URL`, never a leading `/`.

## Feel

- Jump feel: coyote time, jump buffer, variable jump height; taps are never lost.
- Water is clearly slower than land (swim speed well under half the run speed), floaty, with slow
  sinking; tapping/holding jump swims up, near the surface it leaps out.
- Hazards reset the hiker to the last rustpunt (checkpoint); no lives or game over.
- Jumping on a critter (crab, crow, bee, gull) defeats it with a bounce; touching it from the side
  hurts. Jellyfish, cacti and thrown pepernoten can't be stomped.
- Bumping into Piet or Sinterklaas from the side only pushes Anita back (with a hint), never
  resets her. There is a rustpunt right before the final showdown.

## Levels

- Every stage has its own mechanic and is introduced safely before it is combined with hazards:
  - Forest: vertical climb up tree branches, a treetop crossing on a moving plank, a bounce
    mushroom into the tallest tree past a bee, Piet at the treehouse.
  - Dunes: crumbling sand ledges over gaps, a cactus garden with a crumbling shortcut above it,
    and, after a rustpunt, a crumbling staircase up to Piet.
  - Heath: a pond crossed on two floating logs via an island, bees, a lift, a drifting ledge.
  - Hills: solid grassy hill steps, a lift, a moving plank, gulls, then down the far side and a
    bounce mushroom up the last cliff.
  - Beach (must not be boring): a crumbling pier end, buoys that bob by different amounts, a
    breakwater you must dive under, jellyfish, a boat ride, and the finale with Sinterklaas on the
    steamboat.
- Platform sections stay varied (each stage combines its own mechanic with ones met earlier) and
  difficulty rises gently from stage to stage; the forest is the easiest.
- Critical-path jumps stay within the measured jump with margin (`tests/unit/stages.test.ts`).
- Each stage has 6+ optional pepernoten with a counter; the reward screen says how many were
  eaten and the final screen gives the total (saved with the progress, so it survives reloads).
- The world must look grounded: ground-level ledges are solid land reaching down to the bottom of
  the level, and water is always held in by land (or the level edge) on both sides, never floating
  in the air (checked in `tests/unit/stages.test.ts`).
- Each stage feels alive: scattered plants along the ground and decorative ambient life (forest:
  falling leaves; dunes: blowing sand; heath: butterflies, clouds and sparkles on the pond; hills:
  clouds; beach: clouds and sparkles on the water). A title card ("Etappe N · name") shows when a stage starts.

## Art

- Pixel art in the Kenney Pixel Platformer style (CC0) plus custom sprites from
  `tools/make-sprites.py` in the same palette with a dark outline.
- The hiker (Anita) looks like the owner's mum: middle-aged, shoulder-length blonde hair, jean
  shorts, hiking boots, a small backpack. Johan (short shaven grey hair, blue shirt, jean shorts,
  hiking boots), Piet (with sack) and Sinterklaas (mitre, beard, crozier) are custom sprites.
- Sprites must fit their landscape (no rope-looking branches, no robot critters, no bricks for
  planks). Every asset's source and licence is recorded in `ASSETS.md`.

## Quality bar

- `npm run build`, `npm run lint` and `npm test` pass.
- New mechanics come with simulation tests; level changes keep the reachability test green.
- Code matches the surrounding style: small focused modules, comments that explain why.
