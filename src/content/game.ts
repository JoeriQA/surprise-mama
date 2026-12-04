import type { GameContent, StageContent } from "../game/types";

const stages = [
  {
    id: "forest",
    landscape: "forest",
    name: "Het stille bos",
    subtitle: "Klim de bomen in naar Piets boomhut en spring op Piet!",
    // Teach: climb the first tree's branches with no hazards. Develop: cross the treetops, riding
    // a swaying plank between two crowns. Twist: drop to the forest floor and bounce off a
    // mushroom into the tallest tree, past a bee guarding one branch. Rest: the rope bridge to
    // Piet's treehouse.
    level: {
      width: 1760,
      height: 640,
      startX: 34,
      checkpoints: [0, 8, 10, 15],
      platforms: [
        { x: 0, y: 600, width: 420, ground: true },
        { x: 190, y: 540, width: 72, style: "branch" },
        { x: 110, y: 480, width: 72, style: "branch" },
        { x: 190, y: 420, width: 72, style: "branch" },
        { x: 130, y: 365, width: 126, style: "canopy" },
        { x: 330, y: 345, width: 108, style: "canopy" },
        { x: 440, y: 290, width: 126, style: "branch" },
        { x: 520, y: 240, width: 108, style: "canopy" },
        { x: 690, y: 250, width: 90, style: "canopy" },
        { x: 1040, y: 230, width: 100, style: "canopy" },
        { x: 1100, y: 600, width: 420, ground: true },
        { x: 1330, y: 470, width: 72, style: "branch" },
        { x: 1404, y: 410, width: 76, style: "branch" },
        { x: 1330, y: 350, width: 72, style: "branch" },
        { x: 1404, y: 290, width: 76, style: "branch" },
        { x: 1340, y: 235, width: 120, style: "canopy" },
        { x: 1530, y: 220, width: 70, style: "plank" },
        { x: 1640, y: 200, width: 120, style: "plank" },
      ],
      enemies: [
        { platformIndex: 0, offset: 300, patrol: 80, speed: 35, kind: "crow" },
        { platformIndex: 7, offset: 30, patrol: 50, speed: 30, kind: "bee" },
        { platformIndex: 9, offset: 60, patrol: 30, speed: 30, kind: "bee" },
        { platformIndex: 10, offset: 230, patrol: 60, speed: 35, kind: "crow" },
        { platformIndex: 13, offset: 6, patrol: 18, speed: 20, kind: "bee" },
      ],
      movers: [
        { x: 800, y: 245, width: 60, dx: 120, dy: 0, speed: 35, style: "plank" },
      ],
      trees: [
        { x: 175, top: 380, bottom: 618 },
        { x: 375, top: 360, bottom: 640 },
        { x: 560, top: 255, bottom: 640 },
        { x: 735, top: 265, bottom: 640 },
        { x: 1104, top: 245, bottom: 618 },
        { x: 1400, top: 250, bottom: 618 },
        { x: 1700, top: 206, bottom: 640 },
      ],
      bouncers: [{ x: 1230, y: 570 }],
      treats: [
        { x: 226, y: 525 },
        { x: 226, y: 405 },
        { x: 190, y: 345 },
        { x: 384, y: 325 },
        { x: 476, y: 275 },
        { x: 574, y: 220 },
        { x: 735, y: 230 },
        { x: 890, y: 215 },
        { x: 1248, y: 500 },
        { x: 1366, y: 455 },
        { x: 1442, y: 275 },
        { x: 1565, y: 200 },
      ],
    },
    rewardTitle: "De zak is leeg!",
    rewardText:
      "Piet laat de zak vallen, maar Johan zit er niet in! Piet mompelt iets over de duinen. Snel erachteraan!",
    stampName: "Bospaadje",
  },
  {
    id: "dunes",
    landscape: "dunes",
    name: "De gouden duinen",
    subtitle: "Het zand brokkelt af onder je voeten. Piet wacht achter de cactussen.",
    // Teach: jump a cactus and try a crumbling ledge over safe ground. Develop: a run of
    // crumbling ledges over a gap with a gull overhead (short hops stay under it). Test: a crab,
    // then a cactus garden with a tempting crumbling shortcut above it. Rest: a rustpunt. Climax:
    // a staircase of crumbling ledges up to Piet that doesn't let you stop.
    level: {
      width: 1950,
      height: 400,
      startX: 34,
      checkpoints: [0, 2, 6, 9],
      platforms: [
        { x: 0, y: 330, width: 520, ground: true },
        { x: 380, y: 275, width: 72, crumble: true },
        { x: 470, y: 225, width: 90 },
        { x: 620, y: 240, width: 60, crumble: true },
        { x: 730, y: 210, width: 60, crumble: true },
        { x: 840, y: 245, width: 60, crumble: true },
        { x: 960, y: 280, width: 180, ground: true },
        { x: 1140, y: 330, width: 260, ground: true },
        { x: 1210, y: 250, width: 120, crumble: true },
        { x: 1400, y: 330, width: 100, ground: true },
        { x: 1560, y: 280, width: 54, crumble: true },
        { x: 1640, y: 235, width: 54, crumble: true },
        { x: 1720, y: 190, width: 54, crumble: true },
        { x: 1810, y: 170, width: 140, ground: true },
      ],
      enemies: [
        { platformIndex: 6, offset: 60, patrol: 80, speed: 35, kind: "crab" },
      ],
      spikes: [
        { x: 260, y: 330, width: 36 },
        { x: 1215, y: 330, width: 36 },
        { x: 1360, y: 330, width: 36 },
      ],
      drifters: [{ kind: "bird", x: 640, y: 150, dx: 160, dy: 0, speed: 50 }],
      treats: [
        { x: 278, y: 290 },
        { x: 416, y: 255 },
        { x: 515, y: 205 },
        { x: 650, y: 220 },
        { x: 760, y: 190 },
        { x: 870, y: 225 },
        { x: 1050, y: 260 },
        { x: 1270, y: 230 },
        { x: 1305, y: 310 },
        { x: 1587, y: 260 },
        { x: 1667, y: 215 },
        { x: 1747, y: 170 },
      ],
    },
    rewardTitle: "Weer een lege zak!",
    rewardText:
      "Er zit alleen wat zand in. Piet wijst naar de heide: daar is Sinterklaas met Johan heen. Hou vol, Anita!",
    stampName: "Gouden duinen",
  },
  {
    id: "heath",
    landscape: "heath",
    name: "De paarse heide",
    subtitle: "Vaar op een boomstam over het ven en ontwijk de bijen.",
    // Teach: a bee that bobs over a ledge (wait for it). Develop: ride two floating logs across the
    // ven via a little island, with bees skimming above (stay low; falling in just means a swim).
    // Test: a lift beside a bee, then a drifting ledge under another bee. Rest: the walk to Piet.
    level: {
      width: 1920,
      height: 400,
      startX: 34,
      checkpoints: [0, 3, 4],
      platforms: [
        { x: 0, y: 300, width: 220, ground: true },
        { x: 220, y: 260, width: 100, ground: true },
        { x: 380, y: 250, width: 110, ground: true },
        { x: 800, y: 290, width: 80, ground: true },
        { x: 1150, y: 256, width: 120, ground: true },
        { x: 1390, y: 130, width: 80 },
        { x: 1760, y: 190, width: 160, ground: true },
      ],
      enemies: [
        { platformIndex: 4, offset: 40, patrol: 50, speed: 30, kind: "bee" },
      ],
      movers: [
        { x: 510, y: 312, width: 72, dx: 130, dy: 0, speed: 40, style: "log" },
        { x: 900, y: 312, width: 72, dx: 150, dy: 0, speed: 45, style: "log" },
        { x: 1300, y: 256, width: 54, dx: 0, dy: -100, speed: 30 },
        { x: 1500, y: 150, width: 60, dx: 140, dy: 0, speed: 40 },
      ],
      water: [{ x: 490, width: 660, surface: 320 }],
      drifters: [
        { kind: "bee", x: 270, y: 205, dx: 0, dy: 30, speed: 25 },
        { kind: "bee", x: 600, y: 250, dx: 100, dy: 0, speed: 35 },
        { kind: "bee", x: 960, y: 262, dx: 120, dy: 0, speed: 40 },
        { kind: "bee", x: 1365, y: 120, dx: 0, dy: 50, speed: 25 },
        { kind: "bee", x: 1590, y: 85, dx: 0, dy: 35, speed: 30 },
      ],
      treats: [
        { x: 270, y: 245 },
        { x: 435, y: 240 },
        { x: 630, y: 290 },
        { x: 840, y: 270 },
        { x: 1010, y: 290 },
        { x: 1210, y: 236 },
        { x: 1327, y: 140 },
        { x: 1430, y: 110 },
        { x: 1600, y: 135 },
        { x: 1830, y: 170 },
      ],
    },
    rewardTitle: "Nog steeds geen Johan!",
    rewardText:
      "In de zak zit alleen een verdroogd heidetakje. Johan moet verderop zijn: op naar de heuvels!",
    stampName: "Paarse heide",
  },
  {
    id: "hills",
    landscape: "hills",
    name: "De groene heuvels",
    subtitle: "Klim de heuvel op. Piet staat boven bij het uitzichtpunt.",
    // Teach: climb solid hill steps. Develop: a lift up the slope, gulls swooping across the jumps
    // and a moving plank to the first summit. Test: hop down the far side past a crow, then a
    // mushroom launches you up the last cliff to Piet at the viewpoint.
    level: {
      width: 1800,
      height: 640,
      startX: 34,
      checkpoints: [0, 2, 4],
      platforms: [
        { x: 0, y: 560, width: 260, ground: true },
        { x: 470, y: 400, width: 90, ground: true },
        { x: 680, y: 290, width: 100 },
        { x: 820, y: 240, width: 80 },
        { x: 1150, y: 140, width: 150, ground: true },
        { x: 1360, y: 200, width: 90, ground: true },
        { x: 1510, y: 250, width: 70, ground: true },
        { x: 1620, y: 80, width: 180, ground: true },
      ],
      enemies: [
        { platformIndex: 0, offset: 150, patrol: 60, speed: 35, kind: "crow" },
        { platformIndex: 5, offset: 10, patrol: 50, speed: 35, kind: "crow" },
      ],
      rocks: [
        { x: 260, y: 500, width: 90, height: 140 },
        { x: 350, y: 440, width: 90, height: 200 },
      ],
      movers: [
        { x: 590, y: 400, width: 54, dx: 0, dy: -120, speed: 35 },
        { x: 930, y: 200, width: 60, dx: 120, dy: 0, speed: 40 },
      ],
      bouncers: [{ x: 1527, y: 220 }],
      drifters: [
        { kind: "bird", x: 700, y: 220, dx: 140, dy: 0, speed: 45 },
        { kind: "bird", x: 1000, y: 130, dx: -80, dy: 30, speed: 35 },
        { kind: "bird", x: 1380, y: 120, dx: 100, dy: 0, speed: 50 },
      ],
      treats: [
        { x: 305, y: 480 },
        { x: 395, y: 420 },
        { x: 515, y: 380 },
        { x: 617, y: 330 },
        { x: 730, y: 270 },
        { x: 860, y: 220 },
        { x: 1020, y: 180 },
        { x: 1225, y: 120 },
        { x: 1405, y: 180 },
        { x: 1545, y: 160 },
        { x: 1700, y: 60 },
      ],
    },
    rewardTitle: "Leeg, alweer!",
    rewardText:
      "Vanaf het uitzichtpunt zie je in de verte de stoomboot aan de kust. Daar moet Johan zijn!",
    stampName: "Groene heuvels",
  },
  {
    id: "beach",
    landscape: "beach",
    name: "De stoomboot aan het strand",
    subtitle: "Spring aan boord van de stoomboot, ontwijk de pepernoten en bevrijd Johan!",
    // Teach: a crab on the sand and a gull over the pier. Develop: the end of the pier crumbles,
    // so hop on across buoys that bob by different amounts (short hops duck under the gull;
    // falling in is just a swim). Twist: the breakwater is too high to jump, so dive under it,
    // past jellyfish and pepernoten on the seabed. Rest: ride the boat to a rustpunt on the quay.
    // Climax on the deck of the moored steamboat: Sinterklaas throws pepernoten and guards Piet,
    // who walks behind him with the last sack; jump over Sinterklaas.
    level: {
      width: 2100,
      height: 420,
      startX: 34,
      checkpoints: [0, 3, 4, 5],
      platforms: [
        { x: 0, y: 300, width: 260, ground: true },
        { x: 260, y: 300, width: 130, style: "plank" },
        { x: 400, y: 300, width: 50, style: "plank", crumble: true },
        { x: 740, y: 290, width: 140, ground: true },
        { x: 1250, y: 290, width: 90, ground: true },
        { x: 1730, y: 260, width: 130, ground: true },
        { x: 1870, y: 225, width: 230, style: "deck", ground: true },
      ],
      enemies: [
        { platformIndex: 0, offset: 150, patrol: 60, speed: 35, kind: "crab" },
        { platformIndex: 3, offset: 50, patrol: 50, speed: 35, kind: "crab" },
      ],
      movers: [
        { x: 470, y: 306, width: 36, dx: 0, dy: 8, speed: 7, style: "buoy" },
        { x: 560, y: 300, width: 36, dx: 0, dy: 16, speed: 12, style: "buoy" },
        { x: 650, y: 304, width: 36, dx: 0, dy: 10, speed: 8, style: "buoy" },
        { x: 1380, y: 308, width: 90, dx: 220, dy: 0, speed: 35, style: "boat" },
      ],
      rocks: [{ x: 930, y: 200, width: 36, height: 162, style: "stone" }],
      sint: true,
      water: [
        { x: 260, width: 1470, surface: 320 },
        // The harbour where the steamboat is moored, from the quay to the end of the level.
        { x: 1860, width: 240, surface: 320 },
      ],
      drifters: [
        { kind: "bird", x: 330, y: 245, dx: 90, dy: 15, speed: 45 },
        { kind: "bird", x: 520, y: 230, dx: 120, dy: 0, speed: 55 },
        { kind: "jellyfish", x: 1030, y: 335, dx: 0, dy: 45, speed: 28 },
        { kind: "jellyfish", x: 1160, y: 340, dx: 0, dy: 40, speed: 32 },
        { kind: "bird", x: 1480, y: 215, dx: 150, dy: 0, speed: 60 },
        { kind: "jellyfish", x: 1520, y: 350, dx: 90, dy: 20, speed: 25 },
      ],
      treats: [
        { x: 330, y: 285 },
        { x: 425, y: 282 },
        { x: 488, y: 282 },
        { x: 668, y: 272 },
        { x: 810, y: 270 },
        { x: 948, y: 390 },
        { x: 1090, y: 375 },
        { x: 1295, y: 270 },
        { x: 1540, y: 290 },
        { x: 1785, y: 240 },
        { x: 1930, y: 205 },
      ],
    },
    rewardTitle: "Johan is gered!",
    rewardText:
      "Uit de laatste zak springt Johan, een beetje verfrommeld maar heel blij. Sinterklaas lacht: ‘Vooruit, hij mag mee naar huis. Maar wel lief zijn, Johan!’",
    stampName: "Stille strand",
  },
] satisfies StageContent[];

export const content = {
  title: "Hee goade mee?",
  intro:
    "Oh nee! Johan is dit jaar zó ondeugend geweest dat Sinterklaas en Piet hem in de zak hebben gestopt. Ze nemen hem mee naar Spanje! Help Anita om Johan te redden: spring op Piet, dan laat hij zijn zak vallen. Maar in welke zak zit Johan?",
  stage: stages[0],
  stages,
  finalTitle: "Proost op de redding!",
  finalText:
    "Anita heeft Johan gered uit de zak van Piet. Op de terugweg strijken ze neer bij het boscafé, voor een welverdiend biertje en een bord bitterballen. Hee, goade mee?",
} satisfies GameContent;
