import { describe, expect, it } from "vitest";
import {
  readProgress,
  resetProgress,
  SAVE_KEY,
  saveProgress,
  type Progress,
} from "../../src/game/progress";

const stageIds = ["forest", "dunes", "heath", "hills", "beach"];

class MemoryStorage {
  private values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

describe("game progress storage", () => {
  it("starts at the first stage when no save exists", () => {
    expect(readProgress(stageIds, new MemoryStorage())).toEqual({
      version: 2,
      currentStageId: "forest",
      completedStageIds: [],
      started: false,
    });
  });

  it("migrates an old completed single-stage save", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, JSON.stringify({ version: 1, stageComplete: true }));

    expect(readProgress(stageIds, storage)).toEqual({
      version: 2,
      currentStageId: "forest",
      completedStageIds: ["forest"],
      started: true,
    });
  });

  it("filters unknown and duplicate stage IDs from a current save", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 2,
        currentStageId: "unknown",
        completedStageIds: ["forest", "forest", "not-a-stage"],
        started: true,
      }),
    );

    expect(readProgress(stageIds, storage)).toEqual({
      version: 2,
      currentStageId: "dunes",
      completedStageIds: ["forest"],
      started: true,
      treats: {},
    });
  });

  it.each(["{broken", JSON.stringify({ version: 99 }), JSON.stringify(null)])(
    "falls back safely for invalid save data (%s)",
    (savedValue) => {
      const storage = new MemoryStorage();
      storage.setItem(SAVE_KEY, savedValue);

      expect(readProgress(stageIds, storage).currentStageId).toBe("forest");
      expect(readProgress(stageIds, storage).completedStageIds).toEqual([]);
    },
  );

  it("round-trips and resets progress", () => {
    const storage = new MemoryStorage();
    const progress: Progress = {
      version: 2,
      currentStageId: "heath",
      completedStageIds: ["forest", "dunes"],
      started: true,
      treats: { forest: { collected: 7, total: 10 } },
    };

    saveProgress(progress, storage);
    expect(readProgress(stageIds, storage)).toEqual(progress);
    resetProgress(storage);
    expect(readProgress(stageIds, storage).currentStageId).toBe("forest");
  });

  it("keeps valid pepernoten counts and drops broken ones", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        version: 2,
        currentStageId: "heath",
        completedStageIds: ["forest", "dunes"],
        started: true,
        treats: {
          forest: { collected: 10, total: 10 },
          dunes: { collected: 9, total: 8 }, // more than there are
          heath: { collected: "3", total: 8 }, // not a number
          moon: { collected: 1, total: 1 }, // not a stage
        },
      }),
    );

    expect(readProgress(stageIds, storage).treats).toEqual({
      forest: { collected: 10, total: 10 },
    });
  });

  it("keeps callers safe when storage throws", () => {
    const blockedStorage = {
      getItem: () => { throw new Error("storage disabled"); },
      setItem: () => { throw new Error("storage disabled"); },
      removeItem: () => { throw new Error("storage disabled"); },
    };
    const progress: Progress = {
      version: 2,
      currentStageId: "forest",
      completedStageIds: [],
      started: true,
    };

    expect(readProgress(stageIds, blockedStorage).started).toBe(false);
    expect(() => saveProgress(progress, blockedStorage)).not.toThrow();
    expect(() => resetProgress(blockedStorage)).not.toThrow();
  });
});