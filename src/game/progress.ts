export const SAVE_KEY = "hee-goade-mee-progress";

export interface TreatCount {
  collected: number;
  total: number;
}

export interface Progress {
  version: 2;
  currentStageId: string;
  completedStageIds: string[];
  started: boolean;
  /** Pepernoten eaten per completed stage (optional, so older saves still load). */
  treats?: Record<string, TreatCount>;
}

function readTreats(value: unknown, stageIds: string[]): Record<string, TreatCount> {
  if (typeof value !== "object" || value === null) return {};
  const treats: Record<string, TreatCount> = {};
  for (const [id, count] of Object.entries(value)) {
    if (!stageIds.includes(id) || typeof count !== "object" || count === null) continue;
    const { collected, total } = count as Partial<TreatCount>;
    if (
      Number.isInteger(collected) &&
      Number.isInteger(total) &&
      collected! >= 0 &&
      collected! <= total!
    )
      treats[id] = { collected: collected!, total: total! };
  }
  return treats;
}

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function emptyProgress(stageIds: string[]): Progress {
  return {
    version: 2,
    currentStageId: stageIds[0] ?? "forest",
    completedStageIds: [],
    started: false,
  };
}

export function readProgress(
  stageIds: string[],
  storage?: StorageLike,
): Progress {
  try {
    const stored = (storage ?? window.localStorage).getItem(SAVE_KEY);
    if (!stored) return emptyProgress(stageIds);

    const parsed: unknown = JSON.parse(stored);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("version" in parsed)
    ) {
      return emptyProgress(stageIds);
    }

    if (
      parsed.version === 1 &&
      "stageComplete" in parsed &&
      typeof parsed.stageComplete === "boolean"
    ) {
      const completedStageIds = parsed.stageComplete
        ? [stageIds[0] ?? "forest"]
        : [];
      return {
        version: 2,
        currentStageId:
          completedStageIds.length > 0
            ? completedStageIds[0]
            : (stageIds[0] ?? "forest"),
        completedStageIds,
        started: parsed.stageComplete,
      };
    }

    if (
      parsed.version === 2 &&
      "currentStageId" in parsed &&
      typeof parsed.currentStageId === "string" &&
      "completedStageIds" in parsed &&
      Array.isArray(parsed.completedStageIds) &&
      "started" in parsed &&
      typeof parsed.started === "boolean"
    ) {
      const completedStageIds = [
        ...new Set(
          parsed.completedStageIds.filter(
            (id): id is string =>
              typeof id === "string" && stageIds.includes(id),
          ),
        ),
      ];
      const currentStageId = stageIds.includes(parsed.currentStageId)
        ? parsed.currentStageId
        : (stageIds.find((id) => !completedStageIds.includes(id)) ??
          stageIds[0] ??
          "forest");
      return {
        version: 2,
        currentStageId,
        completedStageIds,
        started: parsed.started,
        treats: readTreats("treats" in parsed ? parsed.treats : undefined, stageIds),
      };
    }
  } catch {
    return emptyProgress(stageIds);
  }

  return emptyProgress(stageIds);
}

export function saveProgress(progress: Progress, storage?: StorageLike): void {
  try {
    (storage ?? window.localStorage).setItem(
      SAVE_KEY,
      JSON.stringify(progress),
    );
  } catch {
    // The game remains playable when browser storage is unavailable.
  }
}

export function resetProgress(storage?: StorageLike): void {
  try {
    (storage ?? window.localStorage).removeItem(SAVE_KEY);
  } catch {
    // Resetting in-memory state still works when browser storage is unavailable.
  }
}
