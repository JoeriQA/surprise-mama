"""Draws a schematic map of every stage, for checking level layouts at a glance.

    npx vite-node tools/dump-levels.ts > levels.json
    python tools/draw-levels.py levels.json out-dir

Platforms are brown (crumble: orange, goal: gold), movers blue with their path, rocks grey, water
blue, spikes red, bouncers pink, enemies and drifters marked with letters, rustpunten green.
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw


def draw(stage: dict, out: Path):
    level = stage["level"]
    W, H = level["width"], level["height"]
    im = Image.new("RGB", (W, H), (225, 240, 250))
    d = ImageDraw.Draw(im)
    for x in range(0, W, 100):
        d.line((x, 0, x, H), fill=(205, 220, 232))
        d.text((x + 2, 2), str(x), fill=(120, 130, 150))
    for y in range(0, H, 50):
        d.line((0, y, W, y), fill=(212, 226, 238))
        d.text((2, y + 2), str(y), fill=(120, 130, 150))
    for w in level.get("water", []):
        d.rectangle((w["x"], w["surface"], w["x"] + w["width"], H), fill=(110, 170, 230))
    for t in level.get("trees", []):
        d.rectangle((t["x"] - 4, t["top"], t["x"] + 4, t["bottom"]), fill=(170, 130, 100))
    platforms = level["platforms"]
    for i, p in enumerate(platforms):
        color = (200, 150, 40) if i == len(platforms) - 1 else (240, 140, 40) if p.get("crumble") else (120, 80, 50)
        bottom = H if p.get("ground") else p["y"] + 6
        d.rectangle((p["x"], p["y"], p["x"] + p["width"], bottom), fill=color)
        if i in level["checkpoints"]:
            d.rectangle((p["x"] + 10, p["y"] - 16, p["x"] + 14, p["y"]), fill=(30, 180, 60))
        d.text((p["x"] + 2, p["y"] + 8), str(i), fill=(255, 255, 255))
    for r in level.get("rocks", []):
        d.rectangle((r["x"], r["y"], r["x"] + r["width"], r["y"] + r["height"]), fill=(130, 130, 140))
    for m in level.get("movers", []):
        x0, y0 = m["x"], m["y"]
        d.rectangle((x0 + min(0, m["dx"]), y0 + min(0, m["dy"]), x0 + max(0, m["dx"]) + m["width"], y0 + max(0, m["dy"]) + 5), outline=(60, 90, 200))
        d.rectangle((x0, y0, x0 + m["width"], y0 + 5), fill=(60, 90, 200))
    for s in level.get("spikes", []):
        d.rectangle((s["x"], s["y"] - 10, s["x"] + s["width"], s["y"]), fill=(220, 40, 40))
    for b in level.get("bouncers", []):
        d.rectangle((b["x"], b["y"], b["x"] + 36, b["y"] + 8), fill=(240, 100, 200))
    for e in level["enemies"]:
        p = platforms[e["platformIndex"]]
        x0 = p["x"] + e["offset"]
        d.line((x0, p["y"] - 4, x0 + e["patrol"] + 16, p["y"] - 4), fill=(200, 0, 0), width=3)
        d.text((x0, p["y"] - 16), e["kind"][0].upper(), fill=(200, 0, 0))
    for f in level.get("drifters", []):
        d.line((f["x"], f["y"], f["x"] + f["dx"], f["y"] + f["dy"]), fill=(150, 0, 150), width=2)
        d.text((f["x"], f["y"] - 12), f["kind"][0].upper(), fill=(150, 0, 150))
    for t in level.get("treats", []):
        d.ellipse((t["x"] - 3, t["y"] - 3, t["x"] + 3, t["y"] + 3), fill=(160, 90, 60))
    d.ellipse((level["startX"] - 4, platforms[0]["y"] - 20, level["startX"] + 4, platforms[0]["y"]), fill=(0, 0, 0))
    im.save(out / f"{stage['id']}.png")


if __name__ == "__main__":
    stages = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8-sig"))
    out = Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    for stage in stages:
        draw(stage, out)
    print("drew", ", ".join(s["id"] for s in stages))
