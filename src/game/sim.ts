// The hike simulation: player physics, platforms, water, hazards and progress, stepped at a
// fixed 120 Hz tick. It has no Kaplay or DOM dependencies, so it can run in unit tests; the
// renderer (hike.ts) only reads its state and interpolates between ticks.
import {
  BOUNCE_SPEED,
  BOUNCER_WIDTH,
  COYOTE_TIME,
  CRUMBLE_DELAY,
  CRUMBLE_RESPAWN,
  GRAVITY,
  HIKER_HALF_WIDTH,
  HIKER_HEIGHT,
  INVULNERABLE_TIME,
  JUMP_BUFFER,
  JUMP_CUT,
  JUMP_SPEED,
  KNOCKBACK_HOP,
  KNOCKBACK_SPEED,
  KNOCKBACK_TIME,
  MAX_FALL_SPEED,
  PEPERNOOT_GRAVITY,
  PIET_DIZZY_TIME,
  PIET_RUN_SPEED,
  PIET_SPEED,
  RUN_SPEED,
  SINT_FIRST_THROW,
  SINT_OFFSET,
  SINT_RANGE,
  SINT_THROW_INTERVAL,
  SPLASH_DAMPING,
  STOMP_BOUNCE,
  SWIM_ACCEL,
  SWIM_DEPTH,
  SWIM_DRAG,
  SWIM_GRAVITY_SCALE,
  SWIM_LEAP_DEPTH,
  SWIM_MAX_RISE,
  SWIM_MAX_SINK,
  SWIM_SPEED,
  SWIM_STROKE,
  SWIM_STROKE_INTERVAL,
  TICK,
  TILE,
} from "./physics";
import type { DrifterContent, LevelContent, MoverContent } from "./types";

export type SurfaceKind = "platform" | "mover" | "bouncer" | "rock" | "seabed";

export interface Surface {
  kind: SurfaceKind;
  /** Index into the level's list for this kind (platforms, movers, bouncers, rocks, water). */
  index: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** One-way surfaces can be passed from below and the sides; solid ones block everywhere. */
  oneWay: boolean;
  /** Movement during the last tick, used to carry the hiker. */
  dx: number;
  dy: number;
  active: boolean;
  crumble: boolean;
  crumbleAt: number | null;
  fellAt: number | null;
}

export interface Input {
  left: boolean;
  right: boolean;
  jump: boolean;
  /** True on the first tick after jump went down, even if it was released again since. */
  jumpPressed: boolean;
}

export type SimEventType =
  | "jump"
  | "bounce"
  | "leap"
  | "stroke"
  | "splash"
  | "land"
  | "swim"
  | "checkpoint"
  | "hit"
  | "fell"
  | "treat"
  | "stomp"
  | "hop"
  | "bump"
  | "sack"
  | "throw"
  | "crumb";

export interface SimEvent {
  type: SimEventType;
  x: number;
  y: number;
  /**
   * Bouncer index for "bounce", treat index for "treat", rustpunt index for "checkpoint",
   * and the enemy or drifter index for "stomp" (see `target`).
   */
  index?: number;
  target?: "enemy" | "drifter";
  /** Who Anita bumped into, for "bump". */
  person?: "piet" | "sint";
}

/** Something that hurts on touch; critters can be stomped from above instead. */
interface Hazard {
  box: Box;
  stompable: boolean;
  target?: "enemy" | "drifter";
  index: number;
}

/** A pepernoot thrown by Sinterklaas. */
export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  thrownAt: number;
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 0 → 1 → 0 over one period, for things that turn around at both ends. */
export function pingPong(time: number, period: number) {
  if (period <= 0) return 0;
  const phase = (((time % period) + period) % period) / period;
  return phase < 0.5 ? phase * 2 : 2 - phase * 2;
}

function pathPosition(
  path: { x: number; y: number; dx: number; dy: number; speed: number },
  time: number,
) {
  const length = Math.hypot(path.dx, path.dy);
  const f = pingPong(time, (2 * length) / path.speed);
  return { x: path.x + path.dx * f, y: path.y + path.dy * f };
}

export function moverPosition(mover: MoverContent, time: number) {
  return pathPosition(mover, time);
}

export function drifterPosition(drifter: DrifterContent, time: number) {
  // Offset by position so neighbours don't move in lockstep.
  const t = time + drifter.x * 0.01;
  const position = pathPosition(drifter, t);
  if (drifter.kind === "jellyfish") position.x += Math.sin(t * 1.3) * 3;
  if (drifter.kind === "bee") position.y += Math.sin(t * 6) * 2;
  return position;
}

export function enemyPosition(
  level: LevelContent,
  enemy: LevelContent["enemies"][number],
  time: number,
) {
  const platform = level.platforms[enemy.platformIndex];
  const x =
    platform.x +
    enemy.offset +
    enemy.patrol * pingPong(time, (2 * enemy.patrol) / enemy.speed);
  const y =
    enemy.kind === "bee" ? platform.y - 6 + Math.sin(time * 5) * 3 : platform.y;
  return { x, y };
}

function overlaps(a: Box, b: Box) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export class World {
  readonly level: LevelContent;
  readonly surfaces: Surface[] = [];
  readonly hiker = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    ground: null as Surface | null,
    swimming: false,
    facing: 1,
  };
  /** Hiker position before the last tick, for render interpolation. */
  readonly previous = { x: 0, y: 0 };
  readonly collected: boolean[];
  /** Critters that have been jumped on stay gone for the rest of the stage. */
  readonly defeatedEnemies: boolean[];
  readonly defeatedDrifters: boolean[];
  /** Piet walks between these x positions on the last platform. */
  readonly pietRange: { left: number; right: number };
  readonly sintX: number | null;
  readonly projectiles: Projectile[] = [];
  /** Set when Piet is jumped on and drops his sack. */
  pietStompedAt: number | null = null;
  pietStompX = 0;
  lastThrowAt = -Infinity;
  time = 0;
  checkpoint: { x: number; y: number };
  /** Index into level.checkpoints of the last rustpunt reached. */
  reachedFlag: number;
  invulnerableUntil = 0;
  knockbackUntil = 0;

  private groundedAt = -Infinity;
  private pressedAt = -Infinity;
  private lastStrokeAt = -Infinity;
  private jumpWasHeld = false;
  private cuttable = false;
  private taughtSwimming = false;

  constructor(level: LevelContent) {
    this.level = level;
    const surface = (
      kind: SurfaceKind,
      index: number,
      box: Box,
      oneWay: boolean,
      crumble = false,
    ): Surface => ({
      kind,
      index,
      ...box,
      oneWay,
      dx: 0,
      dy: 0,
      active: true,
      crumble,
      crumbleAt: null,
      fellAt: null,
    });
    level.platforms.forEach((p, i) => {
      this.surfaces.push(
        surface("platform", i, { ...p, height: 12 }, true, !!p.crumble),
      );
      // Ground ledges sit on solid earth that blocks from the sides and below. It starts at the
      // ledge top, so she always lands on the ledge itself (pushed first, so it wins the tie and
      // still counts for rustpunten) and can never end up standing inside it.
      if (p.ground)
        this.surfaces.push(
          surface(
            "rock",
            -1,
            { x: p.x, y: p.y, width: p.width, height: level.height - p.y },
            false,
          ),
        );
    });
    (level.movers ?? []).forEach((m, i) =>
      this.surfaces.push(surface("mover", i, { ...m, height: 12 }, true)),
    );
    (level.bouncers ?? []).forEach((b, i) =>
      this.surfaces.push(
        surface("bouncer", i, { ...b, width: BOUNCER_WIDTH, height: 12 }, true),
      ),
    );
    (level.rocks ?? []).forEach((r, i) =>
      this.surfaces.push(surface("rock", i, r, false)),
    );
    (level.water ?? []).forEach((w, i) =>
      this.surfaces.push(
        surface(
          "seabed",
          i,
          { x: w.x, y: level.height - TILE + 2, width: w.width, height: TILE },
          false,
        ),
      ),
    );

    this.collected = (level.treats ?? []).map(() => false);
    this.defeatedEnemies = level.enemies.map(() => false);
    this.defeatedDrifters = (level.drifters ?? []).map(() => false);
    const goal = level.platforms[level.platforms.length - 1];
    this.sintX = level.sint ? goal.x + SINT_OFFSET : null;
    // Piet keeps his distance from the edge Anita arrives at; on the last stage he hides behind
    // Sinterklaas, so she has to get past him first.
    // At the far end he stops short enough that Anita (held 10px from the level edge) can always
    // stand beside him instead of being squeezed against the edge.
    this.pietRange = {
      left: this.sintX !== null ? this.sintX + 40 : goal.x + 40,
      right: goal.x + goal.width - 26,
    };
    this.reachedFlag = level.checkpoints.indexOf(0);
    this.checkpoint = { x: level.startX, y: level.platforms[0].y };
    this.respawn();
  }

  get goal() {
    return this.level.platforms[this.level.platforms.length - 1];
  }

  poolAt(x: number, feet: number) {
    return (this.level.water ?? []).find(
      (pool) =>
        x >= pool.x &&
        x <= pool.x + pool.width &&
        feet > pool.surface + SWIM_DEPTH,
    );
  }

  hikerBox(): Box {
    const { x, y } = this.hiker;
    return {
      x: x - HIKER_HALF_WIDTH,
      y: y - HIKER_HEIGHT,
      width: 2 * HIKER_HALF_WIDTH,
      height: HIKER_HEIGHT,
    };
  }

  /** Where Piet is: walking his round, dizzy where he was jumped on, or running off. */
  pietPosition(time: number) {
    const { left, right } = this.pietRange;
    const y = this.goal.y;
    if (this.pietStompedAt === null) {
      const f = pingPong(time, (2 * (right - left)) / PIET_SPEED);
      return { x: left + (right - left) * f, y, state: "walking" as const };
    }
    const running = time - this.pietStompedAt - PIET_DIZZY_TIME;
    if (running < 0) return { x: this.pietStompX, y, state: "dizzy" as const };
    return { x: this.pietStompX + running * PIET_RUN_SPEED, y, state: "running" as const };
  }

  get rescued() {
    return this.pietStompedAt !== null;
  }

  hazards(time: number): Hazard[] {
    const { level } = this;
    const hazards: Hazard[] = [];
    level.enemies.forEach((enemy, index) => {
      if (this.defeatedEnemies[index]) return;
      const { x, y } = enemyPosition(level, enemy, time);
      // Boxes follow the critter art: a bee's body and wings float above its patrol line.
      const box =
        enemy.kind === "bee"
          ? { x: x - 7, y: y - 21, width: 14, height: 10 }
          : { x: x - 7, y: y - 12, width: 14, height: 12 };
      hazards.push({ box, stompable: true, target: "enemy", index });
    });
    (level.drifters ?? []).forEach((drifter, index) => {
      if (this.defeatedDrifters[index]) return;
      const { x, y } = drifterPosition(drifter, time);
      if (drifter.kind === "jellyfish") {
        // Jellyfish sting from every side, so they can't be stomped.
        const box = { x: x - 6, y: y - 9, width: 12, height: 11 };
        hazards.push({ box, stompable: false, index });
      } else {
        const box =
          drifter.kind === "bird"
            ? { x: x - 8, y: y - 5, width: 16, height: 10 }
            : { x: x - 7, y: y - 9, width: 14, height: 10 };
        hazards.push({ box, stompable: true, target: "drifter", index });
      }
    });
    // Spikes are drawn as one cactus per 18px; each cactus covers columns 3-14 of its tile.
    for (const spike of level.spikes ?? []) {
      for (let x = spike.x; x < spike.x + spike.width; x += TILE) {
        const left = Math.min(x, spike.x + spike.width - TILE);
        const box = { x: left + 3, y: spike.y - 8, width: 12, height: 8 };
        hazards.push({ box, stompable: false, index: -1 });
      }
    }
    this.projectiles.forEach((p, index) => {
      const box = { x: p.x - 4, y: p.y - 4, width: 8, height: 8 };
      hazards.push({ box, stompable: false, index });
    });
    return hazards;
  }

  hazardBoxes(time: number): Box[] {
    return this.hazards(time).map((hazard) => hazard.box);
  }

  respawn() {
    const h = this.hiker;
    h.x = this.checkpoint.x;
    h.y = this.checkpoint.y;
    h.vx = 0;
    h.vy = 0;
    h.ground = null;
    h.swimming = false;
    this.previous.x = h.x;
    this.previous.y = h.y;
    // Give her a moment before Sinterklaas starts throwing again.
    this.projectiles.length = 0;
    this.lastThrowAt = this.time - SINT_THROW_INTERVAL + SINT_FIRST_THROW;
  }

  step(input: Input): SimEvent[] {
    const events: SimEvent[] = [];
    const { level } = this;
    const h = this.hiker;
    this.previous.x = h.x;
    this.previous.y = h.y;
    this.time += TICK;
    const t = this.time;

    for (const s of this.surfaces) {
      if (s.kind === "mover") {
        const p = moverPosition(level.movers![s.index], t);
        s.dx = p.x - s.x;
        s.dy = p.y - s.y;
        s.x = p.x;
        s.y = p.y;
      }
      if (!s.crumble) continue;
      if (s.active && s.crumbleAt === null && h.ground === s) s.crumbleAt = t;
      if (s.active && s.crumbleAt !== null && t - s.crumbleAt >= CRUMBLE_DELAY) {
        s.active = false;
        s.fellAt = t;
      }
      if (!s.active && s.fellAt !== null && t - s.fellAt >= CRUMBLE_RESPAWN) {
        s.active = true;
        s.crumbleAt = null;
        s.fellAt = null;
      }
    }

    // Ride whatever we stand on.
    if (h.ground) {
      if (!h.ground.active) h.ground = null;
      else {
        h.x += h.ground.dx;
        h.y += h.ground.dy;
      }
    }

    const pool = this.poolAt(h.x, h.y);
    if (!!pool !== h.swimming) {
      h.swimming = !!pool;
      if (pool) {
        h.vy *= SPLASH_DAMPING;
        h.vx *= 0.5;
        events.push({ type: "splash", x: h.x, y: pool.surface });
        if (!this.taughtSwimming) {
          this.taughtSwimming = true;
          events.push({ type: "swim", x: h.x, y: h.y });
        }
      }
    }

    const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (direction !== 0) h.facing = direction;
    const released = this.jumpWasHeld && !input.jump;
    this.jumpWasHeld = input.jump;

    if (pool) {
      h.vx += (direction * SWIM_SPEED - h.vx) * Math.min(1, SWIM_ACCEL * TICK);
      h.vy += GRAVITY * SWIM_GRAVITY_SCALE * TICK;
      h.vy -= h.vy * SWIM_DRAG * TICK;
      if (
        input.jumpPressed ||
        (input.jump && t - this.lastStrokeAt >= SWIM_STROKE_INTERVAL)
      ) {
        this.lastStrokeAt = t;
        h.ground = null;
        if (h.y - pool.surface <= SWIM_LEAP_DEPTH) {
          // Near the surface a stroke becomes a full leap out of the water.
          h.vy = -JUMP_SPEED;
          this.cuttable = false;
          events.push({ type: "leap", x: h.x, y: pool.surface });
        } else {
          h.vy = Math.max(h.vy - SWIM_STROKE, -SWIM_MAX_RISE);
          events.push({ type: "stroke", x: h.x, y: h.y - HIKER_HEIGHT });
        }
      }
      h.vy = Math.min(h.vy, SWIM_MAX_SINK);
      this.groundedAt = -Infinity;
      this.pressedAt = -Infinity;
    } else {
      if (t >= this.knockbackUntil) h.vx = direction * RUN_SPEED;
      if (h.ground?.kind === "bouncer") {
        h.vy = -BOUNCE_SPEED;
        events.push({ type: "bounce", x: h.x, y: h.y, index: h.ground.index });
        h.ground = null;
        this.cuttable = false;
        this.groundedAt = -Infinity;
        this.pressedAt = -Infinity;
      } else {
        if (h.ground) this.groundedAt = t;
        if (input.jumpPressed) this.pressedAt = t;
        if (t - this.pressedAt <= JUMP_BUFFER && t - this.groundedAt <= COYOTE_TIME) {
          h.vy = -JUMP_SPEED;
          h.ground = null;
          this.cuttable = true;
          this.pressedAt = -Infinity;
          this.groundedAt = -Infinity;
          events.push({ type: "jump", x: h.x, y: h.y });
          // A buffered press that was already released becomes a short hop.
          if (!input.jump) {
            h.vy *= JUMP_CUT;
            this.cuttable = false;
          }
        } else if (released && this.cuttable && h.vy < 0) {
          h.vy *= JUMP_CUT;
          this.cuttable = false;
        }
        if (!h.ground) h.vy = Math.min(h.vy + GRAVITY * TICK, MAX_FALL_SPEED);
      }
    }

    const feetBefore = h.y;
    const fallingBefore = h.vy > 0;
    this.moveHorizontally();
    this.moveVertically(events);

    this.collectTreats(events);
    this.stepSint(events);
    this.touchPietAndSint(events, feetBefore, fallingBefore, input.jump);
    this.touchHazards(events, feetBefore, fallingBefore, input.jump);
    if (h.y > level.height + 24) {
      this.respawn();
      events.push({ type: "fell", x: h.x, y: h.y });
    }

    if (h.ground?.kind === "platform") {
      const at = level.checkpoints.indexOf(h.ground.index);
      if (at > this.reachedFlag) {
        this.reachedFlag = at;
        const platform = level.platforms[h.ground.index];
        this.checkpoint = { x: platform.x + 22, y: platform.y };
        events.push({ type: "checkpoint", x: h.x, y: h.y, index: at });
      }
    }

    return events;
  }

  /** A stomp lands on top: falling, with the feet above the target's top a moment ago. */
  private isStomp(box: Box, feetBefore: number, falling: boolean) {
    return falling && feetBefore <= box.y + 4;
  }

  private bounce(jumpHeld: boolean) {
    const h = this.hiker;
    h.vy = jumpHeld ? -JUMP_SPEED : -STOMP_BOUNCE;
    h.ground = null;
    this.cuttable = jumpHeld;
  }

  private touchHazards(
    events: SimEvent[],
    feetBefore: number,
    falling: boolean,
    jumpHeld: boolean,
  ) {
    const h = this.hiker;
    const box = this.hikerBox();
    for (const hazard of this.hazards(this.time)) {
      if (!overlaps(box, hazard.box)) continue;
      if (hazard.stompable && this.isStomp(hazard.box, feetBefore, falling)) {
        if (hazard.target === "enemy") this.defeatedEnemies[hazard.index] = true;
        else this.defeatedDrifters[hazard.index] = true;
        this.bounce(jumpHeld);
        events.push({
          type: "stomp",
          x: hazard.box.x + hazard.box.width / 2,
          y: hazard.box.y,
          index: hazard.index,
          target: hazard.target,
        });
        continue;
      }
      if (this.time < this.invulnerableUntil) continue;
      this.invulnerableUntil = this.time + INVULNERABLE_TIME;
      this.respawn();
      events.push({ type: "hit", x: h.x, y: h.y });
      return;
    }
  }

  /**
   * Jump on Piet to make him drop his sack. Landing on Sinterklaas's head just bounces her over
   * him; bumping into either of them from the side only pushes her back.
   */
  private touchPietAndSint(
    events: SimEvent[],
    feetBefore: number,
    falling: boolean,
    jumpHeld: boolean,
  ) {
    const h = this.hiker;
    const box = this.hikerBox();
    const t = this.time;
    const people: { x: number; height: number; isPiet: boolean }[] = [];
    if (!this.rescued) people.push({ x: this.pietPosition(t).x, height: 22, isPiet: true });
    if (this.sintX !== null) people.push({ x: this.sintX, height: 28, isPiet: false });
    for (const person of people) {
      const target = {
        x: person.x - 7,
        y: this.goal.y - person.height,
        width: 14,
        height: person.height,
      };
      if (!overlaps(box, target)) continue;
      if (person.isPiet && this.isStomp(target, feetBefore, falling)) {
        this.pietStompedAt = t;
        this.pietStompX = person.x;
        this.projectiles.length = 0;
        this.bounce(jumpHeld);
        events.push({ type: "sack", x: person.x, y: this.goal.y });
        continue;
      }
      if (!person.isPiet && this.isStomp(target, feetBefore, falling)) {
        this.bounce(jumpHeld);
        events.push({ type: "hop", x: person.x, y: target.y });
        continue;
      }
      if (t < this.knockbackUntil) continue;
      const away = h.x < person.x ? -1 : 1;
      this.knockbackUntil = t + KNOCKBACK_TIME;
      h.vx = away * KNOCKBACK_SPEED;
      h.vy = -KNOCKBACK_HOP;
      h.ground = null;
      events.push({ type: "bump", x: h.x, y: h.y, person: person.isPiet ? "piet" : "sint" });
    }
  }

  /** Sinterklaas lobs pepernoten at the hiker until Piet has dropped the last sack. */
  private stepSint(events: SimEvent[]) {
    if (this.sintX === null) return;
    const h = this.hiker;
    const t = this.time;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const yBefore = p.y;
      p.vy += PEPERNOOT_GRAVITY * TICK;
      p.x += p.vx * TICK;
      p.y += p.vy * TICK;
      const landed = this.surfaces.some(
        (s) =>
          s.active &&
          p.vy > 0 &&
          p.x >= s.x &&
          p.x <= s.x + s.width &&
          yBefore <= s.y &&
          p.y >= s.y,
      );
      if (landed || p.y > this.level.height + 20 || t - p.thrownAt > 4) {
        if (landed) events.push({ type: "crumb", x: p.x, y: p.y });
        this.projectiles.splice(i, 1);
      }
    }
    if (this.rescued) return;
    const inRange = Math.abs(h.x - this.sintX) < SINT_RANGE;
    if (!inRange) {
      // The first throw after she comes into range waits a moment.
      this.lastThrowAt = Math.max(
        this.lastThrowAt,
        t - SINT_THROW_INTERVAL + SINT_FIRST_THROW,
      );
      return;
    }
    if (t - this.lastThrowAt < SINT_THROW_INTERVAL) return;
    this.lastThrowAt = t;
    // Aim a lob at where she stands now; moving makes it miss.
    const side = h.x < this.sintX ? -1 : 1;
    const from = { x: this.sintX + side * 6, y: this.goal.y - 24 };
    const dx = h.x - from.x;
    const dy = h.y - 10 - from.y;
    const flight = Math.min(Math.max(Math.abs(dx) / 160, 0.6), 1.4);
    this.projectiles.push({
      x: from.x,
      y: from.y,
      vx: dx / flight,
      vy: dy / flight - 0.5 * PEPERNOOT_GRAVITY * flight,
      thrownAt: t,
    });
    events.push({ type: "throw", x: from.x, y: from.y });
  }

  private overlapsX(s: Surface) {
    const { x } = this.hiker;
    return x + HIKER_HALF_WIDTH > s.x && x - HIKER_HALF_WIDTH < s.x + s.width;
  }

  private moveHorizontally() {
    const h = this.hiker;
    h.x += h.vx * TICK;
    for (const s of this.surfaces) {
      if (!s.active || s.oneWay) continue;
      if (!this.overlapsX(s) || h.y <= s.y + 0.01 || h.y - HIKER_HEIGHT >= s.y + s.height)
        continue;
      const pushLeft = h.vx > 0 || (h.vx === 0 && h.x < s.x + s.width / 2);
      h.x = pushLeft ? s.x - HIKER_HALF_WIDTH : s.x + s.width + HIKER_HALF_WIDTH;
      h.vx = 0;
    }
    h.x = Math.min(Math.max(h.x, 10), this.level.width - 10);
  }

  private moveVertically(events: SimEvent[]) {
    const h = this.hiker;
    const feetBefore = h.y;
    if (h.ground) {
      const g = h.ground;
      if (g.active && this.overlapsX(g)) {
        h.y = g.y;
        h.vy = 0;
        return;
      }
      h.ground = null;
    }

    h.y += h.vy * TICK;
    if (h.vy >= 0) {
      let landing: Surface | null = null;
      for (const s of this.surfaces) {
        if (!s.active || !this.overlapsX(s)) continue;
        const topBefore = s.y - s.dy;
        if (feetBefore <= topBefore + 0.5 && h.y >= s.y && (!landing || s.y < landing.y))
          landing = s;
      }
      if (landing) {
        if (h.vy > 200 && !h.swimming)
          events.push({ type: "land", x: h.x, y: landing.y });
        h.y = landing.y;
        h.vy = 0;
        h.ground = landing;
      }
      return;
    }

    // Bump our head on solid blocks.
    for (const s of this.surfaces) {
      if (!s.active || s.oneWay || !this.overlapsX(s)) continue;
      const bottom = s.y + s.height;
      if (feetBefore - HIKER_HEIGHT >= bottom - 0.5 && h.y - HIKER_HEIGHT < bottom) {
        h.y = bottom + HIKER_HEIGHT;
        h.vy = 0;
        this.cuttable = false;
      }
    }
  }

  private collectTreats(events: SimEvent[]) {
    const h = this.hiker;
    (this.level.treats ?? []).forEach((treat, i) => {
      if (this.collected[i]) return;
      if (Math.abs(h.x - treat.x) < 11 && Math.abs(h.y - HIKER_HEIGHT / 2 - treat.y) < 15) {
        this.collected[i] = true;
        events.push({ type: "treat", x: treat.x, y: treat.y, index: i });
      }
    });
  }
}
