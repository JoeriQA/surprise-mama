// Dev helper: prints every stage's level as JSON (used by tools/draw-levels.py for map previews).
import { content } from "../src/content/game";

console.log(JSON.stringify(content.stages.map((s) => ({ id: s.id, level: s.level }))));
