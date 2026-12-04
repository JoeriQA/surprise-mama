import { describe, expect, it } from "vitest";
import { content } from "../../src/content/game";
import {
  BOUNCE_SPEED,
  BOUNCER_WIDTH,
  JUMP_SPEED,
  launchHeight,
  launchReach,
  SINT_RANGE,
  SWIM_LEAP_DEPTH,
} from "../../src/game/physics";
import { World } from "../../src/game/sim";
import type { LevelContent, StageContent } from "../../src/game/types";

// Design margins (see .claude/skills/level-design): critical climbs stay half a tile under the
// jump apex and gaps well inside the reach, so no jump on the route needs pixel precision.
const CLIMB_MARGIN = 9;
const REACH_FACTOR = 0.85;
// The hiker's collider is ~12px wide; it has to land with its centre over the target.
const LANDING_MARGIN = 6;

interface Surface {
  name: string;
  x: number;
  width: number;
  /** Height the hiker launches from (feet). */
  launchY: number;
  /** Height the hiker lands at when arriving. */
  landY: number;
  launchSpeed: number;
  /** Optional surfaces (rock tops) may be used but don't have to be reachable. */
  optional?: boolean;
}

function surfaces(level: LevelContent): Surface[] {
  return [
    ...level.platforms.map((p, i) => ({
      name: `platform ${i}`,
      x: p.x,
      width: p.width,
      launchY: p.y,
      landY: p.y,
      launchSpeed: JUMP_SPEED,
    })),
    // A moving platform can be waited for: land where it's lowest, leap where it's highest,
    // anywhere along its path.
    ...(level.movers ?? []).map((m, i) => ({
      name: `mover ${i}`,
      x: m.x + Math.min(0, m.dx),
      width: m.width + Math.abs(m.dx),
      launchY: m.y + Math.min(0, m.dy),
      landY: m.y + Math.max(0, m.dy),
      launchSpeed: JUMP_SPEED,
    })),
    ...(level.bouncers ?? []).map((b, i) => ({
      name: `bouncer ${i}`,
      x: b.x,
      width: BOUNCER_WIDTH,
      launchY: b.y,
      landY: b.y,
      launchSpeed: BOUNCE_SPEED,
    })),
    ...(level.rocks ?? []).map((r, i) => ({
      name: `rock ${i}`,
      x: r.x,
      width: r.width,
      launchY: r.y,
      landY: r.y,
      launchSpeed: JUMP_SPEED,
      optional: true,
    })),
    // Swimmers leap from just below the surface; anything can drop into the water.
    ...(level.water ?? []).map((w, i) => ({
      name: `water ${i}`,
      x: w.x,
      width: w.width,
      launchY: w.surface + SWIM_LEAP_DEPTH,
      landY: w.surface,
      launchSpeed: JUMP_SPEED,
    })),
  ];
}

function canReach(from: Surface, to: Surface) {
  const climb = from.launchY - to.landY;
  if (climb > launchHeight(from.launchSpeed) - CLIMB_MARGIN) return false;
  const gap = Math.max(
    0,
    to.x - (from.x + from.width),
    from.x - (to.x + to.width),
  );
  return gap + LANDING_MARGIN <= REACH_FACTOR * launchReach(from.launchSpeed, climb);
}

function reachableFrom(all: Surface[], start: Surface) {
  const seen = new Set([start.name]);
  const queue = [start];
  while (queue.length > 0) {
    const from = queue.shift()!;
    for (const to of all) {
      if (seen.has(to.name) || !canReach(from, to)) continue;
      seen.add(to.name);
      queue.push(to);
    }
  }
  return seen;
}

// Typed as StageContent so optional level fields (crumble, movers, ...) are visible.
const stages: StageContent[] = content.stages;
const stage = (id: string) => stages.find((s) => s.id === id)!;

describe("stage content", () => {
  it("has five uniquely identified stages", () => {
    expect(content.stages).toHaveLength(5);
    expect(new Set(content.stages.map((s) => s.id)).size).toBe(5);
  });

  it.each(stages.map((s) => [s.name, s] as const))(
    "%s: every platform and Piet can be reached from the start",
    (_name, { level }) => {
      const all = surfaces(level);
      const seen = reachableFrom(all, all[0]);
      const unreachable = all
        .filter((s) => !s.optional && !seen.has(s.name))
        .map((s) => s.name);
      expect(unreachable).toEqual([]);
    },
  );

  it.each(stages.map((s) => [s.name, s] as const))(
    "%s: geometry, rustpunten, hazards and pepernoten are valid",
    (_name, { level }) => {
      const start = level.platforms[0];
      expect(level.startX).toBeGreaterThanOrEqual(start.x);
      expect(level.startX).toBeLessThanOrEqual(start.x + start.width);
      expect(start.crumble).toBeFalsy();
      for (const p of [...level.platforms, ...(level.movers ?? [])]) {
        expect(p.width).toBeGreaterThanOrEqual(36);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x + p.width).toBeLessThanOrEqual(level.width);
        expect(p.y).toBeLessThan(level.height);
      }
      for (const m of level.movers ?? []) {
        expect(m.x + m.dx).toBeGreaterThanOrEqual(0);
        expect(m.x + m.dx + m.width).toBeLessThanOrEqual(level.width);
        expect(m.speed).toBeGreaterThan(0);
      }

      expect(level.checkpoints[0]).toBe(0);
      expect(new Set(level.checkpoints).size).toBe(level.checkpoints.length);
      for (const index of level.checkpoints) {
        expect(level.platforms[index]).toBeDefined();
        expect(level.platforms[index].crumble).toBeFalsy();
      }

      for (const enemy of level.enemies) {
        const platform = level.platforms[enemy.platformIndex];
        expect(platform).toBeDefined();
        expect(enemy.offset).toBeGreaterThanOrEqual(0);
        expect(enemy.offset + enemy.patrol).toBeLessThan(platform.width);
      }
      for (const spike of level.spikes ?? []) {
        const base = level.platforms.find(
          (p) => p.y === spike.y && spike.x >= p.x && spike.x + spike.width <= p.x + p.width,
        );
        expect(base, `spikes at ${spike.x} must stand on a platform`).toBeDefined();
      }

      for (const pool of level.water ?? []) {
        expect(pool.x + pool.width).toBeLessThanOrEqual(level.width);
        expect(pool.surface).toBeLessThan(level.height - 60);
      }
      for (const drifter of level.drifters ?? []) {
        expect(drifter.speed).toBeGreaterThan(0);
        if (drifter.kind !== "jellyfish") continue;
        const pool = (level.water ?? []).find(
          (w) => drifter.x >= w.x && drifter.x <= w.x + w.width,
        );
        expect(pool, "jellyfish must be in the water").toBeDefined();
        expect(drifter.y).toBeGreaterThanOrEqual(pool!.surface);
      }
      for (const treat of level.treats ?? []) {
        expect(treat.x).toBeGreaterThan(0);
        expect(treat.x).toBeLessThan(level.width);
        expect(treat.y).toBeLessThan(level.height);
      }
    },
  );

  it.each(stages.map((s) => [s.name, s] as const))(
    "%s: water is held in by land on both sides (never floating in the air)",
    (_name, { level }) => {
      const land = [
        ...level.platforms.filter((p) => p.ground),
        ...(level.rocks ?? []),
      ];
      for (const pool of level.water ?? []) {
        const right = pool.x + pool.width;
        const leftBank =
          pool.x <= 0 ||
          land.some((l) => Math.abs(l.x + l.width - pool.x) <= 1 && l.y < pool.surface);
        const rightBank =
          right >= level.width ||
          land.some((l) => Math.abs(l.x - right) <= 1 && l.y < pool.surface);
        expect(leftBank, `left bank of the pool at x ${pool.x}`).toBe(true);
        expect(rightBank, `right bank of the pool ending at x ${right}`).toBe(true);
      }
    },
  );

  it("uses a distinct platform arrangement for every landscape", () => {
    const arrangements = content.stages.map((s) =>
      s.level.platforms.map(({ x, y, width }) => `${x}:${y}:${width}`).join("|"),
    );
    expect(new Set(arrangements).size).toBe(content.stages.length);
  });

  it("gives every stage pepernoten and its own mechanic", () => {
    for (const s of stages)
      expect(s.level.treats?.length, s.id).toBeGreaterThanOrEqual(6);
    expect(stage("forest").level.bouncers?.length).toBeGreaterThan(0);
    expect(stage("dunes").level.platforms.some((p) => p.crumble)).toBe(true);
    expect(stage("heath").level.movers?.length).toBeGreaterThan(0);
    expect(stage("hills").level.rocks?.length).toBeGreaterThan(0);
    expect(stage("beach").level.water?.length).toBeGreaterThan(0);
  });

  it("gives Piet room to walk at the end of every stage, and Sinterklaas only at the last", () => {
    for (const s of stages) {
      const world = new World(s.level);
      const { left, right } = world.pietRange;
      expect(right - left, s.id).toBeGreaterThanOrEqual(30);
      expect(s.level.platforms.at(-1)!.crumble, s.id).toBeFalsy();
    }
    expect(stages.map((s) => !!s.level.sint)).toEqual([false, false, false, false, true]);

    // In the finale Piet walks behind Sinterklaas, and the rustpunt before it is out of his range,
    // so a pepernoot hit doesn't cost the whole stage or put Anita straight back under fire.
    const finale = new World(stages.at(-1)!.level);
    expect(finale.pietRange.left).toBeGreaterThan(finale.sintX! + 20);
    const rustpunt = finale.level.platforms.length - 2;
    expect(finale.level.checkpoints).toContain(rustpunt);
    const respawnX = finale.level.platforms[rustpunt].x + 22;
    expect(finale.sintX! - respawnX).toBeGreaterThanOrEqual(SINT_RANGE);
  });

  it("makes the forest a vertical climb", () => {
    const heights = stage("forest").level.platforms.map((p) => p.y);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThanOrEqual(300);
  });

  it("makes the beach breakwater too high to jump, so you have to dive under it", () => {
    const { level } = stage("beach");
    const [wall] = level.rocks!;
    const before = level.platforms.filter((p) => p.x + p.width <= wall.x);
    const highest = Math.min(...before.map((p) => p.y));
    expect(highest - wall.y).toBeGreaterThan(launchHeight(JUMP_SPEED));
    // ...and the gap underneath fits the hiker.
    expect(level.height - 16 - (wall.y + wall.height)).toBeGreaterThan(24);
  });
});
