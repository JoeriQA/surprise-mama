import { useEffect, useState } from "react";
import "./DevPanel.css";

// Dev-only level switcher. App.tsx only imports this when import.meta.env.DEV is true,
// so it (and its CSS) is left out of production builds.

export type DevTarget = "walking" | "reward" | "final";

interface DevPanelProps {
  stages: { id: string; name: string }[];
  currentStageId: string;
  onJump: (stageId: string, target: DevTarget) => void;
  onReset: () => void;
}

const OPEN_KEY = "hee-goade-mee-dev-panel-open";

function readOpen() {
  try {
    return localStorage.getItem(OPEN_KEY) === "true";
  } catch {
    return false;
  }
}

export default function DevPanel({
  stages,
  currentStageId,
  onJump,
  onReset,
}: DevPanelProps) {
  const [open, setOpen] = useState(readOpen);

  useEffect(() => {
    try {
      localStorage.setItem(OPEN_KEY, String(open));
    } catch {
      // Remembering the panel state is only a convenience.
    }
  }, [open]);

  // Alt+1…5 jumps straight to a stage (the game ignores Alt-combinations).
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!event.altKey) return;
      const index = Number(event.code.replace("Digit", "")) - 1;
      const stage = stages[index];
      if (!stage) return;
      event.preventDefault();
      onJump(stage.id, "walking");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stages, onJump]);

  if (!open) {
    return (
      <button
        className="dev-panel-toggle"
        type="button"
        onClick={() => setOpen(true)}
        title="Dev: etappes wisselen (Alt+1…5)"
      >
        DEV
      </button>
    );
  }

  return (
    <aside className="dev-panel" aria-label="Ontwikkelaarspaneel">
      <header>
        <strong>DEV</strong>
        <span>Alt+1…5</span>
        <button type="button" onClick={() => setOpen(false)} aria-label="Sluiten">
          ×
        </button>
      </header>
      <ol>
        {stages.map((stage, index) => (
          <li key={stage.id}>
            <button
              type="button"
              className={stage.id === currentStageId ? "is-current" : ""}
              onClick={() => onJump(stage.id, "walking")}
            >
              {index + 1}. {stage.name}
            </button>
            <button
              type="button"
              title="Toon de beloning"
              onClick={() => onJump(stage.id, "reward")}
            >
              ★
            </button>
          </li>
        ))}
      </ol>
      <footer>
        <button type="button" onClick={() => onJump(currentStageId, "final")}>
          Eindscherm
        </button>
        <button type="button" onClick={onReset}>
          Reset
        </button>
      </footer>
    </aside>
  );
}
