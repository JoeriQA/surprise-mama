import { describe, expect, it } from "vitest";
import {
  BOUNCE_SPEED,
  CRUMBLE_DELAY,
  CRUMBLE_RESPAWN,
  JUMP_SPEED,
  launchHeight,
  RUN_SPEED,
  SWIM_SPEED,
  TICK,
} from "../../src/game/physics";
import { content } from "../../src/content/game";
import { World, type Input } from "../../src/game/sim";
import type { LevelContent } from "../../src/game/types";

const idle: Input = { left: false, right: false, jump: false, jumpPressed: false };

// Piet lives on a level's last platform; in these test levels that is a small ledge far up
// and away, so he never walks into the hiker.
const PIET_LEDGE = { x: 1900, y: 40, width: 100 };

function flatLevel(extra: Partial<LevelContent> = {}): LevelContent {
  const { platforms = [{ x: 0, y: 400, width: 2000 }], ...rest } = extra;
  return {
    width: 2000,
    height: 600,
    startX: 100,
    checkpoints: [0],
    enemies: [],
    ...rest,
    platforms: [...platforms, PIET_LEDGE],
  };
}

function run(world: World, input: Partial<Input>, seconds: number) {
  const events = [];
  const ticks = Math.round(seconds / TICK);
  for (let i = 0; i < ticks; i++) events.push(...world.step({ ...idle, ...input }));
  return events;
}

/** Holds jump from the ground and returns the apex height above the start. */
function jumpApex(world: World, holdSeconds: number) {
  const start = world.hiker.y;
  let apex = 0;
  world.step({ ...idle, jump: true, jumpPressed: true });
  for (let i = 0; i < 2 / TICK; i++) {
    const holding = i * TICK < holdSeconds;
    world.step({ ...idle, jump: holding });
    apex = Math.max(apex, start - world.hiker.y);
    if (world.hiker.ground) break;
  }
  return apex;
}

describe("hike simulation", () => {
  it("lands on the start platform and stands still", () => {
    const world = new World(flatLevel());
    run(world, {}, 0.5);
    expect(world.hiker.y).toBe(400);
    expect(world.hiker.ground?.kind).toBe("platform");
  });

  it("reaches the designed jump height and a short tap hop", () => {
    const world = new World(flatLevel());
    run(world, {}, 0.2);
    const full = jumpApex(world, 2);
    expect(full).toBeGreaterThan(launchHeight(JUMP_SPEED) * 0.97);
    expect(full).toBeLessThanOrEqual(launchHeight(JUMP_SPEED) + 1);
    run(world, {}, 0.2);
    const tap = jumpApex(world, 0.03);
    expect(tap).toBeLessThan(full * 0.5);
  });

  it("allows a jump just after walking off a ledge (coyote time)", () => {
    const world = new World(
      flatLevel({ platforms: [{ x: 0, y: 400, width: 120 }] }),
    );
    run(world, {}, 0.2);
    // Walk until the hiker's feet leave the ledge.
    while (world.hiker.ground) world.step({ ...idle, right: true });
    run(world, { right: true }, 0.05);
    world.step({ ...idle, right: true, jump: true, jumpPressed: true });
    expect(world.hiker.vy).toBeLessThan(-JUMP_SPEED * 0.9); // jumped instead of falling
  });

  it("swims slower than walking and leaps out near the surface", () => {
    const world = new World(
      flatLevel({
        platforms: [{ x: 0, y: 400, width: 200 }],
        water: [{ x: 200, width: 1000, surface: 420 }],
      }),
    );
    run(world, {}, 0.2);
    const events = run(world, { right: true }, 3);
    expect(events.map((e) => e.type)).toContain("splash");
    expect(world.hiker.swimming).toBe(true);
    expect(Math.abs(world.hiker.vx)).toBeLessThanOrEqual(SWIM_SPEED + 0.1);
    expect(SWIM_SPEED).toBeLessThan(RUN_SPEED / 2);

    // Swim back up by holding jump: the stroke at the surface becomes a leap.
    const swimUp = run(world, { jump: true }, 4);
    expect(swimUp.map((e) => e.type)).toContain("leap");
  });

  it("sinks slowly and rests on the seabed", () => {
    const world = new World(
      flatLevel({
        platforms: [{ x: 0, y: 400, width: 200 }],
        water: [{ x: 200, width: 1000, surface: 420 }],
      }),
    );
    world.hiker.x = 400;
    world.hiker.y = 460;
    run(world, {}, 0.5);
    expect(world.hiker.y).toBeLessThan(500); // still drifting down
    run(world, {}, 6);
    expect(world.hiker.ground?.kind).toBe("seabed");
  });

  it("bounces high off a mushroom", () => {
    const world = new World(flatLevel({ bouncers: [{ x: 90, y: 370 }] }));
    world.hiker.y = 340; // drop onto the cap
    const events = run(world, {}, 0.6);
    expect(events.map((e) => e.type)).toContain("bounce");
    expect(world.hiker.y).toBeLessThan(370 - launchHeight(BOUNCE_SPEED) * 0.5);
  });

  it("drops crumbling ledges after a moment and brings them back", () => {
    const world = new World(
      flatLevel({
        startX: 50,
        platforms: [
          { x: 0, y: 300, width: 100, crumble: true },
          { x: 0, y: 500, width: 2000 },
        ],
      }),
    );
    run(world, {}, 0.1);
    expect(world.hiker.y).toBe(300);
    run(world, {}, CRUMBLE_DELAY + 1.5);
    expect(world.hiker.y).toBe(500);
    expect(world.surfaces[0].active).toBe(false);
    run(world, {}, CRUMBLE_RESPAWN);
    expect(world.surfaces[0].active).toBe(true);
  });

  it("carries the hiker on a moving platform", () => {
    const world = new World(
      flatLevel({
        startX: 110,
        platforms: [{ x: 0, y: 500, width: 60 }],
        movers: [{ x: 90, y: 400, width: 60, dx: 200, dy: 0, speed: 50 }],
      }),
    );
    world.hiker.x = 120;
    world.hiker.y = 390;
    run(world, {}, 0.2);
    expect(world.hiker.ground?.kind).toBe("mover");
    const before = world.hiker.x;
    run(world, {}, 1);
    expect(world.hiker.x - before).toBeGreaterThan(40);
  });

  it("is blocked by solid rocks from the side", () => {
    const world = new World(
      flatLevel({ rocks: [{ x: 300, y: 300, width: 40, height: 100 }] }),
    );
    run(world, { right: true }, 3);
    expect(world.hiker.x).toBeLessThanOrEqual(300 - 6 + 0.01);
  });

  it("resets to the last rustpunt when touching a hazard", () => {
    const world = new World(
      flatLevel({
        enemies: [
          { platformIndex: 0, offset: 300, patrol: 1, speed: 1, kind: "crab" },
        ],
      }),
    );
    const events = run(world, { right: true }, 3);
    expect(events.map((e) => e.type)).toContain("hit");
  });

  it("hurts on each cactus but not in the border around them", () => {
    // A 36px strip is two cacti; each one's box covers columns 3-14 of its tile.
    const world = new World(flatLevel({ spikes: [{ x: 300, y: 400, width: 36 }] }));
    const hurtAt = (x: number) =>
      world.hazardBoxes(0).some((box) => x >= box.x && x < box.x + box.width);
    expect(hurtAt(306)).toBe(true);
    expect(hurtAt(324)).toBe(true);
    expect(hurtAt(301)).toBe(false);
    expect(hurtAt(334)).toBe(false);
  });

  it("defeats a critter by jumping on it and bounces off", () => {
    const world = new World(
      flatLevel({
        enemies: [{ platformIndex: 0, offset: 200, patrol: 1, speed: 1, kind: "crab" }],
      }),
    );
    run(world, {}, 0.2);
    world.hiker.x = 200;
    world.hiker.y = 340; // drop onto the crab from above
    world.hiker.ground = null;
    const events = run(world, {}, 0.5);
    expect(events.map((e) => e.type)).toContain("stomp");
    expect(events.map((e) => e.type)).not.toContain("hit");
    expect(world.defeatedEnemies).toEqual([true]);
    // Walking through where it was no longer hurts.
    expect(run(world, { right: true }, 1).map((e) => e.type)).not.toContain("hit");
  });

  it("can't stomp jellyfish", () => {
    const world = new World(
      flatLevel({
        drifters: [{ kind: "jellyfish", x: 200, y: 395, dx: 0, dy: 0, speed: 1 }],
      }),
    );
    world.hiker.x = 200;
    world.hiker.y = 340;
    world.hiker.ground = null;
    const events = run(world, {}, 0.5);
    expect(events.map((e) => e.type)).toContain("hit");
  });

  /** A short level whose last platform is Piet's; optionally with Sinterklaas. */
  function finaleLevel(sint = false): LevelContent {
    return {
      width: 900,
      height: 400,
      startX: 50,
      checkpoints: [0],
      platforms: [
        { x: 0, y: 300, width: 300 },
        { x: 300, y: 300, width: 600 },
      ],
      enemies: [],
      sint,
    };
  }

  it("makes Piet drop his sack when jumped on", () => {
    const world = new World(finaleLevel());
    const piet = world.pietPosition(0.3);
    world.hiker.x = piet.x;
    world.hiker.y = 250;
    world.hiker.ground = null;
    world.time = 0.29;
    const events = run(world, {}, 0.4);
    expect(events.map((e) => e.type)).toContain("sack");
    expect(world.rescued).toBe(true);
    expect(world.pietPosition(world.time).state).toBe("dizzy");
  });

  it("only pushes the hiker back when she bumps into Piet", () => {
    const world = new World(finaleLevel());
    const events = run(world, { right: true }, 6);
    const types = events.map((e) => e.type);
    expect(types).toContain("bump");
    expect(types).not.toContain("hit");
    expect(world.rescued).toBe(false);
  });

  it("has Sinterklaas throw pepernoten until Piet drops the sack", () => {
    const world = new World(finaleLevel(true));
    world.hiker.x = 330; // in front of Sinterklaas (at 420), within range
    world.hiker.y = 300;
    const events = run(world, {}, 4);
    const types = events.map((e) => e.type);
    expect(types).toContain("throw");
    expect(types).toContain("hit"); // standing still gets you hit

    // After the rescue he stops, even with Anita standing right in range.
    world.pietStompedAt = world.time;
    world.projectiles.length = 0;
    world.hiker.x = 330;
    world.hiker.y = 300;
    const after = run(world, {}, 4).map((e) => e.type);
    expect(after).not.toContain("throw");
  });

  it("hides Piet behind Sinterklaas, whose head bounces Anita over him", () => {
    const world = new World(finaleLevel(true));
    expect(world.pietRange.left).toBeGreaterThan(world.sintX!);
    world.invulnerableUntil = Infinity; // ignore pepernoten here
    world.hiker.x = world.sintX!;
    world.hiker.y = 240;
    world.hiker.ground = null;
    // Fall onto his mitre (top at y 272), then watch her go back up.
    const types: string[] = [];
    let lowest = 0;
    let roseAfterwards = false;
    for (let i = 0; i < 0.8 / TICK; i++) {
      types.push(...world.step(idle).map((e) => e.type));
      lowest = Math.max(lowest, world.hiker.y);
      if (world.hiker.vy < 0 && lowest > 260) roseAfterwards = true;
    }
    expect(types).not.toContain("bump");
    expect(types).toContain("hop"); // so the game can play a bounce sound
    expect(lowest).toBeLessThan(300); // never reached the ground beside him
    expect(roseAfterwards).toBe(true);
  });

  it("throws at Anita behind him too", () => {
    const world = new World(finaleLevel(true));
    world.hiker.x = world.sintX! + 30;
    world.hiker.y = 300;
    const types = run(world, {}, 2).map((e) => e.type);
    expect(types).toContain("throw");
  });

  it("can rescue Johan on the real beach finale from the last rustpunt", () => {
    const world = new World(content.stages.at(-1)!.level);
    const level = world.level;
    const rustpunt = level.platforms.length - 2;
    world.checkpoint = { x: level.platforms[rustpunt].x + 22, y: level.platforms[rustpunt].y };
    world.respawn();
    world.invulnerableUntil = Infinity; // this checks the route, not dodging pepernoten
    const goal = world.goal;
    // A simple player: run right, jump the gap onto the last platform, jump over Sinterklaas,
    // then walk towards Piet and jump at him whenever he is close. Like a person, it holds jump
    // while rising.
    let jumpHeld = false;
    for (let i = 0; i < 12 / TICK && !world.rescued; i++) {
      const h = world.hiker;
      const piet = world.pietPosition(world.time);
      const startJump =
        !!h.ground &&
        ((h.x > goal.x - 30 && h.x < goal.x) ||
          (h.x > world.sintX! - 45 && h.x < world.sintX!) ||
          (h.x > world.sintX! && Math.abs(piet.x - h.x) < 35));
      const jump = startJump || (jumpHeld && h.vy < 0);
      const behindSint = h.x > world.sintX! + 10;
      const towardsPiet = !behindSint || piet.x > h.x;
      world.step({
        left: !towardsPiet,
        right: towardsPiet,
        jump,
        jumpPressed: startJump && !jumpHeld,
      });
      jumpHeld = jump;
    }
    expect(world.rescued).toBe(true);
  });

  /** A floor of solid ground with a raised ground step (a rustpunt) to its right. */
  const groundSteps = () =>
    flatLevel({
      startX: 100,
      checkpoints: [0, 1],
      platforms: [
        { x: 0, y: 300, width: 200, ground: true },
        { x: 200, y: 260, width: 200, ground: true },
      ],
    });

  it("blocks the hiker at the side of solid ground", () => {
    const world = new World(groundSteps());
    run(world, { right: true }, 2);
    expect(world.hiker.x).toBeLessThanOrEqual(200 - 6 + 0.01);
    expect(world.hiker.y).toBe(300);
  });

  it("always lands on top of a raised ground step, whatever the jump length", () => {
    for (let holdTicks = 1; holdTicks <= 30; holdTicks++) {
      const world = new World(groundSteps());
      world.hiker.x = 180;
      run(world, {}, 0.2);
      world.step({ ...idle, right: true, jump: true, jumpPressed: true });
      for (let i = 0; i < holdTicks; i++) world.step({ ...idle, right: true, jump: true });
      run(world, { right: true }, 0.3); // drift onto the step, not off its far end
      run(world, {}, 1.2);
      // She stands on a ledge surface, never sunk into the earth below it.
      expect([260, 300], `hold ${holdTicks} ticks`).toContain(world.hiker.y);
      expect(world.hiker.ground?.kind, `hold ${holdTicks} ticks`).toBe("platform");
    }
  });

  it("lights the rustpunt on a raised ground step when she jumps onto it", () => {
    const world = new World(groundSteps());
    world.hiker.x = 180;
    run(world, {}, 0.2);
    world.step({ ...idle, right: true, jump: true, jumpPressed: true });
    const events = run(world, { right: true, jump: true }, 1.2);
    expect(events.map((e) => e.type)).toContain("checkpoint");
    expect(world.reachedFlag).toBe(1);
  });

  it("collects pepernoten", () => {
    const world = new World(flatLevel({ treats: [{ x: 200, y: 390 }] }));
    const events = run(world, { right: true }, 1.5);
    expect(events.filter((e) => e.type === "treat")).toHaveLength(1);
    expect(world.collected).toEqual([true]);
  });
});
