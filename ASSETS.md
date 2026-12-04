# Pixel art assets

The platformer uses the [Kenney Pixel Platformer](https://kenney.nl/assets/pixel-platformer) pack (v1.2, CC0) plus custom characters and props drawn in the same style. Kaplay loads the sheets with crisp (nearest-neighbour) rendering. Frame numbers used by the game are defined at the top of `src/game/hike.ts`.

| File                                  | Source                   | Use                                                        |
| ------------------------------------- | ------------------------ | ---------------------------------------------------------- |
| `public/assets/kenney/tiles.png`      | Kenney, 18×18 tiles      | Grass/sand ledges, terrain, water, flags, signs, plants    |
| `public/assets/kenney/backgrounds.png`| Kenney, 24×24 tiles      | Parallax horizon per landscape                             |
| `public/assets/kenney/License.txt`    | Kenney                   | CC0 licence text                                           |
| `public/assets/sprites/props.png`     | Custom (this repo)       | 18×18 props: branches, treetops, trunks, planks, log, buoy, boat, stone wall, mushroom, cactus, heather, beach grass, shell |
| `public/assets/sprites/critters.png`  | Custom (this repo)       | Hazards: bee, crab, crow (two frames each)                 |
| `public/assets/sprites/hiker.png`     | Custom (this repo)       | Player (Anita): idle, walk, jump                           |
| `public/assets/sprites/piet.png`      | Custom (this repo)       | Piet: idle, wave, walk, dizzy                              |
| `public/assets/sprites/sack.png`      | Custom (this repo)       | Piet's sack: closed (on his back), open (dropped)          |
| `public/assets/sprites/johan.png`     | Custom (this repo)       | Johan: idle, cheering                                      |
| `public/assets/sprites/sint.png`      | Custom (this repo)       | Sinterklaas (32×32 frames): idle, throwing                 |
| `public/assets/sprites/ontvoering.png` | Custom (this repo)      | Start scene (2 frames of 240×135): Piet, Sint and Johan in the sack, sign to Spain |
| `public/assets/sprites/boscafe.png`   | Custom (this repo)       | Ending scene (2 frames of 240×135): bos-café, beers, bitterballen, "Proost!" |
| `public/assets/sprites/steamboat.png` | Custom (this repo)       | Sinterklaas's steamboat (240×180) for the beach finale     |
| `public/assets/sprites/jellyfish.png` | Custom (this repo)       | Beach jellyfish: two drifting frames                       |
| `public/assets/sprites/bird.png`      | Custom (this repo)       | Seagull hazard: two wing frames                            |
| `public/assets/sprites/pepernoot.png` | Custom (this repo)       | Pepernoot: collectible, and what Sinterklaas throws        |

## Sound

- Sound effects are synthesised in the browser by `src/game/audio.ts` (Web Audio); there are no
  sound files to license.
- Optional: a recorded eating sound as `public/assets/audio/eat.mp3` replaces the synthesised
  crunch when a pepernoot is picked up (record one or use a CC0 clip, and note its source here).
  Keep it short: anything past 0.8 s is cut off.
- Background music: put the song as `public/assets/audio/Hee gaode mee.mp3`. It loops quietly from
  the moment the hike starts; the speaker button in the top bar mutes everything. Without the file
  the game plays without music. Only add a recording you are allowed to use, and remember the site
  is publicly reachable.

## Editing the custom sprites

The custom sprites are generated from pixel grids in `tools/make-sprites.py`, using the Kenney palette and an automatic dark outline. Change the grids or colours (for example the hiker's hair, top, shorts or backpack colours), then run:

```sh
python tools/make-sprites.py
```

## Licences

Kenney assets are CC0 (public domain); crediting “Kenney (www.kenney.nl)” is appreciated but not required. The custom sprites were created for this game. Document the source and licence of any new art here before shipping.
