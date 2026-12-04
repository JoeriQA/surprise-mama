import { useEffect, useRef, useState } from "react";
import { skyColor, startHike } from "./hike";
import type { Control, Hike, HikeEvent } from "./hike";
import type { TreatCount } from "./progress";
import type { StageContent } from "./types";

interface PlatformerStageProps {
  enabled: boolean;
  stage: StageContent;
  /** 1-based, for the title card shown when the stage starts. */
  stageNumber: number;
  /**
   * Called a moment after Piet drops his sack, so the player sees it fall first, with how many
   * pepernoten were found on the way.
   */
  onSackReleased: (treats: TreatCount) => void;
}

// How long the "Etappe N" title card stays up when a stage starts.
const TITLE_CARD_TIME = 2_400;

// How long to watch the dropped sack (and Johan climbing out of the last one) before the
// reward screen.
const SACK_DELAY = 1_600;
const RESCUE_DELAY = 2_600;

const KEY_CONTROLS: Record<string, Control> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  Space: "jump",
};

const NOTICES: Record<HikeEvent, string> = {
  checkpoint: "Rustpunt bereikt!",
  hit: "Oei! Terug naar het rustpunt.",
  fell: "Plons! Terug naar het rustpunt.",
  swim: "Zwemmen! Tik op springen om omhoog te zwemmen.",
  bump: "Au! Spring bovenóp Piet!",
  bumpSint: "Au! Sinterklaas laat zich niet omduwen. Spring eroverheen!",
  sack: "Piet laat de zak vallen!",
};

export function PlatformerStage({
  enabled,
  stage,
  stageNumber,
  onSackReleased,
}: PlatformerStageProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const hikeRef = useRef<Hike | null>(null);
  const enabledRef = useRef(enabled);
  const onSackReleasedRef = useRef(onSackReleased);
  const [notice, setNotice] = useState<{ id: number; text: string } | null>(
    null,
  );
  const [treats, setTreats] = useState<TreatCount>({ collected: 0, total: 0 });
  const treatsRef = useRef(treats);
  const [showTitle, setShowTitle] = useState(true);

  useEffect(() => {
    treatsRef.current = treats;
  }, [treats]);

  useEffect(() => {
    const timer = setTimeout(() => setShowTitle(false), TITLE_CARD_TIME);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    enabledRef.current = enabled;
    hikeRef.current?.setEnabled(enabled);
  }, [enabled]);

  useEffect(() => {
    onSackReleasedRef.current = onSackReleased;
  }, [onSackReleased]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 1_600);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    canvas.setAttribute(
      "aria-label",
      `Platformspel in ${stage.name}. Pijltjes of WASD om te lopen, spatie of omhoog om te springen.`,
    );
    mount.replaceChildren(canvas);
    let sackTimer: ReturnType<typeof setTimeout> | undefined;
    const hike = startHike(canvas, stage, {
      onEvent: (event) => {
        setNotice((current) => ({
          id: (current?.id ?? 0) + 1,
          text: NOTICES[event],
        }));
        if (event === "sack")
          sackTimer = setTimeout(
            () => onSackReleasedRef.current(treatsRef.current),
            stage.level.sint ? RESCUE_DELAY : SACK_DELAY,
          );
      },
      onTreats: (collected, total) => setTreats({ collected, total }),
    });
    hike.setEnabled(enabledRef.current);
    hikeRef.current = hike;

    return () => {
      clearTimeout(sackTimer);
      hikeRef.current = null;
      hike.destroy();
      mount.replaceChildren();
    };
  }, [stage]);

  // Keys are read from the window so the game keeps responding after
  // overlays or buttons take focus away from the canvas.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!enabledRef.current || event.altKey || event.ctrlKey || event.metaKey)
        return;
      const control = KEY_CONTROLS[event.code];
      if (control) {
        event.preventDefault();
        hikeRef.current?.setControl(control, true);
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      const control = KEY_CONTROLS[event.code];
      if (control) hikeRef.current?.setControl(control, false);
    }
    function releaseAll() {
      for (const control of ["left", "right", "jump"] as const)
        hikeRef.current?.setControl(control, false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", releaseAll);
    };
  }, []);

  function controlButton(control: Control, label: string, icon: string) {
    return (
      <button
        className={`platform-control platform-control--${control}`}
        type="button"
        aria-label={label}
        disabled={!enabled}
        onPointerDown={(event) => {
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          hikeRef.current?.setControl(control, true);
        }}
        onPointerUp={() => hikeRef.current?.setControl(control, false)}
        onPointerCancel={() => hikeRef.current?.setControl(control, false)}
        onLostPointerCapture={() =>
          hikeRef.current?.setControl(control, false)
        }
        onContextMenu={(event) => event.preventDefault()}
      >
        {icon}
      </button>
    );
  }

  return (
    <div className="map-area platformer-area">
      <div className="hike-view">
        <div
          className="platformer-viewport"
          ref={mountRef}
          style={{ background: skyColor(stage.landscape) }}
        />
        {showTitle && (
          <div className="hike-title" aria-hidden="true">
            <span>Etappe {stageNumber}</span>
            <strong>{stage.name}</strong>
          </div>
        )}
        {treats.total > 0 && (
          <p
            className={`hike-treats${treats.collected === treats.total ? " is-complete" : ""}`}
            aria-label={`Pepernoten: ${treats.collected} van ${treats.total}`}
          >
            <span className="hike-treats-icon" aria-hidden="true" />
            {treats.collected}/{treats.total}
          </p>
        )}
        {notice && (
          <p className="hike-notice" key={notice.id} role="status">
            {notice.text}
          </p>
        )}
      </div>
      <div className="map-controls platformer-controls">
        <div className="platformer-pad" aria-label="Platformspel-bediening">
          {controlButton("left", "Loop naar links", "◀")}
          {controlButton("right", "Loop naar rechts", "▶")}
        </div>
        {controlButton("jump", "Spring", "▲ Spring")}
        <p className="control-copy">
          <strong>Spring op Piet en pak zijn zak!</strong>
          Spring ook op beestjes om ze weg te jagen. Raak je er een van opzij,
          dan wacht je laatste rustpunt op je.
        </p>
      </div>
    </div>
  );
}
