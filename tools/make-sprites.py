"""Generate the hiker and Piet sprite sheets in the Kenney Pixel Platformer style.

Edit the pixel grids below (one character per pixel, "." is transparent), then run:

    python tools/make-sprites.py

Each frame is 24x24. The dark Kenney outline is added automatically around every
filled pixel, so grids only describe the fill. Requires Pillow (pip install pillow).
"""

from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "public" / "assets" / "sprites"
SIZE = 24
LEFT = 4  # grids are 16 wide, centred in the 24px frame
TOP = 2  # 21 rows, so the outline under the feet lands on the last pixel row
OUTLINE = "#434a5f"
EMPTY = "................"  # a blank grid row

# Mama on a hike: shoulder-length blonde hair, a coral top, jean shorts, hiking boots and a
# small backpack.
HIKER_COLORS = {
    "Y": "#fee481",  # blonde hair
    "y": "#f4b41b",  # hair shade
    "S": "#f4cca1",  # skin
    "s": "#eea160",  # skin shade
    "E": "#434a5f",  # eye
    "M": "#cb815e",  # mouth
    "T": "#fc683b",  # top
    "t": "#dd442c",  # top shade
    "B": "#34995e",  # backpack
    "b": "#346547",  # backpack shade
    "D": "#1490c3",  # jean shorts
    "K": "#6f3e43",  # hiking boots
}

HIKER_TOP = [
    ".....YYYYYY.....",
    "....YYYYYYYY....",
    "...YYYYYYYYYY...",
    "...YYYYYYYYYYY..",
    "..YYYYySSSSSY...",
    "..YYYYSSSSSSS...",
    "..YYYySSSSEES...",
    "..YYYySSSSEES...",
    "..YYYySSSSSSSS..",
    "..YYYyySSSSMM...",
    "..YYYyy.sssss...",
    "...YYyyTTTTT....",
    "..BBTTTTTTTTT...",
    "..BBtTTTTTTTTS..",
    "..bbtTTTTTTTTS..",
    "....tttttttt....",
    "....DDDDDDDDD...",
]

HIKER_FRAMES = {
    "idle": HIKER_TOP
    + [
        "....DDDD.DDDD...",
        ".....SSS.SSS....",
        ".....KKK.KKK....",
        "....KKKK.KKKK...",
    ],
    "walk": HIKER_TOP
    + [
        "...DDDD..DDDD...",
        "....SSS...SSS...",
        "...KKK.....KKK..",
        "..KKKK.....KKKK.",
    ],
    "jump": HIKER_TOP
    + [
        "....DDDD.DDDD...",
        "...SSSS..SSS....",
        "..KKKK...KKK....",
        ".........KKKK...",
    ],
}

PIET_COLORS = {
    "W": "#ffffff",  # feather, collar
    "w": "#dce1e7",  # collar shade
    "C": "#87495c",  # cap
    "c": "#6f3e43",  # cap band
    "r": "#6f3e43",  # curls
    "S": "#f4cca1",  # skin
    "d": "#959ab1",  # soot smudge
    "E": "#434a5f",  # eye
    "M": "#cb815e",  # mouth
    "Y": "#f4b41b",  # yellow half
    "y": "#d79905",
    "O": "#fc683b",  # red half
    "o": "#dd442c",
    "K": "#6f3e43",  # shoes
}

PIET_HEAD = [
    "...........WW...",
    "..........WW....",
    "....CCCCCCW.....",
    "..CCCCCCCCCCC...",
    ".CCCCCCCCCCCCC..",
    "..cccccccccccc..",
    "..rSSSSSSSSSSr..",
    "..rSSESSSSESSr..",
    "..rSSESSSSESSr..",
    "..rSdSSSSSSdSr..",
    "...SSSSMMSSSS...",
]

PIET_LEGS = [
    "..yyyyyyoooooo..",
    "...OOOO..YYYY...",
    "...OOOO..YYYY...",
    "...KKKK..KKKK...",
]

PIET_BODY = [
    "....SSSSSSSS....",
    "..WWWWWWWWWWWW..",
    ".WwWwWwWwWwWwWW.",
    ".SYYYYYYOOOOOOS.",
    ".SYYYYYYOOOOOOS.",
    "..YYYYYYOOOOOO..",
]

# Frames: idle, wave, walk, dizzy (after Anita jumps on him).
PIET_FRAMES = {
    "idle": PIET_HEAD + PIET_BODY + PIET_LEGS,
    "wave": PIET_HEAD
    + [
        "....SSSSSSSS...S",
        "..WWWWWWWWWWWW.S",
        ".WwWwWwWwWwWwWWO",
        ".SYYYYYYOOOOOOO.",
        ".SYYYYYYOOOOOO..",
        "..YYYYYYOOOOOO..",
    ]
    + PIET_LEGS,
    "walk": PIET_HEAD
    + PIET_BODY
    + [
        "..yyyyyyoooooo..",
        "..OOOO....YYYY..",
        ".OOOO......YYYY.",
        ".KKKK......KKKK.",
    ],
    "dizzy": PIET_HEAD[:7]
    + [
        "..rSSSSSSSSSSr..",
        "..rSEESSSEESSr..",
        "..rSdSSSSSSdSr..",
        "...SSSSMMSSSS...",
    ]
    + PIET_BODY
    + PIET_LEGS,
}


JELLYFISH_COLORS = {
    "P": "#ec84a5",  # bell rim
    "L": "#ff9aba",  # bell
    "W": "#ffcbda",  # highlight
    "E": "#434a5f",  # eyes
    "M": "#87495c",  # mouth
    "T": "#ff9aba",  # tentacles
}

JELLYFISH_BELL = [
    ".....PPPPPP.....",
    "...PPLLLLLLPP...",
    "..PLLWWLLLLLLP..",
    ".PLLWLLLLLLLLLP.",
    ".PLLLLELLLELLLP.",
    ".PLLLLELLLELLLP.",
    ".PLLLLLLMLLLLLP.",
    ".PPPPPPPPPPPPPP.",
]

JELLYFISH_FRAMES = {
    "a": JELLYFISH_BELL
    + [
        "..T...T..T...T..",
        "..T...T..T...T..",
        "...T..T...T.T...",
        "...T...T..T.T...",
        "..T....T.T...T..",
    ],
    "b": JELLYFISH_BELL
    + [
        "..T...T..T...T..",
        "...T..T...T..T..",
        "...T...T..T...T.",
        "..T....T.T....T.",
        "..T...T..T...T..",
    ],
}


BIRD_COLORS = {
    "W": "#ffffff",  # body
    "w": "#dce1e7",  # belly shade
    "G": "#959ab1",  # wings
    "E": "#434a5f",  # eye
    "O": "#f4b41b",  # beak
}

BIRD_FRAMES = {
    "up": [
        "......GG........",
        ".....GGG........",
        "....GGGG....WW..",
        "...WWWWWWWWWWWE.",
        "..WWWWWWWWWWWWWO",
        "...wwWWWWWWWWW..",
        ".....wwwwwww....",
    ],
    "down": [
        "................",
        "................",
        "............WW..",
        "...WWWWWWWWWWWE.",
        "..WWWWWWWWWWWWWO",
        "...wwGGGGWWWWW..",
        ".....GGGGwww....",
        "......GG........",
    ],
}

PEPERNOOT_COLORS = {
    "B": "#cb815e",  # dough
    "b": "#9f5a52",  # spots
    "L": "#f4ac66",  # highlight
}

PEPERNOOT_FRAMES = {
    # Padded so the cookie sits in the middle of the 24px frame.
    "cookie": ["................"] * 6
    + [
        "......BBBB......",
        ".....BLLBBBB....",
        "....BLBBBbBBB...",
        "....BbBBBBBBB...",
        "....BBBBBBbBB...",
        "....BBbBBBBBB...",
        ".....BBBBbBB....",
        "......BBBB......",
    ],
}


# Johan, Anita's husband, waiting in the last sack. Short shaven grey hair, a blue shirt, jean
# shorts and hiking boots.
JOHAN_COLORS = {
    "H": "#959ab1",  # short grey hair
    "h": "#dce1e7",  # hair highlight
    "S": "#f4cca1",  # skin
    "s": "#eea160",  # skin shade
    "E": "#434a5f",  # eye
    "M": "#cb815e",  # mouth
    "B": "#2cc5f6",  # blue shirt
    "b": "#1490c3",  # shirt shade
    "D": "#425e7f",  # jean shorts
    "K": "#6f3e43",  # hiking boots
}

# A close-cropped cap of grey hair hugging the head.
JOHAN_HEAD = [
    "................",
    "......HHHHH.....",
    ".....HhHHhHH....",
    "....HHSSSSSSS...",
    "....HSSSSSSSS...",
    "....HSSSSSEES...",
    "....HSSSSSEES...",
    "....SSSSSSSSSS..",
    "....sSSSSSMMS...",
    ".....sSSSSSS....",
]
# Jean shorts, bare legs and chunky hiking boots, like Anita's.
JOHAN_LEGS = [
    ".....DDD.DDD....",
    ".....SSS.SSS....",
    ".....KKK.KKK....",
    "....KKKK.KKKK...",
]

# Frames: idle, cheering with both arms up.
JOHAN_FRAMES = {
    "idle": JOHAN_HEAD
    + [
        "......sssss.....",
        ".....BBBBBBB....",
        "....BBBBBBBBB...",
        "...SBBBBBBBBBS..",
        "...SBbBBBBBBBS..",
        "....bBBBBBBBb...",
        "....DDDDDDDDD...",
    ]
    + JOHAN_LEGS,
    "cheer": JOHAN_HEAD
    + [
        "..S...sssss...S.",
        "..SB.BBBBBBB.BS.",
        "...BBBBBBBBBBB..",
        "....BBBBBBBBB...",
        "....BbBBBBBBB...",
        "....bBBBBBBBb...",
        "....DDDDDDDDD...",
    ]
    + JOHAN_LEGS,
}

# Piet's jute sack: tied shut on his back, or lying open on the ground.
SACK_COLORS = {
    "S": "#cb815e",  # jute
    "s": "#9f5a52",  # jute shade
    "K": "#6f3e43",  # rope
}

SACK_FRAMES = {
    "closed": [EMPTY] * 8
    + [
        "......KK........",
        ".....KKKK.......",
        "......SS........",
        ".....SSSS.......",
        "....SSSSSS......",
        "...SSSsSSSS.....",
        "..SSSSSSSsSS....",
        "..SSsSSSSSSS....",
        "..SSSSSSsSSS....",
        "...SSSSSSSS.....",
        "....ssssss......",
    ],
    "open": [EMPTY] * 16
    + [
        "...KK...........",
        "..SSSSSSSSSSS...",
        ".SSsSSSSSsSSSS..",
        ".SSSSSSSSSSSsS..",
        "..sssssssssss...",
    ],
}

# Sinterklaas: mitre, white beard, red cape over a white robe, golden crozier. 32px frames,
# drawn facing right; the game flips him to face Anita.
SINT_COLORS = {
    "M": "#dd442c",  # mitre
    "G": "#f4b41b",  # gold
    "S": "#f4cca1",  # skin
    "E": "#434a5f",  # eye
    "W": "#ffffff",  # beard
    "R": "#dd442c",  # cape
    "r": "#fc683b",  # cape highlight
    "A": "#ffffff",  # robe
    "a": "#dce1e7",  # robe shade
    "Y": "#f4b41b",  # crozier
    "K": "#6f3e43",  # shoes
    "C": "#cb815e",  # pepernoot in his raised hand
}

SINT_IDLE = [
    "...................YYY..",
    "..........MM......Y...Y.",
    ".........MMMM.....Y...Y.",
    "........MMGMMM....Y..Y..",
    ".......MMGGGMMM...Y.....",
    ".......MMMGMMMM...Y.....",
    "......GGGGGGGGGG..Y.....",
    "......SSSSSSSSSS..Y.....",
    "......SSSSSSSEES..Y.....",
    "......SSSSSSSSSSS.Y.....",
    ".....WWSSSSSSSSWW.Y.....",
    ".....WWWWWWWWWWWW.Y.....",
    ".....WWWWWWWWWWWW.Y.....",
    "....RWWWWWWWWWWWWRY.....",
    "...RRRWWWWWWWWWWRRY.....",
    "...RRRRWWWWWWWWRRSY.....",
    "...RRRRAWWWWWWARRSY.....",
    "...RRRRAAWWWWAARRRY.....",
    "...RrRRAAAAAAAARRRY.....",
    "...RrRRAAAGAAAARRRY.....",
    "...RrRRAAGGGAAARRRY.....",
    "...RrRRAAAGAAAARRRY.....",
    "...RrRRAAAAAAAARRRY.....",
    "...RrRRAaAAAAAaRRRY.....",
    "...RRRRAaAAAAAaRRRY.....",
    "...RRRRAAAAAAAARRRY.....",
    "...RRRRAAAAAAAARRRY.....",
    "....RRRAAAAAAAARRRY.....",
    "......KKKK.KKKK...Y.....",
    "......KKKK.KKKK...Y.....",
]


def with_pixels(grid: list[str], pixels: dict[tuple[int, int], str]) -> list[str]:
    rows = [list(row) for row in grid]
    for (y, x), key in pixels.items():
        rows[y][x] = key
    return ["".join(row) for row in rows]


SINT_FRAMES = {
    "idle": SINT_IDLE,
    # Throwing: the arm behind him swings high over his shoulder, a pepernoot in his hand.
    "throw": with_pixels(
        SINT_IDLE,
        {
            (13, 4): "R",
            (12, 4): "R",
            (11, 3): "R",
            (10, 3): "R",
            (9, 3): "R",
            (8, 3): "R",
            (7, 3): "S",
            (6, 3): "S",
            (5, 2): "C",
            (5, 3): "C",
            (4, 2): "C",
            (4, 3): "C",
            (4, 4): "C",
            (5, 4): "C",
        },
    ),
}


def hex_rgba(value: str) -> tuple[int, int, int, int]:
    value = value.lstrip("#")
    return (int(value[0:2], 16), int(value[2:4], 16), int(value[4:6], 16), 255)


def draw_frame(
    grid: list[str],
    colors: dict[str, str],
    size: int = SIZE,
    left: int = LEFT,
    top: int = TOP,
) -> Image.Image:
    width = size - 2 * left
    assert all(len(row) == width for row in grid), f"every grid row must be {width} wide"
    frame = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, key in enumerate(row):
            if key != ".":
                frame.putpixel((left + x, top + y), hex_rgba(colors[key]))
    outlined = frame.copy()
    for y in range(size):
        for x in range(size):
            if frame.getpixel((x, y))[3]:
                continue
            neighbours = [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)]
            if any(
                0 <= nx < size and 0 <= ny < size and frame.getpixel((nx, ny))[3]
                for nx, ny in neighbours
            ):
                outlined.putpixel((x, y), hex_rgba(OUTLINE))
    return outlined


def write_sheet(
    name: str,
    frames: dict[str, list[str]],
    colors: dict[str, str],
    size: int = SIZE,
    left: int = LEFT,
    top: int = TOP,
):
    sheet = Image.new("RGBA", (size * len(frames), size), (0, 0, 0, 0))
    for index, grid in enumerate(frames.values()):
        sheet.alpha_composite(draw_frame(grid, colors, size, left, top), (index * size, 0))
    OUT.mkdir(parents=True, exist_ok=True)
    sheet.save(OUT / f"{name}.png")
    print(f"wrote {OUT / name}.png ({', '.join(frames)})")


# ---------------------------------------------------------------------------------------------
# Critters: patrolling and flying hazards (24x24 frames, same grid format as the characters).
# ---------------------------------------------------------------------------------------------

CRITTER_COLORS = {
    "Y": "#f4b41b",  # bee body
    "b": "#434a5f",  # bee stripes, crab/crow eyes
    "x": "#d5eaff",  # wings
    "X": "#ffffff",  # wing shine, crow eye
    "R": "#dd442c",  # crab shell
    "r": "#fc683b",  # crab highlight
    "K": "#4c5466",  # crow feathers
    "k": "#747a90",  # crow wing
    "O": "#f4b41b",  # crow beak and legs
}

BEE_BODY = [
    "....YYbbYYbbYY..",
    "..bYYYbbYYbbYbY.",
    "...YYYbbYYbbYYY.",
    "....YYbbYYbbYY..",
    ".....b.....b....",
]
# Bees are padded so their body sits around the frame's centre (they also fly as drifters).
CRITTER_FRAMES = {
    "bee-a": [EMPTY] * 3
    + [
        ".....xxx.xxx....",
        "....xXXXxXXXx...",
        ".....xxxxxxx....",
    ]
    + BEE_BODY,
    "bee-b": [EMPTY] * 4
    + [
        "......xx.xx.....",
        ".....xXXxXXx....",
    ]
    + BEE_BODY,
    # Crabs and crows stand on the bottom of the frame.
    "crab-a": [EMPTY] * 12
    + [
        "..RR........RR..",
        ".RrR........RrR.",
        ".RRR..b..b..RRR.",
        "..R...R..R...R..",
        "...RRRRRRRRRR...",
        "..RRrrrrrrrrRR..",
        "..RRRRRRRRRRRR..",
        "...R.R....R.R...",
        "..R..R....R..R..",
    ],
    "crab-b": [EMPTY] * 12
    + [
        "................",
        ".RR..........RR.",
        ".RrR..b..b..RrR.",
        "..RR..R..R..RR..",
        "...RRRRRRRRRR...",
        "..RRrrrrrrrrRR..",
        "..RRRRRRRRRRRR..",
        "..R.R......R.R..",
        ".R...R....R...R.",
    ],
    "crow-a": [EMPTY] * 12
    + [
        "........KKK.....",
        ".......KKKXbO...",
        "..KK..KKKKKKOO..",
        ".KKKKKKKKKKK....",
        "..KKKKKKKKKK....",
        "...KkkkkKKK.....",
        "....KKKKKK......",
        ".....O..O.......",
        "....OO..OO......",
    ],
    "crow-b": [EMPTY] * 12
    + [
        "................",
        "........KKK.....",
        "..KK..KKKKXbO...",
        ".KKKKKKKKKKKOO..",
        "..KKKKKKKKKK....",
        "...KkkkkKKK.....",
        "....KKKKKK......",
        "......OO........",
        ".....O..O.......",
    ],
}

# ---------------------------------------------------------------------------------------------
# Props: 18x18 tiles that replace Kenney tiles which didn't fit the landscapes. Pieces that
# join up horizontally are filled to the tile edge, so the outline only appears on open sides.
# The frame order here is the PROPS table in src/game/hike.ts.
# ---------------------------------------------------------------------------------------------

TILE = 18
PROP_COLORS = {
    "W": "#9f5a52",  # wood / bark
    "w": "#6f3e43",  # dark wood
    "L": "#cb815e",  # light wood
    "h": "#f4ac66",  # wood highlight
    "G": "#5ad28c",  # leaves
    "g": "#34995e",  # leaf shade
    "d": "#346547",  # deep leaf shade
    "l": "#86f6bb",  # leaf highlight
    "P": "#cb815e",  # planks
    "p": "#9f5a52",  # plank grain
    "E": "#434a5f",  # nails, dark details
    "R": "#dd442c",  # red
    "r": "#fc683b",  # light red
    "X": "#ffffff",  # white
    "x": "#dce1e7",  # light grey
    "B": "#1490c3",  # boat hull blue
    "b": "#425e7f",  # dark blue
    "S": "#959ab1",  # stone
    "s": "#747a90",  # stone shade / mortar
    "T": "#dce1e7",  # stone highlight
    "Y": "#fff6e2",  # cactus spines
    "F": "#ff9aba",  # flower pink
    "V": "#a05a9e",  # heather
    "v": "#7a3f78",  # heather shade
    "u": "#d08ad0",  # heather highlight
    "K": "#b5c96a",  # beach grass
    "k": "#7f9a3f",  # beach grass shade
    "Q": "#ffcbda",  # shell
    "q": "#ec84a5",  # shell ridges
    "M": "#f6d6a8",  # mushroom underside
}


def blank():
    return [["." for _ in range(TILE)] for _ in range(TILE)]


def from_rows(rows: list[str], top: int = 0) -> list[list[str]]:
    """A tile from hand-drawn rows (18 wide), placed starting at `top`."""
    assert all(len(row) == TILE for row in rows), "prop rows must be 18 wide"
    tile = blank()
    for y, row in enumerate(rows):
        tile[top + y] = list(row)
    return tile


def mirrored(tile):
    return [list(reversed(row)) for row in tile]


def split(wide, count):
    """Cuts a wide drawing (list of rows) into `count` 18px tiles."""
    return [[row[i * TILE : (i + 1) * TILE] for row in wide] for i in range(count)]


# Branches: a 6px-thick bough at rows 6-11 (the standing surface is row 6).
BRANCH_STUB = from_rows(
    [
        "..LLLLLLLLLLLLLLLL",
        ".hWWWWWWWWWWWWWWWW",
        ".hwWWWwWWWWWwWWWWW",
        ".hWWWWWWWwWWWWWWWW",
        ".hwWWWWWWWWWWWwWWW",
        "..wwwwwwwwwwwwwwww",
    ],
    top=6,
)
BRANCH_MID = from_rows(
    [
        "..........GG......",
        ".........GGgG.....",
        "..........wG......",
        "LLLLLLLLLLwLLLLLLL",
        "WWWWWWWWWWWWWWWWWW",
        "WWwWWWWWWWWWWwWWWW",
        "WWWWWWwWWWWWWWWWWW",
        "WWWWWWWWWWWWwWWWWW",
        "wwwwwwwwwwwwwwwwww",
    ],
    top=3,
)
BRANCH_TIP = from_rows(
    [
        ".............GG...",
        "...........GGGGG..",
        "..........GGlGGGG.",
        "..........GGGGgGG.",
        "LLLLLLLLLLGGGgGGd.",
        "WWWWWWWWWWWGgGGd..",
        "WWwWWWWWWWWWgdd...",
        "WWWWWWWWWWw.......",
        "WWWWWWWWw.........",
        "wwwwwwww..........",
    ],
    top=2,
)


def canopy(part: str, bottom: bool):
    """Leafy treetop built from overlapping round leaf clumps, lit from the top left.

    The top row of tiles has a scalloped top edge (the standing surface); the bottom row has a
    rounded, sagging underside. Clumps repeat every 18px so middle tiles join seamlessly.
    """
    tile = blank()
    # (x, y, radius) clump centres within one 18px period, plus neighbours so edges wrap.
    clumps = (
        [(4, 9, 5), (13, 9, 5), (0, 15, 4), (9, 15, 4), (18, 15, 4), (4, 4, 4), (13, 4, 4)]
        if not bottom
        else [(0, 1, 5), (9, 1, 5), (18, 1, 5), (4, 6, 5), (13, 6, 5), (8, 10, 4), (17, 10, 3), (0, 10, 3)]
    )
    for y in range(TILE):
        for x in range(TILE):
            # Rounded ends: trim the outer columns of the end tiles.
            edge = x if part == "left" else TILE - 1 - x
            if part != "mid" and edge < 4:
                if bottom and y > 4 + edge * 2:
                    continue
                if not bottom and y < 6 - edge:
                    continue
            shade = None
            for cx, cy, r in clumps:
                dx, dy = x - cx, y - cy
                distance = dx * dx + dy * dy
                if distance <= r * r:
                    # Only the clump's rim is lit (top left) or shaded (bottom right).
                    rim = distance >= (r - 1.5) ** 2
                    if rim and dx + dy < -1:
                        shade = "l"
                    elif rim and dx + dy > 1:
                        shade = "g"
                    else:
                        shade = "G"
            if shade is None and not bottom and y >= 6:
                shade = "g"  # gaps between clumps read as shadow
            if shade is None and bottom and y <= 6:
                shade = "g"
            if shade:
                tile[y][x] = shade
    return tile


def boards(part: str, rows_top: int = 1, depth: int = 6, under: str = "p"):
    """Wooden boards with grain, seams and nails; used for planks."""
    tile = blank()
    for y in range(rows_top, rows_top + depth + 2):
        for x in range(TILE):
            if part == "left" and x == 0 and y in (rows_top, rows_top + depth + 1):
                continue
            if part == "right" and x == TILE - 1 and y in (rows_top, rows_top + depth + 1):
                continue
            if y >= rows_top + depth:
                tile[y][x] = under
            elif x % 9 == 0:
                tile[y][x] = "p"
            elif y == rows_top + 3 and x % 4 == 1:
                tile[y][x] = "p"
            else:
                tile[y][x] = "h" if y == rows_top else "P"
    for seam in range(0, TILE, 9):
        if seam + 1 < TILE:
            tile[rows_top + 1][seam + 1] = "E"
            tile[rows_top + depth - 1][seam + 1] = "E"
    return tile


def log(part: str):
    """A floating log, 10px thick, with cut rings at the ends."""
    tile = blank()
    for y in range(1, 11):
        for x in range(TILE):
            tile[y][x] = "L" if y <= 2 else ("w" if (x + y * 3) % 7 == 0 or y == 10 else "W")
    if part != "mid":
        ring = [
            "..LLLL..",
            ".LhhhhL.",
            "LhLLLLhL",
            "LhLwwLhL",
            "LhLwwLhL",
            "LhLLLLhL",
            ".LhhhhL.",
            "..LLLL..",
        ]
        for y in range(1, 11):
            for x in range(4):
                tile[y][x] = "."
        for ry, row in enumerate(ring):
            for rx, c in enumerate(row):
                if c != ".":
                    tile[2 + ry][rx] = c
        tile[1][4] = tile[10][4] = "."
        if part == "right":
            tile = mirrored(tile)
    return tile


def buoy():
    """A round red-and-white float, 36px wide, with a white band and a flat-ish top to stand on."""
    rows = []
    for y in range(TILE):
        row = []
        for x in range(2 * TILE):
            # A pill shape: rounded ends, slightly fuller at the waterline.
            nx, ny = (x - 17.5) / 17, (y - 8) / 7.5
            inside = nx * nx * nx * nx + ny * ny * ny * ny <= 1 and 1 <= y <= 15
            if not inside:
                row.append(".")
            elif y <= 2:
                row.append("X" if y == 2 else "x")
            elif 7 <= y <= 9:
                row.append("X")
            elif y >= 13:
                row.append("R" if x % 2 else "R")
            else:
                row.append("r" if y == 3 or y == 10 else "R")
        rows.append(row)
    # A small shine on the top-left.
    rows[4][6] = rows[4][7] = rows[5][6] = "r"
    return split(rows, 2)


def boat(part: str):
    """Deck planks on top of a blue-and-white hull; the bow is on the right."""
    tile = blank()
    for y in range(1, 15):
        for x in range(TILE):
            if part == "right" and x > TILE - 1 - max(0, (y - 2)) * 1.3:
                continue
            if part == "left" and x < max(0, y - 9):
                continue
            if y <= 3:
                tile[y][x] = "h" if y == 1 else ("p" if x % 6 == 0 else "P")
            elif y <= 6:
                tile[y][x] = "X"
            elif y <= 8:
                tile[y][x] = "R"
            else:
                tile[y][x] = "b" if y >= 13 else "B"
    if part == "mid":
        tile[5][8] = tile[5][9] = "b"  # porthole
    return tile


def stone(column: str, row: str):
    """Grey breakwater blocks. column/row are 'first', 'mid' or 'last' within the wall."""
    tile = blank()
    for y in range(TILE):
        for x in range(TILE):
            course = y // 6
            joint = (x + (3 if course % 2 else 0)) % 9 == 0
            if y % 6 == 5 or joint:
                tile[y][x] = "s"
            elif y % 6 == 0 or (x + (3 if course % 2 else 0)) % 9 == 1:
                tile[y][x] = "T"
            else:
                tile[y][x] = "S"
    for y in range(TILE):
        if column == "first":
            tile[y][0] = "E"
        if column == "last":
            tile[y][TILE - 1] = "E"
    if row == "first":
        tile[0] = ["E"] * TILE
    if row == "last":
        tile[TILE - 1] = ["E"] * TILE
    return tile


def trunk(roots: bool):
    tile = blank()
    for y in range(TILE):
        spread = max(0, y - 11) if roots else 0
        for x in range(4 - spread, 14 + spread):
            if not 0 <= x < TILE:
                continue
            # Vertical bark streaks with a few breaks, lit from the left.
            streak = (x == 7 and y % 7 != 3) or (x == 10 and (y + 3) % 6 != 0)
            if x == 4 - spread:
                tile[y][x] = "L"
            elif streak or x == 13 + spread:
                tile[y][x] = "w"
            else:
                tile[y][x] = "W"
    return tile


def mushroom():
    """A rounded red cap with white dots, 36px wide (stem is drawn by the game)."""
    rows = []
    for y in range(TILE):
        row = []
        for x in range(2 * TILE):
            dx = abs(x - 17.5)
            half = (17.5 * (1 - ((12 - y) / 11) ** 2) ** 0.5) if 1 <= y <= 12 else (17 if y <= 14 else 0)
            if y < 1 or y > 14 or dx > half:
                row.append(".")
            elif y >= 13:
                row.append("M")
            elif (x - 6) ** 2 + (y - 6) ** 2 < 5 or (x - 22) ** 2 + (y - 4) ** 2 < 6 or (x - 29) ** 2 + (y - 9) ** 2 < 4 or (x - 14) ** 2 + (y - 10) ** 2 < 3:
                row.append("X")
            else:
                row.append("r" if y <= 3 else "R")
        rows.append(row)
    return split(rows, 2)


CACTUS = from_rows(
    [
        "........FF........",
        ".......FFFF.......",
        "....Y..GGGG..Y....",
        "...YGGGGlGGGGGY...",
        ".....GGlGGgGG.....",
        "...YGGlGGGgGGGY...",
        ".....GGGGGgGG.....",
        "...YGGGGGGgGGGY...",
        "....GGGGGGgGGG....",
        "....ggggggggggg...",
    ],
    top=8,
)
HEATHER = from_rows(
    [
        ".......u..........",
        "....u.VVu..u......",
        "...VVuVVVVVVu.u...",
        "..VVVVVvVVuVVVVV..",
        ".VuVVvVVVVVVvVVVV.",
        ".VVVVVVVuVVVVVvVV.",
        "..vVVvVVVVvVVVVv..",
        "...g.g..g...g.g...",
        "...g..g.g..g..g...",
    ],
    top=9,
)
BEACH_GRASS = from_rows(
    [
        "......K.......K...",
        "..K...K...K..K....",
        "...K..K..K...K..K.",
        "...K.KK..K..KK.K..",
        "....KkK.KK..Kk.K..",
        "....KkKKkK.KkK.K..",
        ".....kKKkKKKkKK...",
        ".....kkkkkkkkkk...",
    ],
    top=10,
)
SHELL = from_rows(
    [
        "......QQQQQ.......",
        ".....QqQqQqQ......",
        "....QqQqQqQqQ.....",
        "....QqQqQqQqQ.....",
        ".....QQqQqQQ......",
        ".......QQQ........",
    ],
    top=12,
)

PROP_TILES = [
    BRANCH_STUB,  # 0
    BRANCH_MID,  # 1
    BRANCH_TIP,  # 2
    canopy("left", False),  # 3
    canopy("mid", False),  # 4
    canopy("right", False),  # 5
    canopy("left", True),  # 6
    canopy("mid", True),  # 7
    canopy("right", True),  # 8
    boards("left"),  # 9
    boards("mid"),  # 10
    boards("right"),  # 11
    log("left"),  # 12
    log("mid"),  # 13
    log("right"),  # 14
    *buoy(),  # 15, 16
    boat("left"),  # 17
    boat("mid"),  # 18
    boat("right"),  # 19
    *[stone(c, r) for r in ("first", "mid", "last") for c in ("first", "mid", "last")],  # 20-28
    trunk(False),  # 29
    trunk(True),  # 30
    *mushroom(),  # 31, 32
    CACTUS,  # 33
    HEATHER,  # 34
    BEACH_GRASS,  # 35
    SHELL,  # 36
]
PROP_COLUMNS = 8


def write_props():
    rows = (len(PROP_TILES) + PROP_COLUMNS - 1) // PROP_COLUMNS
    sheet = Image.new("RGBA", (TILE * PROP_COLUMNS, TILE * rows), (0, 0, 0, 0))
    for index, tile in enumerate(PROP_TILES):
        image = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
        for y, row in enumerate(tile):
            for x, key in enumerate(row):
                if key != ".":
                    image.putpixel((x, y), hex_rgba(PROP_COLORS[key]))
        outlined = image.copy()
        for y in range(TILE):
            for x in range(TILE):
                if image.getpixel((x, y))[3]:
                    continue
                neighbours = [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)]
                if any(
                    0 <= nx < TILE and 0 <= ny < TILE and image.getpixel((nx, ny))[3]
                    for nx, ny in neighbours
                ):
                    outlined.putpixel((x, y), hex_rgba(OUTLINE))
        column, row = index % PROP_COLUMNS, index // PROP_COLUMNS
        sheet.alpha_composite(outlined, (column * TILE, row * TILE))
    sheet.save(OUT / "props.png")
    print(f"wrote {OUT / 'props.png'} ({len(PROP_TILES)} tiles, {PROP_COLUMNS} per row)")


# ---------------------------------------------------------------------------------------------
# The stoomboot: Sinterklaas's steamboat, moored at the end of the beach for the finale. One big
# image; the deck (where everyone stands) is row STEAMBOAT_DECK. The bow faces left, towards land.
# ---------------------------------------------------------------------------------------------

STEAMBOAT_WIDTH = 240
STEAMBOAT_HEIGHT = 180
STEAMBOAT_DECK = 70  # keep in sync with STEAMBOAT_DECK_ROW in src/game/hike.ts
STEAMBOAT_COLORS = {
    "N": "#425e7f",  # hull
    "n": "#2f4560",  # hull shade
    "R": "#dd442c",  # red stripe, roof, chimney
    "W": "#ffffff",  # rail, cabin
    "w": "#dce1e7",  # cabin shade
    "P": "#cb815e",  # deck planks
    "p": "#9f5a52",  # plank seams
    "G": "#2cc5f6",  # windows, portholes
    "K": "#434a5f",  # chimney cap
    "M": "#6f3e43",  # mast
    "Y": "#f4b41b",  # flag yellow
}


def steamboat():
    W, H, D = STEAMBOAT_WIDTH, STEAMBOAT_HEIGHT, STEAMBOAT_DECK
    grid = [["." for _ in range(W)] for _ in range(H)]

    def fill(x0, y0, x1, y1, key):
        for y in range(max(0, y0), min(H, y1)):
            for x in range(max(0, x0), min(W, x1)):
                grid[y][x] = key

    # Hull: the bow curves back under the waterline on the left; the stern runs off the right.
    for y in range(D, H):
        bow = int(((y - D) / (H - D)) ** 1.6 * 46)
        for x in range(bow, W):
            if y < D + 5:
                key = "P" if (x % 12) else "p"  # deck planks
            elif y < D + 11:
                key = "R"  # red stripe
            else:
                key = "n" if y > H - 30 or x == bow else "N"
            grid[y][x] = key
    # Portholes along the hull.
    for cx in range(40, W, 26):
        for dy in range(-2, 3):
            for dx in range(-2, 3):
                if dx * dx + dy * dy <= 5:
                    grid[D + 22 + dy][cx + dx] = "G"
    # Railing above the deck: a top rail and posts.
    fill(4, D - 10, W, D - 9, "W")
    for x in range(4, W, 10):
        fill(x, D - 10, x + 1, D, "W")
    # Cabin with windows, a door and a red roof.
    fill(150, D - 45, 226, D, "W")
    fill(150, D - 45, 226, D - 42, "w")
    fill(146, D - 50, 230, D - 45, "R")
    for wx in range(158, 222, 16):
        fill(wx, D - 36, wx + 9, D - 27, "G")
    fill(196, D - 22, 206, D, "w")
    # Chimney with a white band and a dark cap.
    fill(176, 4, 192, D - 50, "R")
    fill(176, 12, 192, 16, "W")
    fill(175, 0, 193, 4, "K")
    # Mast at the bow with a Spanish flag.
    fill(20, 8, 22, D, "M")
    fill(22, 10, 44, 14, "R")
    fill(22, 14, 44, 20, "Y")
    fill(22, 20, 44, 24, "R")
    return grid


def write_steamboat():
    grid = steamboat()
    W, H = STEAMBOAT_WIDTH, STEAMBOAT_HEIGHT
    image = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, key in enumerate(row):
            if key != ".":
                image.putpixel((x, y), hex_rgba(STEAMBOAT_COLORS[key]))
    outlined = image.copy()
    for y in range(H):
        for x in range(W):
            if image.getpixel((x, y))[3]:
                continue
            neighbours = [(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)]
            if any(
                0 <= nx < W and 0 <= ny < H and image.getpixel((nx, ny))[3]
                for nx, ny in neighbours
            ):
                outlined.putpixel((x, y), hex_rgba(OUTLINE))
    outlined.save(OUT / "steamboat.png")
    print(f"wrote {OUT / 'steamboat.png'}")



# ---------------------------------------------------------------------------------------------
# The ending: Anita and Johan on the terrace of a bos-café with a beer and a plate of bitterballen.
# Two 240x135 frames side by side: beers on the table, then raised for a "PROOST!".
# Built from the game's own sprites (hiker, johan, props and Kenney tiles) so it matches the style.
# ---------------------------------------------------------------------------------------------

CAFE_W, CAFE_H = 240, 135
KENNEY = Path(__file__).resolve().parent.parent / "public" / "assets" / "kenney"

# A tiny 3x5 pixel font for the café sign and the speech bubble.
FONT = {
    "B": ["XX.", "X.X", "XX.", "X.X", "XX."],
    "O": [".X.", "X.X", "X.X", "X.X", ".X."],
    "S": [".XX", "X..", ".X.", "..X", "XX."],
    "C": [".XX", "X..", "X..", "X..", ".XX"],
    "A": [".X.", "X.X", "XXX", "X.X", "X.X"],
    "F": ["XXX", "X..", "XX.", "X..", "X.."],
    "E": ["XXX", "X..", "XX.", "X..", "XXX"],
    "P": ["XX.", "X.X", "XX.", "X..", "X.."],
    "R": ["XX.", "X.X", "XX.", "X.X", "X.X"],
    "T": ["XXX", ".X.", ".X.", ".X.", ".X."],
    "!": ["X", "X", "X", ".", "X"],
    "?": ["XX.", "..X", ".X.", "...", ".X."],
    "H": ["X.X", "X.X", "XXX", "X.X", "X.X"],
    "L": ["X..", "X..", "X..", "X..", "XXX"],
    "N": ["X..X", "XX.X", "X.XX", "X..X", "X..X"],
    "J": ["..X", "..X", "..X", "X.X", ".X."],
}


def text_width(text: str) -> int:
    return sum(len(FONT[c][0]) + 1 for c in text) - 1


def draw_text(image: Image.Image, text: str, x: int, y: int, color: str):
    for char in text:
        for row, line in enumerate(FONT[char]):
            for col, key in enumerate(line):
                if key == "X":
                    image.putpixel((x + col, y + row), hex_rgba(color))
        x += len(FONT[char][0]) + 1


def add_outline(image: Image.Image) -> Image.Image:
    """The dark Kenney outline around every opaque shape in a layer."""
    W, H = image.size
    outlined = image.copy()
    for y in range(H):
        for x in range(W):
            if image.getpixel((x, y))[3]:
                continue
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < W and 0 <= ny < H and image.getpixel((nx, ny))[3]:
                    outlined.putpixel((x, y), hex_rgba(OUTLINE))
                    break
    return outlined


def sheet_tile(sheet: Image.Image, frame: int, size: int, columns: int) -> Image.Image:
    x, y = (frame % columns) * size, (frame // columns) * size
    return sheet.crop((x, y, x + size, y + size))


def seated(sprite: Image.Image, shorts: str) -> Image.Image:
    """Head and torso of a standing (right-facing) sprite, legs bent forward as if on a chair."""
    body = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    body.alpha_composite(sprite.crop((0, 0, 24, 19)), (0, 0))
    legs = Image.new("RGBA", (24, 24), (0, 0, 0, 0))
    # Thighs (shorts, then bare knee) pointing forward, a boot hanging below the knee.
    for x in range(8, 18):
        for y in range(19, 22):
            legs.putpixel((x, y), hex_rgba(shorts if x < 14 else "#f4cca1"))
    for x in range(16, 19):
        for y in range(22, 24):
            legs.putpixel((x, y), hex_rgba("#6f3e43"))
    body.alpha_composite(add_outline(legs))
    return body


def boscafe_frame(raised: bool) -> Image.Image:
    scene = Image.new("RGBA", (CAFE_W, CAFE_H), hex_rgba("#7ff0a5"))
    tiles = Image.open(KENNEY / "tiles.png").convert("RGBA")
    backgrounds = Image.open(KENNEY / "backgrounds.png").convert("RGBA")
    props = Image.open(OUT / "props.png").convert("RGBA")
    ground_y = 105

    # Distant forest and the green below it.
    for x in range(0, CAFE_W, 24):
        scene.alpha_composite(sheet_tile(backgrounds, 15 if (x // 24) % 2 else 14, 24, 8), (x, 50))
    ImageDraw.Draw(scene).rectangle((0, 74, CAFE_W, ground_y), fill=hex_rgba("#2eb082"))

    # Two big trees framing the terrace.
    for tx in (2, 220):
        for ty in range(24, ground_y, 18):
            scene.alpha_composite(sheet_tile(props, 29, 18, 8), (tx, min(ty, ground_y - 18)))
        for cx in (tx - 18, tx, tx + 18):
            scene.alpha_composite(sheet_tile(props, 4, 18, 8), (cx, 6))
            scene.alpha_composite(sheet_tile(props, 7, 18, 8), (cx, 24))

    # The café: a wooden hut with a gable roof, a sign, a window and a door.
    hut = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(hut)
    d.rectangle((24, 54, 94, ground_y - 1), fill=hex_rgba("#cb815e"))
    for y in range(57, ground_y, 6):
        d.line((24, y, 94, y), fill=hex_rgba("#9f5a52"))
    d.polygon([(18, 56), (59, 30), (100, 56)], fill=hex_rgba("#9f5a52"))
    d.polygon([(26, 53), (59, 34), (92, 53)], fill=hex_rgba("#6f3e43"))
    d.rectangle((30, 60, 88, 69), fill=hex_rgba("#fff6e2"))
    d.rectangle((70, 75, 87, 89), fill=hex_rgba("#2cc5f6"))
    d.line((78, 75, 78, 89), fill=hex_rgba("#fff6e2"))
    d.line((70, 82, 87, 82), fill=hex_rgba("#fff6e2"))
    d.rectangle((34, 76, 48, ground_y - 1), fill=hex_rgba("#6f3e43"))
    d.point((45, 91), fill=hex_rgba("#f4b41b"))
    hut = add_outline(hut)
    draw_text(hut, "BOSCAFE", 59 - text_width("BOSCAFE") // 2, 62, "#434a5f")
    scene.alpha_composite(hut)

    # Grass terrace with a few plants.
    for x in range(0, CAFE_W, 18):
        scene.alpha_composite(sheet_tile(tiles, 22, 18, 20), (x, ground_y))
        scene.alpha_composite(sheet_tile(tiles, 122, 18, 20), (x, ground_y + 18))
    for x, frame in ((100, 124), (200, 125), (8, 124), (60, 128)):
        scene.alpha_composite(sheet_tile(tiles, frame, 18, 20), (x, ground_y - 17))

    # Parasol over the table.
    parasol = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(parasol)
    d.rectangle((149, 46, 150, ground_y - 1), fill=hex_rgba("#6f3e43"))
    for i, x in enumerate(range(118, 182, 8)):
        top_left = 150 + (x - 150) // 3
        top_right = 150 + (x + 8 - 150) // 3
        d.polygon(
            [(x, 52), (x + 8, 52), (top_right, 38), (top_left, 38)],
            fill=hex_rgba("#dd442c" if i % 2 == 0 else "#ffffff"),
        )
    scene.alpha_composite(add_outline(parasol))

    # Wooden chairs, then Anita (left, facing right) and Johan (right, facing left), seated.
    chairs = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(chairs)
    for back_x, seat_x, leg_x in ((104, 104, 116), (194, 182, 182)):
        d.rectangle((back_x, 78, back_x + 2, ground_y - 1), fill=hex_rgba("#9f5a52"))
        d.rectangle((seat_x, 94, seat_x + 14, 96), fill=hex_rgba("#9f5a52"))
        d.rectangle((leg_x, 96, leg_x + 1, ground_y - 1), fill=hex_rgba("#9f5a52"))
    scene.alpha_composite(add_outline(chairs))
    hiker = Image.open(OUT / "hiker.png").convert("RGBA").crop((0, 0, 24, 24))
    johan = Image.open(OUT / "johan.png").convert("RGBA").crop((0, 0, 24, 24))
    scene.alpha_composite(seated(hiker, "#1490c3"), (104, 72))
    scene.alpha_composite(seated(johan, "#425e7f").transpose(Image.FLIP_LEFT_RIGHT), (172, 72))

    # The table with a checked cloth and a plate of bitterballen with mustard.
    table = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(table)
    for y in range(88, 97):
        for x in range(126, 175):
            table.putpixel((x, y), hex_rgba("#dd442c" if (x // 3 + y // 3) % 2 else "#ffffff"))
    d.rectangle((130, 97, 131, ground_y - 1), fill=hex_rgba("#6f3e43"))
    d.rectangle((169, 97, 170, ground_y - 1), fill=hex_rgba("#6f3e43"))
    d.ellipse((141, 84, 159, 89), fill=hex_rgba("#dce1e7"))
    for bx in (144, 148, 152):
        d.ellipse((bx, 83, bx + 3, 86), fill=hex_rgba("#9f5a52"))
    d.ellipse((155, 85, 157, 87), fill=hex_rgba("#f4b41b"))
    scene.alpha_composite(add_outline(table))

    def beer(x: int, y: int) -> Image.Image:
        glass = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
        d = ImageDraw.Draw(glass)
        d.rectangle((x, y, x + 3, y + 6), fill=hex_rgba("#f4b41b"))
        d.rectangle((x, y, x + 3, y + 1), fill=hex_rgba("#ffffff"))
        d.point((x + 1, y + 3), fill=hex_rgba("#fee481"))
        return add_outline(glass)

    if raised:
        # Each raises a glass on their own side (short sleeve, then a hand), with a speech bubble.
        arms = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
        d = ImageDraw.Draw(arms)
        d.line((121, 86, 127, 80), fill=hex_rgba("#fc683b"), width=2)
        d.rectangle((127, 76, 129, 79), fill=hex_rgba("#f4cca1"))
        d.line((179, 86, 173, 80), fill=hex_rgba("#2cc5f6"), width=2)
        d.rectangle((171, 76, 173, 79), fill=hex_rgba("#f4cca1"))
        scene.alpha_composite(add_outline(arms))
        scene.alpha_composite(beer(127, 69))
        scene.alpha_composite(beer(170, 69))
        # A little sparkle above each raised glass.
        for gx in (129, 172):
            for dx, dy in ((0, -2), (0, 2), (-2, 0), (2, 0), (0, 0)):
                scene.putpixel((gx + dx, 63 + dy), hex_rgba("#fff6e2"))
        bubble(scene, "PROOST!", 150, 44, 149, "#dd442c")
    else:
        scene.alpha_composite(beer(132, 81))
        scene.alpha_composite(beer(165, 81))
    return scene


def write_boscafe():
    sheet = Image.new("RGBA", (CAFE_W * 2, CAFE_H), (0, 0, 0, 0))
    sheet.alpha_composite(boscafe_frame(False), (0, 0))
    sheet.alpha_composite(boscafe_frame(True), (CAFE_W, 0))
    sheet.save(OUT / "boscafe.png")
    print(f"wrote {OUT / 'boscafe.png'}")


# ---------------------------------------------------------------------------------------------
# The opening: on a forest path, Piet holds his sack open behind Johan while Sinterklaas looks on,
# then Johan is in the sack ("HELP!") and off they go towards the sign for Spain.
# Two 240x135 frames side by side, built from the game's own sprites like the café ending.
# ---------------------------------------------------------------------------------------------


def frame_of(name: str, index: int, size: int = 24) -> Image.Image:
    sheet = Image.open(OUT / f"{name}.png").convert("RGBA")
    return sheet.crop((index * size, 0, index * size + size, size))


def bubble(scene: Image.Image, text: str, cx: int, top: int, tail_x: int, color: str):
    layer = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w = text_width(text)
    d.rectangle((cx - w // 2 - 4, top, cx - w // 2 + w + 3, top + 11), fill=hex_rgba("#ffffff"))
    d.polygon([(tail_x - 3, top + 12), (tail_x + 3, top + 12), (tail_x, top + 16)], fill=hex_rgba("#ffffff"))
    layer = add_outline(layer)
    draw_text(layer, text, cx - w // 2, top + 3, color)
    scene.alpha_composite(layer)


def ontvoering_frame(caught: bool) -> Image.Image:
    scene = Image.new("RGBA", (CAFE_W, CAFE_H), hex_rgba("#7ff0a5"))
    tiles = Image.open(KENNEY / "tiles.png").convert("RGBA")
    backgrounds = Image.open(KENNEY / "backgrounds.png").convert("RGBA")
    props = Image.open(OUT / "props.png").convert("RGBA")
    ground_y = 105

    def stand(sprite: Image.Image, x: int):
        """Places a sprite so its feet rest on the path."""
        bottom = sprite.getbbox()[3]
        scene.alpha_composite(sprite, (x, ground_y - bottom))

    # Distant forest, the green below it, and trees on both sides of the path.
    for x in range(0, CAFE_W, 24):
        scene.alpha_composite(sheet_tile(backgrounds, 15 if (x // 24) % 2 else 14, 24, 8), (x, 50))
    ImageDraw.Draw(scene).rectangle((0, 74, CAFE_W, ground_y), fill=hex_rgba("#2eb082"))
    for tx in (14, 94):
        for ty in range(24, ground_y, 18):
            scene.alpha_composite(sheet_tile(props, 29, 18, 8), (tx, min(ty, ground_y - 18)))
        for cx in (tx - 18, tx, tx + 18):
            scene.alpha_composite(sheet_tile(props, 4, 18, 8), (cx, 6))
            scene.alpha_composite(sheet_tile(props, 7, 18, 8), (cx, 24))

    # Wooden signpost pointing the way to Spain.
    sign = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(sign)
    d.rectangle((213, 70, 215, ground_y - 1), fill=hex_rgba("#9f5a52"))
    w = text_width("SPANJE")
    d.rectangle((200, 62, 200 + w + 6, 70), fill=hex_rgba("#cb815e"))
    d.polygon([(201 + w + 6, 62), (201 + w + 10, 66), (201 + w + 6, 70)], fill=hex_rgba("#cb815e"))
    sign = add_outline(sign)
    draw_text(sign, "SPANJE", 203, 64, "#fff6e2")
    scene.alpha_composite(sign)

    # The forest path.
    for x in range(0, CAFE_W, 18):
        scene.alpha_composite(sheet_tile(tiles, 22, 18, 20), (x, ground_y))
        scene.alpha_composite(sheet_tile(tiles, 122, 18, 20), (x, ground_y + 18))
    for x, frame in ((4, 124), (186, 125), (226, 128)):
        scene.alpha_composite(sheet_tile(tiles, frame, 18, 20), (x, ground_y - 17))

    # Sinterklaas looks on, then follows Piet towards Spain.
    stand(frame_of("sint", 0, 32), 90 if caught else 54)

    if not caught:
        # Johan strolls along, unaware; Piet sneaks up behind him with the sack held wide open.
        # The sack is held upside down above Johan's head, its dark open mouth facing him.
        stand(frame_of("johan", 0).transpose(Image.FLIP_LEFT_RIGHT), 108)
        stand(frame_of("piet", 0).transpose(Image.FLIP_LEFT_RIGHT), 144)
        sack = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
        d = ImageDraw.Draw(sack)
        d.ellipse((111, 56, 133, 76), fill=hex_rgba("#cb815e"))
        d.rectangle((114, 70, 130, 77), fill=hex_rgba("#cb815e"))
        d.ellipse((113, 74, 131, 80), fill=hex_rgba("#6f3e43"))
        d.line((116, 62, 119, 66), fill=hex_rgba("#9f5a52"))
        d.line((125, 60, 128, 64), fill=hex_rgba("#9f5a52"))
        # Piet's arm reaching up to the sack, ending in a hand on its side.
        d.line((147, 88, 136, 70), fill=hex_rgba("#fc683b"), width=2)
        d.rectangle((132, 67, 135, 70), fill=hex_rgba("#f4cca1"))
        scene.alpha_composite(add_outline(sack))
        bubble(scene, "SST!", 156, 58, 154, "#434a5f")
    else:
        # Johan's head and waving arms poke out of the tied sack; Piet marches off towards Spain.
        stand(frame_of("piet", 2), 160)
        johan = frame_of("johan", 1).crop((0, 0, 24, 16))
        scene.alpha_composite(johan, (125, 66))
        sack = Image.new("RGBA", (CAFE_W, CAFE_H), (0, 0, 0, 0))
        d = ImageDraw.Draw(sack)
        d.ellipse((124, 82, 150, ground_y - 1), fill=hex_rgba("#cb815e"))
        d.rectangle((129, 82, 145, 86), fill=hex_rgba("#cb815e"))
        d.line((128, 84, 146, 84), fill=hex_rgba("#6f3e43"), width=2)
        d.line((131, 92, 134, 96), fill=hex_rgba("#9f5a52"))
        d.line((141, 95, 144, 99), fill=hex_rgba("#9f5a52"))
        d.line((146, 85, 162, 92), fill=hex_rgba("#6f3e43"))
        scene.alpha_composite(add_outline(sack))
        bubble(scene, "HELP!", 137, 46, 137, "#dd442c")
    return scene


def write_ontvoering():
    sheet = Image.new("RGBA", (CAFE_W * 2, CAFE_H), (0, 0, 0, 0))
    sheet.alpha_composite(ontvoering_frame(False), (0, 0))
    sheet.alpha_composite(ontvoering_frame(True), (CAFE_W, 0))
    sheet.save(OUT / "ontvoering.png")
    print(f"wrote {OUT / 'ontvoering.png'}")


if __name__ == "__main__":
    write_props()
    write_steamboat()
    write_sheet("critters", CRITTER_FRAMES, CRITTER_COLORS)
    write_sheet("hiker", HIKER_FRAMES, HIKER_COLORS)
    write_sheet("piet", PIET_FRAMES, PIET_COLORS)
    write_sheet("jellyfish", JELLYFISH_FRAMES, JELLYFISH_COLORS)
    write_sheet("bird", BIRD_FRAMES, BIRD_COLORS)
    write_sheet("pepernoot", PEPERNOOT_FRAMES, PEPERNOOT_COLORS)
    write_sheet("johan", JOHAN_FRAMES, JOHAN_COLORS)
    write_sheet("sack", SACK_FRAMES, SACK_COLORS)
    write_sheet("sint", SINT_FRAMES, SINT_COLORS, size=32, left=4, top=1)
    write_boscafe()
    write_ontvoering()
