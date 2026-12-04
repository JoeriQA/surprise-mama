export type LandscapeId = "forest" | "dunes" | "heath" | "hills" | "beach";

/**
 * How a one-way platform is drawn: themed ground, a tree branch, leafy treetop, wooden planks,
 * a floating log, a buoy (36px wide), a boat, or the deck of Sinterklaas's steamboat (drawn as
 * the whole ship; combine with `ground` so its hull is solid down to the seabed).
 */
export type PlatformStyle =
  | "ledge"
  | "branch"
  | "canopy"
  | "plank"
  | "log"
  | "buoy"
  | "boat"
  | "deck";

export interface PlatformContent {
  x: number;
  /** Top surface (where the hiker stands). */
  y: number;
  width: number;
  style?: PlatformStyle;
  /** Falls shortly after being stepped on, then comes back. */
  crumble?: boolean;
  /** Solid land: earth fills the space below it down to the bottom of the level. */
  ground?: boolean;
}

/** A one-way platform that moves back and forth between (x, y) and (x + dx, y + dy). */
export interface MoverContent {
  x: number;
  y: number;
  width: number;
  dx: number;
  dy: number;
  speed: number;
  style?: PlatformStyle;
}

/** Hazards that fly or drift back and forth between (x, y) and (x + dx, y + dy). */
export interface DrifterContent {
  kind: "jellyfish" | "bee" | "bird";
  x: number;
  y: number;
  dx: number;
  dy: number;
  speed: number;
}

export interface LevelContent {
  width: number;
  height: number;
  /** Start position on platform 0. */
  startX: number;
  /** Platform indices with a rustpunt flag; the first should be 0 (the start). */
  checkpoints: number[];
  platforms: PlatformContent[];
  /** Animals that patrol along a platform. */
  enemies: {
    platformIndex: number;
    offset: number;
    patrol: number;
    speed: number;
    kind: "bee" | "crab" | "crow";
  }[];
  movers?: MoverContent[];
  drifters?: DrifterContent[];
  /** Solid terrain blocks: walkable on top, blocking from the sides and below. */
  rocks?: {
    x: number;
    y: number;
    width: number;
    height: number;
    /** Earth with the landscape's grass or sand on top (default), or a grey stone wall. */
    style?: "earth" | "stone";
  }[];
  /** Spikes standing on a surface at height `y`. */
  spikes?: { x: number; y: number; width: number }[];
  /** Decorative tree trunks drawn from `top` down to `bottom` (behind platforms). */
  trees?: { x: number; top: number; bottom: number }[];
  /** Bouncy mushrooms: `y` is the cap's top surface; the stem reaches the platform below. */
  bouncers?: { x: number; y: number }[];
  /** Swimmable water from `surface` down to a sandy seabed at the bottom of the level. */
  water?: { x: number; width: number; surface: number }[];
  /** Pepernoten to collect (optional, just for fun). */
  treats?: { x: number; y: number }[];
  /** Sinterklaas stands at the end of the goal platform and throws pepernoten (final stage). */
  sint?: boolean;
}

export interface StageContent {
  id: string;
  landscape: LandscapeId;
  name: string;
  subtitle: string;
  level: LevelContent;
  /** Shown when Piet drops his sack at the end of the stage. */
  rewardTitle: string;
  rewardText: string;
  stampName: string;
}

export interface GameContent {
  title: string;
  intro: string;
  stage: StageContent;
  stages: StageContent[];
  finalTitle: string;
  finalText: string;
}
