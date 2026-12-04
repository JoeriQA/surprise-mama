// Kaplay renderer for a hike stage. All gameplay lives in the fixed-tick simulation (sim.ts);
// this file loads sprites, draws the world at interpolated, pixel-snapped positions and turns
// simulation events into effects and UI callbacks.
import kaplay from "kaplay";
import type { ColorComp, GameObj, KAPLAYCtx, SpriteComp } from "kaplay";
import { playSfx, type Sfx } from "./audio";
import { BOUNCER_WIDTH, TICK, TILE } from "./physics";
import {
  drifterPosition,
  enemyPosition,
  moverPosition,
  World,
  type SimEvent,
  type Surface,
} from "./sim";
import type { LandscapeId, PlatformStyle, StageContent } from "./types";

export type Control = "left" | "right" | "jump";
export type HikeEvent =
  | "checkpoint"
  | "hit"
  | "fell"
  | "swim"
  | "bump"
  | "bumpSint"
  | "sack";

export interface HikeCallbacks {
  onEvent: (event: HikeEvent) => void;
  onTreats: (collected: number, total: number) => void;
}

export interface Hike {
  setEnabled: (enabled: boolean) => void;
  setControl: (control: Control, active: boolean) => void;
  destroy: () => void;
}

export const WIDTH = 400;
export const HEIGHT = 225;

const CAMERA_LOOK_AHEAD = 30;
const CAMERA_FOLLOW_X = 10;
const CAMERA_FOLLOW_Y = 6;
// The camera only re-centres vertically on landing, unless the hiker strays this far.
const CAMERA_VERTICAL_SLACK = 60;
const BACKDROP_TILE = 48; // Kenney backgrounds are 24px, drawn at 2x
// Where the horizon sits on screen when the camera is at the bottom of the level.
const HORIZON_SCREEN_Y = 55;
const PARALLAX = 0.5;

// Frame numbers in the Kenney Pixel Platformer sheet (public/assets/kenney/tiles.png).
const GRASS_LEDGE = [1, 2, 3];
const SAND_LEDGE = [41, 42, 43];
const GRASS_TOP = [21, 22, 23];
const SAND_TOP = [61, 62, 63];
const EARTH = [121, 122, 123];
const EARTH_BOTTOM = [141, 142, 143];
const POST = 89;
const WATER_SURFACE = [33, 53];
const WATER = 73;
const SEABED = 62;
const FLAG_POLE = 131;
const FLAG = 111;
const START_SIGN = 88;
const PIET_SIGN = 86;
// Row of the deck in public/assets/sprites/steamboat.png (STEAMBOAT_DECK in make-sprites.py), and
// how far the bow sticks out left of the walkable deck so it meets the quay.
const STEAMBOAT_DECK_ROW = 70;
const STEAMBOAT_BOW = 10;
// Where the chimney top is in the steamboat image, for the smoke.
const STEAMBOAT_CHIMNEY = { x: 184, y: 0 };

// Frame numbers in our own props sheet (public/assets/sprites/props.png, tools/make-sprites.py).
const PROPS = {
  branch: [0, 1, 2], // stub, middle, leafy tip
  canopyTop: [3, 4, 5],
  canopyBottom: [6, 7, 8],
  plank: [9, 10, 11],
  log: [12, 13, 14],
  buoy: [15, 16],
  boat: [17, 18, 19],
  stone: [
    [20, 21, 22],
    [23, 24, 25],
    [26, 27, 28],
  ],
  trunk: 29,
  trunkRoots: 30,
  mushroom: [31, 32],
  cactus: 33,
  heather: 34,
  beachGrass: 35,
  shell: 36,
};

type Sheet = "tiles" | "props";
type Decor = { sheet: Sheet; frame: number };
const kenney = (frame: number): Decor => ({ sheet: "tiles", frame });
const prop = (frame: number): Decor => ({ sheet: "props", frame });

interface Theme {
  sky: string;
  ground: string;
  horizon: number[];
  tint?: string;
  ledge: number[];
  terrain: number[];
  /** One larger decoration on wide ledges. */
  decor: Decor[];
  /** Small plants scattered along ledges. */
  scatter: Decor[];
  /** Decorative life drawn over the scene. */
  ambience: Ambience[];
}

type Ambience = "clouds" | "leaves" | "sand" | "butterflies" | "sparkles";

const THEMES: Record<LandscapeId, Theme> = {
  forest: {
    sky: "#7ff0a5",
    ground: "#2eb082",
    horizon: [15, 14],
    ledge: GRASS_LEDGE,
    terrain: GRASS_TOP,
    decor: [kenney(126), kenney(124), kenney(126)],
    scatter: [kenney(124), kenney(125), kenney(128)],
    ambience: ["leaves"],
  },
  dunes: {
    sky: "#fbc97b",
    ground: "#cb815e",
    horizon: [12, 13, 12],
    ledge: SAND_LEDGE,
    terrain: SAND_TOP,
    decor: [kenney(127), prop(PROPS.beachGrass)],
    scatter: [prop(PROPS.beachGrass), kenney(124)],
    ambience: ["sand"],
  },
  heath: {
    sky: "#dff6f5",
    ground: "#c2e3e8",
    horizon: [8, 10],
    tint: "#d8b4ec",
    ledge: GRASS_LEDGE,
    terrain: GRASS_TOP,
    decor: [prop(PROPS.heather), kenney(125), prop(PROPS.heather)],
    scatter: [prop(PROPS.heather), kenney(124), prop(PROPS.heather), kenney(128)],
    ambience: ["clouds", "butterflies", "sparkles"],
  },
  hills: {
    sky: "#dff6f5",
    ground: "#c2e3e8",
    horizon: [9, 11, 10],
    ledge: GRASS_LEDGE,
    terrain: GRASS_TOP,
    decor: [kenney(126), kenney(124)],
    scatter: [kenney(124), kenney(125)],
    ambience: ["clouds"],
  },
  beach: {
    sky: "#dff6f5",
    ground: "#c2e3e8",
    horizon: [8, 10],
    ledge: SAND_LEDGE,
    terrain: SAND_TOP,
    decor: [prop(PROPS.beachGrass), prop(PROPS.shell)],
    scatter: [prop(PROPS.shell), prop(PROPS.beachGrass)],
    ambience: ["clouds", "sparkles"],
  },
};

// Frames in our critters sheet (public/assets/sprites/critters.png).
const CRITTER_ANIMS = {
  bee: { from: 0, to: 1, loop: true, speed: 12 },
  crab: { from: 2, to: 3, loop: true, speed: 4 },
  crow: { from: 4, to: 5, loop: true, speed: 5 },
};

// Which sound each simulation event makes (see audio.ts); events without one are silent.
const SOUND_FOR: Partial<Record<SimEvent["type"], Sfx>> = {
  jump: "jump",
  leap: "jump",
  bounce: "bounce",
  land: "land",
  stomp: "stomp",
  hop: "bounce",
  treat: "treat",
  hit: "hit",
  fell: "hit",
  splash: "splash",
  stroke: "stroke",
  checkpoint: "checkpoint",
  bump: "bump",
  sack: "sack",
  throw: "throw",
  crumb: "crumb",
};

/** A tile drawn by a batched layer instead of its own game object. */
interface Tile {
  frame: number;
  x: number;
  y: number;
  sheet?: Sheet;
  flipX?: boolean;
  opacity?: number;
}

export function skyColor(landscape: LandscapeId) {
  return THEMES[landscape].sky;
}

/** [left cap, middle, right cap] across a width; middles overlap when it isn't a multiple of 18. */
function tileRow(
  frames: number[],
  x: number,
  width: number,
  y: number,
  sheet: Sheet = "tiles",
  flipX = false,
): Tile[] {
  const [left, middle, right] = flipX ? [...frames].reverse() : frames;
  const end = x + width;
  const tiles: Tile[] = [{ frame: left, x, y, sheet, flipX }];
  for (let tx = x + TILE; tx < end - TILE; tx += TILE)
    tiles.push({ frame: middle, x: Math.min(tx, end - 2 * TILE), y, sheet, flipX });
  tiles.push({ frame: right, x: end - TILE, y, sheet, flipX });
  return tiles;
}

/**
 * Tiles for a platform whose standing surface is at `y`. Branches grow away from their trunk:
 * `tipLeft` puts the leafy tip on the left for branches on the left side of a tree, and
 * `attached` replaces the cut stub with bark because the branch grows out of a trunk.
 */
function platformTiles(
  style: PlatformStyle,
  theme: Theme,
  x: number,
  y: number,
  width: number,
  tipLeft = false,
  attached = false,
): Tile[] {
  switch (style) {
    case "branch": {
      const [stub, middle, tip] = PROPS.branch;
      const frames = [attached ? middle : stub, middle, tip];
      return tileRow(frames, x, width, y - 6, "props", tipLeft);
    }
    case "canopy":
      return [
        ...tileRow(PROPS.canopyTop, x, width, y - 1, "props"),
        ...tileRow(PROPS.canopyBottom, x, width, y + TILE - 1, "props"),
      ];
    case "plank":
      return tileRow(PROPS.plank, x, width, y - 1, "props");
    case "log":
      return tileRow(PROPS.log, x, width, y - 1, "props");
    case "boat":
      return tileRow(PROPS.boat, x, width, y - 1, "props");
    case "deck":
      return []; // the steamboat is drawn as one image
    case "buoy":
      return PROPS.buoy.map((frame, i) => ({
        frame,
        x: x + Math.round(width / 2) - TILE + i * TILE,
        y: y - 1,
        sheet: "props" as const,
      }));
    default:
      return tileRow(theme.ledge, x, width, y);
  }
}

/** Draws many static tiles from one game object, skipping those outside the camera view. */
function addTileLayer(
  k: KAPLAYCtx,
  z: number,
  tiles: Tile[],
  view: () => { left: number; top: number },
) {
  return k.add([
    k.z(z),
    {
      id: "tileLayer",
      draw() {
        const { left, top } = view();
        for (const tile of tiles) {
          if (
            tile.x > left + WIDTH ||
            tile.x + TILE < left ||
            tile.y > top + HEIGHT ||
            tile.y + TILE < top
          )
            continue;
          k.drawSprite({
            sprite: tile.sheet ?? "tiles",
            frame: tile.frame,
            pos: k.vec2(tile.x, tile.y),
            flipX: tile.flipX,
            opacity: tile.opacity ?? 1,
          });
        }
      },
    },
  ]);
}

export function startHike(
  canvas: HTMLCanvasElement,
  stage: StageContent,
  callbacks: HikeCallbacks,
): Hike {
  const theme = THEMES[stage.landscape];
  const { level } = stage;
  const world = new World(level);
  if (import.meta.env.DEV)
    (window as unknown as { __hikeWorld?: World }).__hikeWorld = world;

  const k = kaplay({
    canvas,
    width: WIDTH,
    height: HEIGHT,
    background: theme.sky,
    global: false,
    crisp: true,
    debug: false,
    focus: false,
    loadingScreen: false,
    touchToMouse: false,
    pixelDensity: 1,
  });

  const asset = (path: string) => `${import.meta.env.BASE_URL}assets/${path}`;
  k.loadSprite("tiles", asset("kenney/tiles.png"), {
    sliceX: 20,
    sliceY: 9,
    anims: { flag: { from: FLAG, to: FLAG + 1, loop: true, speed: 4 } },
  });
  k.loadSprite("backgrounds", asset("kenney/backgrounds.png"), {
    sliceX: 8,
    sliceY: 3,
  });
  k.loadSprite("props", asset("sprites/props.png"), { sliceX: 8, sliceY: 5 });
  k.loadSprite("critters", asset("sprites/critters.png"), {
    sliceX: 6,
    anims: CRITTER_ANIMS,
  });
  k.loadSprite("hiker", asset("sprites/hiker.png"), { sliceX: 3 });
  // Piet frames: idle, wave, walk, dizzy. Sack frames: closed, open. Johan: idle, cheer.
  k.loadSprite("piet", asset("sprites/piet.png"), { sliceX: 4 });
  k.loadSprite("sack", asset("sprites/sack.png"), { sliceX: 2 });
  k.loadSprite("johan", asset("sprites/johan.png"), { sliceX: 2 });
  k.loadSprite("sint", asset("sprites/sint.png"), { sliceX: 2 });
  k.loadSprite("jellyfish", asset("sprites/jellyfish.png"), {
    sliceX: 2,
    anims: { drift: { from: 0, to: 1, loop: true, speed: 3 } },
  });
  k.loadSprite("bird", asset("sprites/bird.png"), {
    sliceX: 2,
    anims: { fly: { from: 0, to: 1, loop: true, speed: 6 } },
  });
  k.loadSprite("pepernoot", asset("sprites/pepernoot.png"));
  k.loadSprite("steamboat", asset("sprites/steamboat.png"));

  const controls = new Set<Control>();
  // A tap shorter than a frame still counts: the press is latched until the next tick reads it.
  let jumpLatch = false;
  let enabled = true;

  k.onLoad(() => {
    const tint = k.Color.fromHex(theme.tint ?? "#ffffff");
    const outline = k.Color.fromHex("#434a5f");
    const unlit = k.Color.fromHex("#9a9aa6");
    k.setBackground(k.Color.fromHex(theme.sky).mult(tint));

    let camera = k.vec2(0, 0);
    const view = () => ({
      left: Math.round(camera.x) - WIDTH / 2,
      top: Math.round(camera.y) - HEIGHT / 2,
    });
    const onSurface = (
      frame: number,
      x: number,
      surface: number,
      sheet: Sheet = "tiles",
    ): Tile => ({ frame, x, y: surface + 1 - TILE, sheet });

    function puff(x: number, y: number, color = k.WHITE, count = 5, rise = -1) {
      for (let i = 0; i < count; i++) {
        k.add([
          k.rect(2, 2),
          k.pos(x + k.rand(-8, 8), y),
          k.color(color),
          k.opacity(1),
          k.z(6),
          k.move(k.vec2(k.rand(-1, 1), rise).unit(), k.rand(30, 70)),
          k.lifespan(0.35, { fade: 0.25 }),
        ]);
      }
    }

    // Backdrop: a strip of Kenney horizon tiles over a ground fill, scrolled with parallax.
    const backdrop = k.add([k.pos(0, 0), k.z(-10)]);
    const backdropTiles = Math.ceil(
      ((level.width - WIDTH) * PARALLAX + WIDTH) / BACKDROP_TILE + 1,
    );
    for (let i = 0; i < backdropTiles; i++) {
      backdrop.add([
        k.sprite("backgrounds", {
          frame: theme.horizon[i % theme.horizon.length],
        }),
        k.pos(i * BACKDROP_TILE, 0),
        k.scale(2),
        k.color(tint),
      ]);
    }
    backdrop.add([
      k.rect(backdropTiles * BACKDROP_TILE, level.height + HEIGHT),
      k.pos(0, BACKDROP_TILE),
      k.color(k.Color.fromHex(theme.ground).mult(tint)),
    ]);

    // Static scenery, batched into layers: behind (decor), ground (platforms) and water in front.
    const back: Tile[] = [];
    const ground: Tile[] = [];
    const front: Tile[] = [];
    const pools = level.water ?? [];
    const overWater = (x: number) =>
      pools.some((pool) => x >= pool.x && x <= pool.x + pool.width);

    const trees = level.trees ?? [];
    for (const tree of trees) {
      // Trees standing on a ledge end on its grass, so the root flare is visible.
      const centre = tree.x + TILE / 2;
      const footing = level.platforms
        .filter(
          (p) =>
            (p.style ?? "ledge") === "ledge" &&
            centre >= p.x &&
            centre <= p.x + p.width &&
            p.y > tree.top + 2 * TILE &&
            p.y < tree.bottom,
        )
        .sort((a, b) => a.y - b.y)[0];
      const bottom = footing ? footing.y + 1 : tree.bottom;
      for (let y = tree.top; y < bottom - TILE; y += TILE)
        back.push({
          frame: PROPS.trunk,
          x: tree.x,
          y: Math.min(y, bottom - 2 * TILE),
          sheet: "props",
        });
      back.push({ frame: PROPS.trunkRoots, x: tree.x, y: bottom - TILE, sheet: "props" });
    }
    // Trunk bark spans columns 4-13 of the trunk tile.
    const TRUNK_LEFT = 4;
    const TRUNK_RIGHT = 14;
    // Branches in the level data reach their trunk; only draw a few px past the standing area,
    // so nothing looks walkable that isn't.
    const BRANCH_REACH = 4;
    /**
     * Where a branch is drawn: it grows out of the nearest trunk at its height (so the visual
     * reaches the bark even if the standing surface stops short), with the leafy tip away from it.
     */
    const branchShape = (p: { x: number; y: number; width: number }) => {
      const centre = p.x + p.width / 2;
      const tree = trees
        .filter((t) => p.y >= t.top && p.y <= t.bottom)
        .sort(
          (a, b) =>
            Math.abs(a.x + TILE / 2 - centre) - Math.abs(b.x + TILE / 2 - centre),
        )[0];
      if (!tree) return { x: p.x, width: p.width, tipLeft: false, attached: false };
      const tipLeft = tree.x + TILE / 2 > centre;
      // Overlap the bark by 2px so the branch visibly grows out of it.
      const start = tipLeft ? p.x : Math.min(p.x, tree.x + TRUNK_RIGHT - 2);
      const end = tipLeft ? Math.max(p.x + p.width, tree.x + TRUNK_LEFT + 2) : p.x + p.width;
      const attached = end - start - p.width <= BRANCH_REACH;
      return attached
        ? { x: start, width: end - start, tipLeft, attached }
        : { x: p.x, width: p.width, tipLeft, attached };
    };
    for (const [index, p] of level.platforms.entries()) {
      const style = p.style ?? "ledge";
      if (style === "branch") {
        const shape = branchShape(p);
        ground.push(
          ...platformTiles(style, theme, shape.x, p.y, shape.width, shape.tipLeft, shape.attached),
        );
      } else if (style === "deck") {
        // Sinterklaas's steamboat, moored with its bow against the quay; the water in front of it
        // covers the hull below the waterline.
        k.add([
          k.sprite("steamboat"),
          k.pos(p.x - STEAMBOAT_BOW, p.y - STEAMBOAT_DECK_ROW),
          k.z(0.9),
        ]);
        const chimney = {
          x: p.x - STEAMBOAT_BOW + STEAMBOAT_CHIMNEY.x,
          y: p.y - STEAMBOAT_DECK_ROW + STEAMBOAT_CHIMNEY.y,
        };
        k.add([
          k.z(0.8),
          {
            id: "steamboatSmoke",
            draw() {
              // Puffs rising from the chimney and drifting back, growing and fading.
              for (let i = 0; i < 5; i++) {
                const phase = (renderTime * 0.45 + i / 5) % 1;
                k.drawCircle({
                  pos: k.vec2(
                    Math.round(chimney.x + phase * 16 + Math.sin(renderTime * 2 + i) * 2),
                    Math.round(chimney.y - 4 - phase * 46),
                  ),
                  radius: Math.round(3 + phase * 6),
                  color: k.Color.fromHex("#dce1e7"),
                  opacity: 0.8 * (1 - phase),
                });
              }
            },
          },
        ]);
      } else if (p.ground) {
        // Land: the landscape's grass or sand on top, earth below it to the bottom of the level.
        ground.push(...tileRow(theme.terrain, p.x, p.width, p.y));
        for (let y = p.y + TILE; y < level.height; y += TILE)
          ground.push(...tileRow(EARTH, p.x, p.width, y));
      } else if (!p.crumble) ground.push(...platformTiles(style, theme, p.x, p.y, p.width));
      if (style === "plank") {
        for (const postX of [p.x + 4, p.x + p.width - TILE - 4]) {
          if (!overWater(postX + TILE / 2)) continue;
          for (let y = p.y + 10; y < level.height; y += TILE)
            back.push({ frame: POST, x: postX, y });
        }
      }
      const isGoal = index === level.platforms.length - 1;
      if (style === "ledge" && !p.crumble && index > 0 && !isGoal && p.width >= 90) {
        const decor = theme.decor[index % theme.decor.length];
        back.push(onSurface(decor.frame, p.x + Math.round(p.width * 0.3), p.y, decor.sheet));
      }
      // Small plants scattered along ledges, kept clear of the big decoration, rustpunt flags,
      // the start sign and anything you need to see clearly (cacti, mushrooms, tree roots).
      if (style === "ledge" && !p.crumble && !isGoal) {
        const flagX = level.checkpoints.includes(index) ? p.x + 12 : -Infinity;
        const bigX = index > 0 && p.width >= 90 ? p.x + Math.round(p.width * 0.3) : -Infinity;
        const keepClear = [
          ...(level.spikes ?? []).map((s) => [s.x - 24, s.x + s.width + 24]),
          ...(level.bouncers ?? []).map((b) => [b.x - 24, b.x + BOUNCER_WIDTH + 24]),
          ...trees.map((t) => [t.x - 24, t.x + TILE + 24]),
        ];
        for (let x = p.x + 24, n = 0; x < p.x + p.width - 30; x += 52, n++) {
          if (Math.abs(x - flagX) < 30 || Math.abs(x - bigX) < 30 || x < 40) continue;
          if (keepClear.some(([from, to]) => x + TILE > from && x < to)) continue;
          const item = theme.scatter[(index * 7 + n * 3) % theme.scatter.length];
          if ((index + n) % 3 !== 2) back.push(onSurface(item.frame, x, p.y, item.sheet));
        }
      }
    }
    for (const rock of level.rocks ?? []) {
      const bottom = rock.y + rock.height;
      const rows: number[] = [];
      for (let y = rock.y; y < bottom; y += TILE) rows.push(Math.min(y, bottom - TILE));
      rows.forEach((y, row) => {
        if (rock.style === "stone") {
          // Pick top/middle/bottom stone rows so the wall gets a dark border all round.
          const band = row === 0 ? 0 : row === rows.length - 1 ? 2 : 1;
          ground.push(...tileRow(PROPS.stone[band], rock.x, rock.width, y, "props"));
        } else {
          const frames = row === 0 ? theme.terrain : row === rows.length - 1 ? EARTH_BOTTOM : EARTH;
          ground.push(...tileRow(frames, rock.x, rock.width, y));
        }
      });
    }
    // Spiky cacti: one per tile of spike width.
    for (const spike of level.spikes ?? []) {
      for (let x = spike.x; x < spike.x + spike.width; x += TILE)
        ground.push(
          onSurface(PROPS.cactus, Math.min(x, spike.x + spike.width - TILE), spike.y, "props"),
        );
    }
    back.push(onSurface(START_SIGN, 4, level.platforms[0].y));
    for (const pool of pools) {
      for (let tx = pool.x; tx < pool.x + pool.width; tx += TILE) {
        const x = Math.min(tx, pool.x + pool.width - TILE);
        back.push({ frame: SEABED, x, y: level.height - TILE });
        for (let y = pool.surface + TILE - 3; y < level.height; y += TILE)
          front.push({ frame: WATER, x, y, opacity: 0.7 });
      }
    }
    addTileLayer(k, 0.2, back, view);
    addTileLayer(k, 1, ground, view);
    addTileLayer(k, 5, front, view);

    // Animated water surface.
    k.add([
      k.z(5),
      {
        id: "waves",
        draw() {
          const { left } = view();
          const phase = Math.floor(world.time * 2.5);
          for (const pool of pools) {
            for (let tx = pool.x, i = 0; tx < pool.x + pool.width; tx += TILE, i++) {
              const x = Math.min(tx, pool.x + pool.width - TILE);
              if (x > left + WIDTH || x + TILE < left) continue;
              k.drawSprite({
                sprite: "tiles",
                frame: WATER_SURFACE[(phase + i) % 2],
                pos: k.vec2(x, pool.surface - 3),
                opacity: 0.8,
              });
            }
          }
        },
      },
    ]);

    // Moving and crumbling platforms are drawn each frame at their current position.
    const crumbling = world.surfaces.filter((s) => s.crumble);
    // Crumbling ledges are drawn slightly paler so they read as fragile.
    const crumbleShade = k.rgb(235, 210, 190);
    let renderTime = 0;
    function drawTiles(tiles: Tile[], dx: number, dy: number, opacity = 1, color = k.WHITE) {
      for (const tile of tiles)
        k.drawSprite({
          sprite: tile.sheet ?? "tiles",
          frame: tile.frame,
          pos: k.vec2(tile.x + dx, tile.y + dy),
          flipX: tile.flipX,
          opacity,
          color,
        });
    }
    const rope = k.Color.fromHex("#6f3e43");
    function drawCrumbling(s: Surface) {
      const p = level.platforms[s.index];
      const tiles = platformTiles(p.style ?? "ledge", theme, p.x, p.y, p.width);
      if (s.active) {
        const shake = s.crumbleAt !== null ? Math.round(Math.sin(renderTime * 70)) : 0;
        drawTiles(tiles, shake, 0, 1, crumbleShade);
      } else if (s.fellAt !== null) {
        const since = renderTime - s.fellAt;
        if (since < 0.6)
          drawTiles(tiles, 0, Math.round(since * since * 400), 1 - since / 0.6, crumbleShade);
      }
    }
    k.add([
      k.z(1),
      {
        id: "dynamicPlatforms",
        draw() {
          for (const mover of level.movers ?? []) {
            const p = moverPosition(mover, renderTime);
            const x = Math.round(p.x);
            const y = Math.round(p.y);
            // Lifts (moving straight up and down) hang from two ropes.
            if (mover.dx === 0 && Math.abs(mover.dy) > 20) {
              const top = view().top;
              for (const ropeX of [x + 3, x + mover.width - 4])
                k.drawRect({ pos: k.vec2(ropeX, top), width: 1, height: y - top, color: rope });
            }
            const tiles = platformTiles(mover.style ?? "plank", theme, 0, 0, mover.width);
            drawTiles(tiles, x, y);
          }
          crumbling.forEach(drawCrumbling);
        },
      },
    ]);

    // Ambient life: purely decorative, computed from the clock and camera each frame (no state),
    // wrapping around the view so there is always some on screen.
    const hash = (i: number, salt: number) => {
      const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const wrap = (value: number, size: number) => ((value % size) + size) % size;
    const ambienceColor = (hex: string, opacity = 1) => ({
      color: k.Color.fromHex(hex).mult(tint),
      opacity,
    });
    // Islands and walls standing in the water: no sparkles on top of those.
    const solidOverWater = [
      ...level.platforms.filter((p) => p.ground),
      ...(level.rocks ?? []),
    ];
    const AMBIENCE: Record<Ambience, { z: number; draw: (left: number, top: number) => void }> = {
      // Big soft clouds drifting slowly across the sky, far away (little parallax).
      clouds: {
        z: -9,
        draw(left, top) {
          for (let i = 0; i < 5; i++) {
            const x = left + wrap(hash(i, 1) * 600 + renderTime * (4 + i) - left * 0.3, WIDTH + 160) - 80;
            const y = top + 14 + hash(i, 2) * 60;
            const size = 10 + hash(i, 3) * 8;
            for (const [dx, dy, r] of [[0, 0, 1], [size, 3, 0.8], [-size, 4, 0.7], [size * 0.4, -size * 0.4, 0.75]])
              k.drawCircle({
                pos: k.vec2(Math.round(x + dx), Math.round(y + dy)),
                radius: Math.round(size * r),
                ...ambienceColor("#ffffff", 0.85),
              });
          }
        },
      },
      // Leaves tumbling down through the trees.
      leaves: {
        z: 6,
        draw(left, top) {
          const colors = ["#5ad28c", "#34995e", "#f4b41b", "#cb815e"];
          for (let i = 0; i < 16; i++) {
            const sway = Math.sin(renderTime * 1.6 + i) * 10;
            const x = left + wrap(hash(i, 1) * 500 + renderTime * 9 + sway - left, WIDTH + 20) - 10;
            const y = top + wrap(hash(i, 2) * 400 + renderTime * (18 + hash(i, 3) * 10) - top, HEIGHT + 20) - 10;
            const flat = Math.floor(renderTime * 3 + i) % 2;
            k.drawRect({
              pos: k.vec2(Math.round(x), Math.round(y)),
              width: flat ? 4 : 3,
              height: flat ? 2 : 3,
              ...ambienceColor(colors[i % colors.length]),
            });
          }
        },
      },
      // Sand blown along by the wind.
      sand: {
        z: 6,
        draw(left, top) {
          for (let i = 0; i < 28; i++) {
            const x = left + wrap(hash(i, 1) * 600 + renderTime * (60 + hash(i, 4) * 50) - left, WIDTH + 20) - 10;
            const y = top + wrap(hash(i, 2) * 400 - top + Math.sin(renderTime * 3 + i) * 3, HEIGHT);
            k.drawRect({
              pos: k.vec2(Math.round(x), Math.round(y)),
              width: i % 3 ? 2 : 3,
              height: 1,
              ...ambienceColor(i % 2 ? "#fff6e2" : "#cb815e", 0.8),
            });
          }
        },
      },
      // Butterflies fluttering over the heather.
      butterflies: {
        z: 3.5,
        draw(left, top) {
          const colors = ["#ff9aba", "#ffffff", "#fee481", "#d08ad0"];
          for (let i = 0; i < 7; i++) {
            const x = left + wrap(hash(i, 1) * 600 + Math.sin(renderTime * 0.7 + i) * 40 + renderTime * 6 - left, WIDTH + 40) - 20;
            const y = top + 70 + hash(i, 2) * 120 + Math.sin(renderTime * 1.9 + i * 2) * 10;
            const open = Math.floor(renderTime * 10 + i) % 2;
            const wing = ambienceColor(colors[i % colors.length]);
            const body = ambienceColor("#434a5f");
            const px = Math.round(x);
            const py = Math.round(y);
            // Wings spread wide, or folded up above the body.
            if (open) {
              k.drawRect({ pos: k.vec2(px - 4, py - 2), width: 4, height: 3, ...wing });
              k.drawRect({ pos: k.vec2(px + 1, py - 2), width: 4, height: 3, ...wing });
              k.drawRect({ pos: k.vec2(px - 3, py + 1), width: 3, height: 2, ...wing });
              k.drawRect({ pos: k.vec2(px + 1, py + 1), width: 3, height: 2, ...wing });
            } else {
              k.drawRect({ pos: k.vec2(px - 2, py - 4), width: 2, height: 4, ...wing });
              k.drawRect({ pos: k.vec2(px + 1, py - 4), width: 2, height: 4, ...wing });
            }
            k.drawRect({ pos: k.vec2(px, py - 2), width: 1, height: 5, ...body });
          }
        },
      },
      // Sunlight glinting on the water.
      sparkles: {
        z: 5.5,
        draw(left) {
          for (const pool of level.water ?? []) {
            const count = Math.floor(pool.width / 30);
            for (let i = 0; i < count; i++) {
              const x = pool.x + hash(i, 5) * pool.width;
              if (x < left - 4 || x > left + WIDTH + 4) continue;
              if (solidOverWater.some((s) => x >= s.x - 2 && x <= s.x + s.width + 2)) continue;
              const glint = Math.sin(renderTime * 3 + i * 1.7);
              if (glint < 0.6) continue;
              const y = pool.surface + 3 + Math.round(hash(i, 6) * 8);
              const style = ambienceColor("#ffffff", 0.9);
              k.drawRect({ pos: k.vec2(Math.round(x), y), width: 1, height: 1, ...style });
              if (glint > 0.9) {
                k.drawRect({ pos: k.vec2(Math.round(x) - 1, y), width: 3, height: 1, ...style });
                k.drawRect({ pos: k.vec2(Math.round(x), y - 1), width: 1, height: 3, ...style });
              }
            }
          }
        },
      },
    };
    for (const kind of theme.ambience) {
      const layer = AMBIENCE[kind];
      k.add([
        k.z(layer.z),
        {
          id: `ambience-${kind}`,
          draw() {
            const { left, top } = view();
            layer.draw(left, top);
          },
        },
      ]);
    }

    // Mushrooms: a stem plus a cap that squashes on bounce.
    const caps: GameObj[] = [];
    for (const bouncer of level.bouncers ?? []) {
      const centre = bouncer.x + BOUNCER_WIDTH / 2;
      const below = level.platforms
        .filter((p) => centre >= p.x && centre <= p.x + p.width && p.y > bouncer.y)
        .sort((a, b) => a.y - b.y)[0];
      const stemTop = bouncer.y + 13; // just under the cap's rim
      k.add([
        k.rect(8, (below?.y ?? level.height) - stemTop + 2),
        k.pos(centre - 4, stemTop),
        k.color(k.Color.fromHex("#f6d6a8")),
        k.outline(1, outline),
        k.z(1.1),
      ]);
      const cap = k.add([k.pos(centre, bouncer.y + TILE), k.scale(1), k.z(1.2)]);
      cap.add([k.sprite("props", { frame: PROPS.mushroom[0] }), k.pos(-TILE, -TILE - 1)]);
      cap.add([k.sprite("props", { frame: PROPS.mushroom[1] }), k.pos(0, -TILE - 1)]);
      caps.push(cap);
    }

    const flags = level.checkpoints.map((index) => {
      const platform = level.platforms[index];
      const x = platform.x + 12;
      back.push(onSurface(FLAG_POLE, x - 3, platform.y));
      return k.add([
        k.sprite("tiles", { frame: FLAG }),
        k.pos(x - 3, platform.y + 1 - 2 * TILE),
        k.color(unlit),
        k.z(0.5),
      ]);
    });
    const light = (flag: GameObj<SpriteComp | ColorComp>) => {
      flag.color = k.WHITE;
      flag.play("flag");
    };
    if (world.reachedFlag >= 0) light(flags[world.reachedFlag]);

    const treats = (level.treats ?? []).map((treat) =>
      k.add([k.sprite("pepernoot"), k.pos(treat.x - 12, treat.y - 12), k.z(2)]),
    );
    const totalTreats = treats.length;
    let collectedTreats = 0;
    callbacks.onTreats(0, totalTreats);

    // The finale: Piet walking his round with the sack, and Sinterklaas on the last stage.
    const goal = world.goal;
    // A signpost marks Piet's ledge (not on the steamboat's deck).
    if (goal.style !== "deck") back.push(onSurface(PIET_SIGN, goal.x + 10, goal.y));
    const piet = k.add([k.sprite("piet"), k.pos(0, goal.y), k.anchor("bot"), k.z(4)]);
    const sack = k.add([k.sprite("sack"), k.pos(0, goal.y), k.anchor("bot"), k.z(4.1)]);
    const stars = k.add([
      k.pos(0, 0),
      k.z(5),
      {
        id: "dizzyStars",
        draw() {
          const yellow = k.Color.fromHex("#f4b41b");
          for (let i = 0; i < 3; i++) {
            const angle = renderTime * 6 + (i * Math.PI * 2) / 3;
            k.drawRect({
              pos: k.vec2(Math.round(Math.cos(angle) * 8), Math.round(Math.sin(angle) * 3)),
              width: 2,
              height: 2,
              color: yellow,
            });
          }
        },
      },
    ]);
    stars.hidden = true;
    const johan = k.add([k.sprite("johan"), k.pos(0, goal.y), k.anchor("bot"), k.z(4)]);
    johan.hidden = true;
    const sint =
      world.sintX === null
        ? null
        : k.add([
            k.sprite("sint"),
            k.pos(world.sintX, goal.y),
            k.anchor("bot"),
            k.z(3.9),
          ]);
    let sintThrewAt = -Infinity;

    const enemies = level.enemies.map((enemy) =>
      k.add([k.sprite("critters", { anim: enemy.kind }), k.pos(0, 0), k.z(3)]),
    );
    const drifters = (level.drifters ?? []).map((drifter) => {
      if (drifter.kind === "bee")
        return k.add([k.sprite("critters", { anim: "bee" }), k.pos(0, 0), k.z(3)]);
      if (drifter.kind === "bird")
        return k.add([k.sprite("bird", { anim: "fly" }), k.pos(0, 0), k.z(3)]);
      return k.add([k.sprite("jellyfish", { anim: "drift" }), k.pos(0, 0), k.z(3)]);
    });

    // Sinterklaas's pepernoten, spinning as they fly.
    k.add([
      k.z(5),
      {
        id: "projectiles",
        draw() {
          for (const p of world.projectiles)
            k.drawSprite({
              sprite: "pepernoot",
              pos: k.vec2(Math.round(p.x), Math.round(p.y)),
              anchor: "center",
              angle: (renderTime - p.thrownAt) * 540,
            });
        },
      },
    ]);

    const player = k.add([
      k.sprite("hiker"),
      k.pos(world.hiker.x, world.hiker.y),
      k.anchor("bot"),
      k.opacity(1),
      k.z(4),
    ]);

    const clampCamera = (x: number, y: number) =>
      k.vec2(
        k.clamp(x, WIDTH / 2, level.width - WIDTH / 2),
        k.clamp(y, HEIGHT / 2, level.height - HEIGHT / 2),
      );
    let cameraTargetY = world.hiker.y - 30;
    camera = clampCamera(world.hiker.x + CAMERA_LOOK_AHEAD, cameraTargetY);
    let snapCamera = false;

    let accumulator = 0;

    function handle(event: SimEvent) {
      const sound = SOUND_FOR[event.type];
      if (event.type === "sack" && level.sint) playSfx("rescue");
      else if (sound) playSfx(sound);
      switch (event.type) {
        case "land":
          puff(event.x, event.y - 1, k.Color.fromHex("#f7f4e7"), 4);
          break;
        case "splash":
        case "leap":
          puff(event.x, event.y, k.WHITE, event.type === "splash" ? 8 : 6);
          break;
        case "stroke":
          puff(event.x, event.y, k.Color.fromHex("#dff6f5"), 2, -3);
          break;
        case "bounce":
          caps[event.index ?? 0]?.use(k.scale(1.25, 0.6));
          break;
        case "treat": {
          puff(event.x, event.y, k.Color.fromHex("#f4b41b"), 6);
          treats[event.index ?? 0]?.destroy();
          collectedTreats += 1;
          callbacks.onTreats(collectedTreats, totalTreats);
          break;
        }
        case "checkpoint":
          light(flags[event.index ?? 0]);
          callbacks.onEvent("checkpoint");
          break;
        case "hit":
        case "fell":
          snapCamera = true;
          callbacks.onEvent(event.type);
          break;
        case "swim":
          callbacks.onEvent("swim");
          break;
        case "stomp": {
          // A defeated critter disappears in a puff of dust.
          const sprites = event.target === "enemy" ? enemies : drifters;
          sprites[event.index ?? 0]?.destroy();
          puff(event.x, event.y + 4, k.Color.fromHex("#f7f4e7"), 7);
          break;
        }
        case "bump":
          callbacks.onEvent(event.person === "sint" ? "bumpSint" : "bump");
          break;
        case "sack":
          puff(event.x, event.y - 20, k.Color.fromHex("#f4b41b"), 8);
          callbacks.onEvent("sack");
          break;
        case "throw":
          sintThrewAt = world.time;
          break;
        case "crumb":
          puff(event.x, event.y - 1, k.Color.fromHex("#cb815e"), 4);
          break;
      }
    }

    // Piet carries the sack on his back while walking; jumped on, he sits dizzy next to the
    // dropped sack, then runs off. On the last stage Johan climbs out of the sack.
    function drawFinale() {
      const now = world.pietPosition(renderTime);
      const x = Math.round(now.x);
      const ahead = world.pietPosition(renderTime + 0.05).x;
      piet.hidden = now.x > level.width + 16;
      if (now.state === "walking") {
        const facingLeft = ahead < now.x;
        piet.flipX = facingLeft;
        piet.frame = Math.floor(renderTime * 4) % 2 ? 2 : 0;
        sack.frame = 0;
        sack.pos = k.vec2(x + (facingLeft ? 9 : -9), goal.y - 6);
      } else {
        piet.flipX = false;
        // Dizzy after the stomp, then he runs off waving goodbye (walk and wave frames).
        piet.frame = now.state === "dizzy" ? 3 : Math.floor(renderTime * 8) % 2 ? 2 : 1;
        sack.frame = 1;
        sack.pos = k.vec2(Math.round(world.pietStompX) - 16, goal.y);
      }
      piet.pos = k.vec2(x, goal.y);
      stars.hidden = now.state !== "dizzy";
      stars.pos = k.vec2(x, goal.y - 25);

      const freed = world.pietStompedAt !== null && level.sint ? renderTime - world.pietStompedAt : -1;
      johan.hidden = freed < 0.5;
      if (!johan.hidden) {
        // Hop out of the sack, then cheer.
        const hop = Math.min(1, (freed - 0.5) / 0.5);
        const height = Math.round(Math.sin(hop * Math.PI) * 20);
        // He hops from the sack towards Sinterklaas, but not into him.
        const from = Math.round(world.pietStompX) - 16;
        const to = Math.max(from - 14, (world.sintX ?? -Infinity) + 18);
        johan.pos = k.vec2(Math.round(from + (to - from) * hop), goal.y - height);
        johan.frame = hop < 1 ? 0 : Math.floor(renderTime * 3) % 2;
      }
      if (sint) {
        // He turns to face Anita (the sprite faces right), wherever she is.
        sint.flipX = world.hiker.x < (world.sintX ?? 0);
        sint.frame = world.time - sintThrewAt < 0.3 ? 1 : 0;
      }
    }

    k.onUpdate(() => {
      const dt = Math.min(k.dt(), 0.1);
      if (enabled) {
        accumulator += dt;
        while (accumulator >= TICK) {
          const events = world.step({
            left: controls.has("left"),
            right: controls.has("right"),
            jump: controls.has("jump"),
            jumpPressed: jumpLatch,
          });
          jumpLatch = false;
          events.forEach(handle);
          accumulator -= TICK;
        }
      }

      // Interpolate between the last two ticks and snap to whole pixels.
      const alpha = accumulator / TICK;
      renderTime = world.time - (1 - alpha) * TICK;
      const h = world.hiker;
      const hx = world.previous.x + (h.x - world.previous.x) * alpha;
      const hy = world.previous.y + (h.y - world.previous.y) * alpha;
      player.pos = k.vec2(Math.round(hx), Math.round(hy));
      player.flipX = h.facing < 0;
      if (h.swimming) player.frame = Math.floor(renderTime * 4) % 2 ? 1 : 2;
      else if (!h.ground) player.frame = 2;
      else if (h.vx !== 0) player.frame = Math.floor(renderTime * 8) % 2;
      else player.frame = 0;
      player.opacity =
        renderTime < world.invulnerableUntil && Math.floor(renderTime * 12) % 2 ? 0.35 : 1;

      level.enemies.forEach((enemy, i) => {
        const p = enemyPosition(level, enemy, renderTime);
        enemies[i].pos = k.vec2(Math.round(p.x) - 12, Math.round(p.y) - 24);
        // Critters face right; flip them while they walk back left (crabs walk sideways).
        if (enemy.kind !== "crab")
          enemies[i].flipX = enemyPosition(level, enemy, renderTime + 0.05).x < p.x;
      });
      (level.drifters ?? []).forEach((drifter, i) => {
        const p = drifterPosition(drifter, renderTime);
        const sprite = drifters[i];
        sprite.pos = k.vec2(
          Math.round(p.x) - 12,
          Math.round(p.y) - (drifter.kind === "bird" ? 6 : 12),
        );
        if (drifter.kind !== "jellyfish")
          sprite.flipX = drifterPosition(drifter, renderTime + 0.05).x < p.x;
      });
      treats.forEach((treat, i) => {
        if (treat.exists())
          treat.pos.y =
            level.treats![i].y - 12 + Math.round(Math.sin(renderTime * 3 + i) * 1.5);
      });
      for (const cap of caps) {
        if (cap.scale.x === 1) continue;
        const scale = cap.scale.lerp(k.vec2(1, 1), 1 - Math.exp(-12 * dt));
        cap.scale = Math.abs(scale.y - 1) < 0.01 ? k.vec2(1, 1) : scale;
      }

      drawFinale();

      // Platformer camera: look ahead horizontally, re-centre vertically on landing.
      const strayed = Math.abs(hy - 30 - cameraTargetY) > CAMERA_VERTICAL_SLACK;
      if (h.ground || h.swimming || strayed) cameraTargetY = hy - 30;
      const target = clampCamera(hx + h.facing * CAMERA_LOOK_AHEAD, cameraTargetY);
      if (snapCamera) {
        camera = target;
        snapCamera = false;
      } else {
        camera = k.vec2(
          camera.x + (target.x - camera.x) * (1 - Math.exp(-CAMERA_FOLLOW_X * dt)),
          camera.y + (target.y - camera.y) * (1 - Math.exp(-CAMERA_FOLLOW_Y * dt)),
        );
      }
      const { left, top } = view();
      k.setCamPos(left + WIDTH / 2, top + HEIGHT / 2);
      // Distant hills move at half speed both ways: climbing high leaves the horizon below.
      const lowestTop = level.height - HEIGHT;
      backdrop.pos = k.vec2(
        Math.round(left * PARALLAX),
        Math.round(top + HORIZON_SCREEN_Y + (lowestTop - top) * PARALLAX),
      );
    });

    canvas.setAttribute("data-scene-ready", "true");
  });

  return {
    setEnabled(next) {
      enabled = next;
      if (!next) {
        controls.clear();
        jumpLatch = false;
      }
      // Pausing the root freezes animations and effects while overlays are open.
      k.getTreeRoot().paused = !next;
    },
    setControl(control, active) {
      if (active && !enabled) return;
      if (active) {
        if (control === "jump" && !controls.has("jump")) jumpLatch = true;
        controls.add(control);
      } else controls.delete(control);
    },
    destroy() {
      k.quit();
    },
  };
}
