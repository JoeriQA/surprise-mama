import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { content } from "./content/game";
import "./App.css";
import {
  isMuted,
  setMuted,
  startMusic,
  stopMusic,
  subscribeMuted,
  unlockAudio,
} from "./game/audio";
import { readProgress, resetProgress, saveProgress } from "./game/progress";
import type { Progress } from "./game/progress";
import type { DevTarget } from "./dev/DevPanel";
import type { TreatCount } from "./game/progress";

type Screen = "title" | "walking" | "reward" | "final";
const stageIds = content.stages.map((stage) => stage.id);
const PlatformerStage = lazy(() =>
  import("./game/PlatformerStage").then((module) => ({
    default: module.PlatformerStage,
  })),
);
// Only loaded by `npm run dev`; Vite drops this branch from production builds.
const DevPanel = import.meta.env.DEV ? lazy(() => import("./dev/DevPanel")) : null;

function App() {
  const [progress, setProgress] = useState(() => readProgress(stageIds));
  const allComplete =
    progress.completedStageIds.length === content.stages.length;
  const stage =
    content.stages.find((item) => item.id === progress.currentStageId) ??
    content.stages[0];
  const stageIndex = content.stages.findIndex((item) => item.id === stage.id);
  const currentStageComplete = progress.completedStageIds.includes(stage.id);
  const [screen, setScreen] = useState<Screen>(() => {
    if (allComplete) return "final";
    if (currentStageComplete) return "reward";
    return progress.started ? "walking" : "title";
  });
  const [mapKey, setMapKey] = useState(0);
  // Pepernoten eaten per stage are saved with the progress, so the totals survive a reload.
  const stageTreats = progress.treats?.[stage.id];
  const eatenTotal = Object.values(progress.treats ?? {}).reduce(
    (sum, t) => sum + t.collected,
    0,
  );
  const muted = useSyncExternalStore(subscribeMuted, isMuted);

  // Browsers only allow sound after a click or key press.
  useEffect(() => {
    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);
    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
  }, []);

  // The song plays from the moment the hike starts until Anita is back on the title screen.
  useEffect(() => {
    if (screen === "title") stopMusic();
    else startMusic();
  }, [screen]);

  function updateProgress(nextProgress: Progress) {
    saveProgress(nextProgress);
    setProgress(nextProgress);
  }

  function beginRoute() {
    updateProgress({ ...progress, started: true });
    setScreen("walking");
  }

  function completeStage(treats?: TreatCount) {
    if (progress.completedStageIds.includes(stage.id)) return;
    updateProgress({
      ...progress,
      completedStageIds: [...progress.completedStageIds, stage.id],
      treats: treats ? { ...progress.treats, [stage.id]: treats } : progress.treats,
    });
    setScreen("reward");
  }

  function continueRoute() {
    const nextStage = content.stages.find(
      (item) => !progress.completedStageIds.includes(item.id),
    );
    if (!nextStage) {
      setScreen("final");
      return;
    }
    updateProgress({
      ...progress,
      currentStageId: nextStage.id,
      started: true,
    });
    setMapKey((key) => key + 1);
    setScreen("walking");
  }

  // Dev panel: jump to any stage/screen, with earlier stages marked complete so the
  // reward screens look as they would in a real playthrough.
  function devJump(stageId: string, target: DevTarget) {
    const index = stageIds.indexOf(stageId);
    const completedUpTo = target === "reward" ? index + 1 : index;
    updateProgress({
      version: 2,
      currentStageId: stageId,
      completedStageIds:
        target === "final" ? stageIds : stageIds.slice(0, completedUpTo),
      started: true,
    });
    setMapKey((key) => key + 1);
    setScreen(target);
  }

  function startOver() {
    resetProgress();
    setProgress({
      version: 2,
      currentStageId: stageIds[0] ?? "forest",
      completedStageIds: [],
      started: false,
    });
    setMapKey((key) => key + 1);
    setScreen("title");
  }

  return (
    <div className="page-shell">
      <header className="topbar">
        <a className="wordmark" href="#start" aria-label="Hee goade mee, start">
          <span className="wordmark-mark" aria-hidden="true">
            ✳
          </span>
          Hee goade mee
        </a>
        <button
          className="sound-toggle"
          type="button"
          aria-pressed={!muted}
          aria-label={muted ? "Geluid aanzetten" : "Geluid uitzetten"}
          title={muted ? "Geluid aanzetten" : "Geluid uitzetten"}
          onClick={() => setMuted(!muted)}
        >
          <span aria-hidden="true">{muted ? "🔇" : "🔊"}</span>
        </button>
      </header>

      <main className="game-main" id="start">
        <div className="stage-heading">
          <div>
            <p className="eyebrow">Sinterklaaswandeling · 2026</p>
            <h1>{content.title}</h1>
          </div>
          <p className="stage-name">
            <span className="stage-number">
              {String(stageIndex + 1).padStart(2, "0")}
            </span>
            {stage.name}
          </p>
        </div>

        <section className="game-frame" aria-label="Wandelspel">
          {screen === "title" ? (
            <div
              className={`platformer-viewport stage-preview stage-preview--${stage.landscape}`}
              aria-hidden="true"
            />
          ) : (
            <Suspense
              fallback={
                <div
                  className="platformer-viewport platformer-loading"
                  role="status"
                >
                  Even het wandelpad klaarzetten…
                </div>
              }
            >
              <PlatformerStage
                key={`${mapKey}-${stage.id}`}
                stage={stage}
                stageNumber={stageIndex + 1}
                enabled={screen === "walking"}
                onSackReleased={completeStage}
              />
            </Suspense>
          )}

          {screen === "title" && (
            <div className="screen-overlay">
              <section
                className="story-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="intro-title"
              >
                <div
                  className="story-scene"
                  role="img"
                  aria-label="Piet sluipt achter Johan aan en houdt een open zak boven zijn hoofd terwijl Sinterklaas toekijkt; daarna zit Johan in de zak en gaan Piet en Sinterklaas met hem op weg naar Spanje"
                  style={{
                    backgroundImage: `url(${import.meta.env.BASE_URL}assets/sprites/ontvoering.png)`,
                  }}
                />
                <p className="panel-kicker">
                  Vijf etappes · één reddingsactie
                </p>
                <h2 id="intro-title">Johan is ontvoerd!</h2>
                <p>{content.intro}</p>
                <button
                  className="primary-button"
                  type="button"
                  onClick={beginRoute}
                >
                  Ga Johan redden <span aria-hidden="true">↗</span>
                </button>
                <p className="saved-note">
                  Je voortgang wordt vanzelf bewaard.
                </p>
              </section>
            </div>
          )}

          {screen === "reward" && (
            <div className="screen-overlay">
              <section
                className="story-panel reward-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="reward-title"
              >
                <div className="stamp-art" aria-hidden="true">
                  <span>✳</span>
                  <small>
                    WANDEL
                    <br />
                    STEMPEL
                  </small>
                </div>
                <p className="panel-kicker">
                  Etappe {stageIndex + 1} · {stage.stampName}
                </p>
                <h2 id="reward-title">{stage.rewardTitle}</h2>
                <p>{stage.rewardText}</p>
                {stageTreats && stageTreats.total > 0 && (
                  <p
                    className={`treat-tally${stageTreats.collected === stageTreats.total ? " is-complete" : ""}`}
                  >
                    {stageTreats.collected === stageTreats.total
                      ? `Alle ${stageTreats.total} pepernoten opgegeten!`
                      : `${stageTreats.collected} van de ${stageTreats.total} pepernoten opgegeten`}
                  </p>
                )}
                <div className="reward-actions">
                  <button
                    className="primary-button"
                    type="button"
                    onClick={continueRoute}
                  >
                    {stageIndex === content.stages.length - 1
                      ? "Naar huis!"
                      : "Achter Johan aan"}
                    <span aria-hidden="true">→</span>
                  </button>
                  <button
                    className="text-button"
                    type="button"
                    onClick={startOver}
                  >
                    Opnieuw beginnen
                  </button>
                </div>
              </section>
            </div>
          )}

          {screen === "final" && (
            <div className="screen-overlay">
              <section
                className="story-panel reward-panel final-panel"
                role="dialog"
                aria-modal="true"
                aria-labelledby="final-title"
              >
                <div
                  className="story-scene"
                  role="img"
                  aria-label="Anita en Johan proosten met een biertje en een bord bitterballen op het terras van het boscafé"
                  style={{
                    backgroundImage: `url(${import.meta.env.BASE_URL}assets/sprites/boscafe.png)`,
                  }}
                />
                <p className="panel-kicker">Vijf zakken · één Johan</p>
                <h2 id="final-title">{content.finalTitle}</h2>
                <p>{content.finalText}</p>
                {eatenTotal > 0 && (
                  <p className="treat-tally">
                    Onderweg {eatenTotal} pepernoten opgegeten. Smakelijk!
                  </p>
                )}
                <button
                  className="text-button"
                  type="button"
                  onClick={startOver}
                >
                  Speel nog eens
                </button>
              </section>
            </div>
          )}
        </section>

        <footer className="game-footer">
          <p>
            <span className="keycap">WASD</span> of pijltjes om te lopen{" "}
            <span className="footer-divider">·</span>{" "}
            <span className="keycap">SPATIE</span> om te springen{" "}
            <span className="footer-divider">·</span> spring op Piet om de
            zak te pakken
          </p>
          <p className="footer-stage">{stage.subtitle}</p>
        </footer>
      </main>
      <div className="page-decor" aria-hidden="true">
        <span>✳</span>
        <span>✳</span>
        <span>✳</span>
      </div>
      {DevPanel && (
        <Suspense fallback={null}>
          <DevPanel
            stages={content.stages}
            currentStageId={stage.id}
            onJump={devJump}
            onReset={startOver}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
