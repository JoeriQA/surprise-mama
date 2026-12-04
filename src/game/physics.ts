// Movement constants shared by the simulation (sim.ts) and the level reachability test.
export const TICK = 1 / 120;

export const RUN_SPEED = 145;
export const JUMP_SPEED = 300;
export const GRAVITY = 600;
// Fall cap: 420px/s moves 3.5px per tick, far less than a ledge's thickness.
export const MAX_FALL_SPEED = 420;

// Forgiveness: jump shortly after walking off a ledge, or shortly before landing.
export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER = 0.12;
// Releasing jump while rising cuts the jump short for small hops.
export const JUMP_CUT = 0.45;

// Mushrooms launch higher than a jump: about 184px instead of 75px.
export const BOUNCE_SPEED = 470;

// Swimming is deliberately slow and floaty: low gravity, heavy drag, gentle acceleration.
export const SWIM_SPEED = 55;
export const SWIM_ACCEL = 3; // fraction of the speed difference closed per second
export const SWIM_GRAVITY_SCALE = 0.18;
export const SWIM_DRAG = 1.6;
export const SWIM_STROKE = 140;
export const SWIM_MAX_RISE = 140;
export const SWIM_MAX_SINK = 45;
export const SWIM_STROKE_INTERVAL = 0.4;
// Landing in water loses most of the fall speed.
export const SPLASH_DAMPING = 0.35;
// Swimming starts once the feet are this far below the surface.
export const SWIM_DEPTH = 12;
// A stroke within this many px of the surface (measured at the feet) leaps out instead.
export const SWIM_LEAP_DEPTH = 30;

// Crumbling ledges fall this long after being stepped on, and come back later.
export const CRUMBLE_DELAY = 0.55;
export const CRUMBLE_RESPAWN = 2.5;

export const INVULNERABLE_TIME = 1.1;

// Jumping on a critter (or Piet) bounces the hiker up; holding jump bounces as high as a jump.
export const STOMP_BOUNCE = 220;
// Bumping into Piet or Sinterklaas from the side pushes the hiker back instead of hurting her.
export const KNOCKBACK_SPEED = 150;
export const KNOCKBACK_HOP = 140;
export const KNOCKBACK_TIME = 0.2;

// Piet walks back and forth on the last platform; once jumped on he is dizzy, then runs off.
export const PIET_SPEED = 28;
export const PIET_DIZZY_TIME = 1.2;
export const PIET_RUN_SPEED = 110;

// Sinterklaas stands this far along the last platform with Piet behind him, and lobs pepernoten
// at the hiker (on either side of him) while she is within range. The range keeps the rustpunt
// before the finale just out of reach.
export const SINT_OFFSET = 120;
export const SINT_RANGE = 210;
export const SINT_THROW_INTERVAL = 1.7;
export const SINT_FIRST_THROW = 0.9;
export const PEPERNOOT_GRAVITY = 420;

export const TILE = 18;
export const BOUNCER_WIDTH = 2 * TILE;
export const HIKER_HALF_WIDTH = 6;
export const HIKER_HEIGHT = 20;

/** Peak height of a launch at `speed` under full gravity. */
export function launchHeight(speed: number) {
  return (speed * speed) / (2 * GRAVITY);
}

/**
 * Horizontal distance covered by a launch at `speed` that lands `climb` px higher
 * (negative climb = lower). Returns 0 when the height is out of reach.
 */
export function launchReach(speed: number, climb: number) {
  const discriminant = speed * speed - 2 * GRAVITY * climb;
  if (discriminant < 0) return 0;
  return (RUN_SPEED * (speed + Math.sqrt(discriminant))) / GRAVITY;
}
