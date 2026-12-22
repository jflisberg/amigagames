# Dune Hopper (working title): implementation plan

An original buggy racer in the spirit of late-80s Amiga games. The genre and the
hardware feel are the inspiration. The name, art, tracks, music and text are all new;
nothing is copied, traced, sampled or ripped from an existing game.

## 1. The game

- **View:** behind the buggy, pseudo-3D road with curves and hills.
- **Goal:** reach each checkpoint before the timer runs out; finish all five stages.
- **Hook: tyre pressure.** One key toggles soft/hard tyres. Soft grips on loose
  sand but is slower on packed ground; hard is the reverse. Reading the surface
  ahead is the core skill.
- **Jumps:** crests launch the buggy at speed. Land straight for a small boost;
  land while steering hard and you slide.
- **Hazards:** rocks, driftwood, water, rival buggies. A crash costs time, not lives.
- **Score:** distance + time left + clean landings. High scores in `localStorage`.

| Action | Keyboard | Touch |
|---|---|---|
| Steer | Left/Right or A/D | Left-side pads |
| Accelerate / brake | Up/Down or W/S | Auto-accelerate / brake pad |
| Tyre toggle | Space | Tyre button |
| Pause / mute | P / M | Corner icons |

## 2. Technical choices

- **One file:** `index.html` with inline CSS and JS. No libraries, build step,
  network requests or external assets. Opens by double-click.
- **Rendering:** Canvas 2D. The game uses a 320x256 coordinate system (PAL Amiga
  low-res) but draws at up to four times that, lowering it if the frame rate drops.
- **Look:** smooth sky gradients, distance haze, soft shadows, dust and glowing
  lights, with one colour theme per stage. Optional scanline overlay.
- **Loop:** fixed 60 Hz simulation, rendering on `requestAnimationFrame`.
- **Art:** sprites drawn in code with a small vector toolkit, rendered once to
  offscreen canvases at startup. The buggy has straight, left, right and airborne frames.
- **Audio:** Web Audio API, everything synthesised. Starts on the first key/tap.

### Sections of index.html

1. Constants and palettes
2. Input
3. Audio: synth, tracker, effects
4. Sprite data and decoder
5. Track builder and stage data
6. Road projection and rendering
7. Physics, rivals and collisions
8. Game states: title, stage intro, race, results, game over, high scores
9. Main loop

## 3. Road engine

- A track is an array of segments: `{curve, y, surface, sprites}`.
- Project each segment to the screen, draw near to far, and clip against the
  highest road line drawn so far so hills hide what is behind them.
- Draw scenery and rivals far to near, clipped by the same hill line.
- Three parallax layers behind the road: sky, distant land, near dunes.
- The buggy goes airborne when the ground falls away faster than gravity
  pulls it down.

Handling starts from this surface table, then gets tuned by playing:

| Surface | Grip soft / hard | Top speed soft / hard |
|---|---|---|
| Packed sand | 0.9 / 1.0 | 80% / 100% |
| Loose sand | 0.8 / 0.45 | 82% / 48% |
| Wet sand | 0.75 / 0.6 | 85% / 85% |
| Boardwalk | 0.9 / 1.0 | 80% / 100% |

## 4. Tracks

Stages are written with a compact builder, e.g. `straight(40)`, `curve(30, 4)`,
`hill(20, 60)`, `surface('loose')`, `place('rock', 0.5)`.

| # | Stage | Look | What it teaches |
|---|---|---|---|
| 1 | Lantern Bay | Morning, pastel huts | Steering, wide curves, mostly packed sand |
| 2 | Saltgrass Dunes | Noon, tall grass | Hills, jumps, first loose-sand sections |
| 3 | Low Tide Flats | Overcast, reflections | Wet sand, long slides, tidal pools |
| 4 | Old Pier Run | Sunset, timber | Narrow boardwalk, tight turns, traffic |
| 5 | Lighthouse Night | Night, sweeping beam | Everything combined, short sight lines |

Each stage lasts about 55-75 seconds with two checkpoints and a finish.

## 5. Music and sound

**Music:** a small four-channel tracker in the style of Amiga modules.
Patterns are 64 rows of note/instrument/effect data, scheduled slightly ahead on the
audio clock. Channels are panned left/right as on the Amiga, softened for headphones.
Instruments are short 8-bit samples computed at startup and played at different
speeds. Effects: arpeggio, slide, vibrato, volume, echo. All tunes are new compositions:

- Title: bright and mid-tempo
- Race A (stages 1, 2, 4): fast, driving bass
- Race B (stages 3, 5): darker, more space
- Short jingles: checkpoint, stage clear, game over

**Effects:** engine (pitch follows speed, rises in the air), sand skid, landing thump,
crash, water splash, tyre hiss, rival pass-by, countdown beeps, low-time warning.
Music and effects have separate volumes; music ducks slightly under crashes.

## 6. Milestones

| # | Build | Done when |
|---|---|---|
| 1 | Canvas, loop, input, flat and curved road | Drivable at a steady 60 fps |
| 2 | Hills, clipping, jumps, parallax | Crests hide the road and launch the buggy |
| 3 | Surfaces, tyre toggle, handling | Wrong tyres are clearly slower, still drivable |
| 4 | Sprites, scenery, hazards, rivals, collisions | Stage 1 plays start to finish |
| 5 | Timer, checkpoints, HUD, all game states | Full loop from title to high scores |
| 6 | Sound effects | Every event is audible; mute works |
| 7 | Tracker and music | Tunes loop without gaps or drift |
| 8 | Stages 2-5 | Each can be finished with time to spare, but not easily |
| 9 | Touch controls, scanlines, balancing | Playable on a phone; no console errors |

Milestone 3 is the key checkpoint: if driving is not fun there, fix it before
adding content.

## 7. Testing

- A `?debug` flag shows fps, segment and surface, and allows starting on any stage.
- A scripted auto-driver runs each stage to confirm it can be finished in time.
- Check Chrome, Safari and Firefox, opened directly from disk.
- Check: tab switching pauses the game, audio resumes, and the game still runs if
  `localStorage` is unavailable.

## 8. Risks

- **Handling feel** is the largest unknown, so it comes before art and content.
- **Audio start rules** differ between browsers; the title screen requires a key/tap.
- **File size and readability:** keep data compact and sections clearly marked;
  target under 200 KB.

## 9. Not in the first version

Multiplayer, track editor, online scores, gamepad support.

## 10. Seaside Arcade

Dune Hopper is now one of four games behind a shared menu. The games share input, audio,
drawing tools, touch buttons and a common title/game over/high score flow.

- **Tide Runners:** top-down boat racing. Three laps, three rivals, coins, current pads
  and buoys. Finish in the top three to go on; spend cash on engine, handling and turbo.
- **Beacon Breaker:** brick-breaking with light. Hitting the same colour in a row raises
  the bonus. Five power-ups and eight levels.
- **Salvage Moon:** gravity flying. Tow each cargo pod to the landing pad with limited
  fuel and hull. Fuel cans, mines and gas vents. Five caves.

Ideas for later: a submarine shooter, a wind-up robot puzzle game and a platformer.

## 11. Dune Hopper: stages 6-10

| # | Stage | What's new |
|---|---|---|
| 6 | Driftwood Forest | Ramps over fallen trees, dense pines and mist |
| 7 | Red Canyon | Narrow ledges, big jumps, falling rocks |
| 8 | Monsoon Coast | The road floods as time passes, so the best tyres change |
| 9 | Frozen Shore | Ice: fast, with very little grip |
| 10 | Volcano Beach | Lava to jump, steam vents that push the buggy sideways |

Forks (stages 2 and 5-10 have one each) split the road in two: one side is faster but has
hazards, the other is slower or clear. Players can start at any stage they have reached.

## 12. Clockwork Harbour and Midnight Post

- **Clockwork Harbour**: a gentle puzzle game about guiding a crowd. Ten wind-up toys walk by
  themselves; the player places a few tools to get enough of them to the ferry. Eight levels,
  no weapons. Toys that fall in the water are only lost for that attempt.
- **Midnight Post**: a Christmas flight over five towns. Timing decides whether a parcel lands
  in the chimney, matching ribbons double the points, and warmth is the time limit.
- Tests: each harbour level must fail untouched and work with a reference solution, and an
  autopilot must complete every town.

## 13. Shared top lists

- One Netlify function (`/api/scores`) and one stored document with the ten best per game.
- Writes only succeed if nobody else has written since the last read; otherwise it retries.
- Scores are always saved on the device first and queued until the server has accepted them.
- `LIMIT` in the function is the highest score accepted per game. Raise it if a game gets longer.

## 14. Dune Hopper: stages 11-15

| # | Stage | What's new |
|---|---|---|
| 11 | Mangrove Maze | Crabs walk across the road, two forks in a row, tide water |
| 12 | Sandstorm Pass | Gusting crosswind (`wind` in the stage data), strongest in the air |
| 13 | Glacier Gorge | Ice on narrow ledges, falling icicles, meltwater to jump |
| 14 | Thunder Pier | Broken planks to jump, storm wind, flooding and heavy traffic |
| 15 | World's End | Every hazard combined, four sections and the tightest time limit |

- Wind starts calm and swings from side to side; the arrows under the clock show direction and strength.
- In forks and on ledges, every hazard leaves a gap; `tests/autodrive.mjs` checks this for stages 11-15.
- The stage picker shows three columns of five.
