# Seaside Arcade

Six original games in the spirit of the Amiga years, in a single HTML file with no
libraries and no external assets. Graphics are drawn in code, and the music plays from
8-bit samples the page computes itself.

The names, art, levels and music were made for this project.

| Game | What you do |
|---|---|
| **Dune Hopper** | Race a buggy over fifteen stages, match your tyres to the ground, jump obstacles and pick a side at forks |
| **Tide Runners** | Race powerboats on five courses and upgrade your boat between races |
| **Beacon Breaker** | Shatter eight sea-glass pictures with a bouncing light |
| **Salvage Moon** | Fly into five caves, hook the cargo and tow it home |
| **Clockwork Harbour** | Place planks, springs, turnstiles and fans to guide wind-up toys to the ferry, on eight levels |
| **Midnight Post** | Fly a postal owl over five snowy towns on Christmas Eve and drop parcels down the chimneys |

## Play

Open `index.html` in a modern browser. No build step or server is needed.

| Game | Left/Right (A/D) | Up (W) | Down (S) | Space |
|---|---|---|---|---|
| Dune Hopper | Steer | Accelerate | Brake | Change tyres |
| Tide Runners | Steer | Accelerate | Brake | Turbo |
| Beacon Breaker | Move mirror (or use the mouse) | Launch | - | Launch |
| Salvage Moon | Rotate | Thrust | - | Hook or release cargo |
| Clockwork Harbour | Move cursor (or use the mouse) | Move cursor | Move cursor | Place or remove a tool |
| Midnight Post | Slower / faster | Flap | Dive | Drop a parcel |

In Clockwork Harbour, 1-4 or X chooses a tool, Enter starts the toys (and speeds them up) and R
resets them.

P pauses, Q quits to the title while paused, Esc returns to the menu from a title screen,
M mutes and C toggles scanlines. On touch screens, buttons appear automatically.

In Dune Hopper you can start at any stage you have already reached. Progress is
stored in your browser only.

## Top lists

Each game has a shared top ten that everyone sees, plus a list for the device you play on.
Press T on a title screen (or tap the top line) to open them. The shared list stores only the
three characters you enter and the score. Without a connection the games work as usual, and
waiting scores are sent later. The server rejects impossible scores and limits how often
someone can send, but it cannot fully prevent cheating. Games opened with `?debug` are not sent.

## Development

Run `npm install` once, then `npm test` for all tests or `npm run dev` to try the page with the
shared lists at http://127.0.0.1:8092.

- `index.html`: everything, in numbered sections
- `netlify/functions/scores.mjs`: the shared top lists, stored in Netlify Blobs
- `tests/scores.mjs`: tests the shared top lists with local storage
- `tests/autodrive.mjs`: drives every Dune Hopper stage without a browser
- `tests/arcade.mjs`: plays every level of the other five games without a browser
- `index.html?game=dune|tide|beacon|moon|clock|post`: opens one game directly
- `index.html?debug&game=moon&stage=3`: starts on a given stage
- The drawing resolution drops automatically if the frame rate stays below 50
- `PLAN.md`: the design and implementation plan

## Hosting

Import the repository in Netlify. `netlify.toml` holds the settings, publishes only
`index.html` and deploys the score function.
