# Hired Guns — web port

[Play Hired Guns in your browser](https://hiredguns.eringen.com/)

A faithful browser port of the original Hired Guns, using the archived Amiga
CD32 development material as a source reference and allowing its enhanced graphics.

Preserve the original four-character views, gameplay rules, levels, inventory,
combat, puzzles, and atmosphere. A map editor is out of scope.

Mobile friendly on phones and tablets: rotate to landscape for an enlarged
active character view, tappable squad views, and on-screen movement, fire,
reload, and inventory controls.

**Desktop gameplay**

![Original four-character desktop gameplay in Abandoned Depot](docs/screenshots/desktop.png)

**Mobile touch UI (landscape)**

![Mobile gameplay with a large active view, squad previews, and touch controls](docs/screenshots/mobile.png)

## Current state

Run `make preview` to build and serve the game. Building requires Python 3.9+ with
Pillow, a C compiler, Make, CMake, curl, and FFmpeg with MP3 encoding. Node.js 24+
is required for the multiplayer server and tests. The Docker build installs its
own build dependencies.

Every build verifies the original archive, starts with an empty `build/preview`,
and renders all nine original MED modules through pinned libxmp 4.6.2: title,
character selection, campaign map, death, and five mission briefings. All 42
sound/ambient samples are lossless WAV wrappers around the original 8SVX PCM,
with original loop boundaries and Amiga playback periods. Generated provenance
records identify each original audio source and its SHA-256.

This repository uses Canvas 2D and the original artwork. The separate HD project
owns the isometric/Three.js/WebGL experiments. They are not built or shipped here.

Start a campaign to select four of the twelve characters. Use Left and Right to slide the portrait strip and Enter to add the highlighted character. Backspace removes the last choice. Press Enter again when the team is complete. Training assigns Cheule, CIM, Rorian and Jenillee.
On the campaign map, hold the arrow keys to move the red crosshair. The map scrolls beneath it. Aim at a dot to read the location report, then press Enter to enter a reachable mission. You can also tap a destination. On a completed area, F1 replays the mission and F2 travels there. A new game starts fresh. Continue a saved game restores a manual save. In a mission, press 1–4 to select a character. Mouse clicks act directly on
the character under the pointer. Click the upper centre to walk forward, the
lower centre to back up, the sides to turn and the lower corners to strafe.
Left-click the centre to use the held item, fire or push a block. Right-click
there to pull or reload. Right-click the pickup area at the lower left when
standing over equipment. The HUD tabs open View, Store, DTS and Stats. In
Store, click the middle pack item to equip it or the held item to stow it.
Click the information icon to read the held item's original description.
Click the yellow team square on each character who should move with the group. Move a team member to lead the others along that character’s recent route.
Arrow keys move and turn. Shift+Left/Right strafes, and Shift+Down pulls. With a hand grenade equipped, Shift+Up cycles four throw powers. Space fires or throws at the selected power. E interacts, and P also pulls. The inventory shows the
original equipment art and descriptions. Equip, stow, reload, drop, and pick up
items independently for each character. Escape opens the mission menu. To reveal the extra HTML controls for the current page, type `details` in the developer console and press Enter. Resume
preserves the current mission, while Start mission resets it. Choose **Save current game** in the mission menu, select one of five positions with F1–F5 or a tap, enter a description and confirm. **Load saved game** in the mission menu and **Continue a saved game** at the title screen open the same five positions. Refresh returns to the opening credits.

The game includes all 47 development maps: the 41 installed CD32 maps and six
additional development maps. The original emulator, disk image, and conversion
experiments are no longer part of this project or its deployment.

Run `node tools/read-level.mjs` for a text slice of the first training floor.
The [source audit](docs/source-audit.md) describes the 68k sources, and the
[porting plan](docs/porting-plan.md) tracks the independent portable core.

## Obtain and inspect the reference files

Requires Python 3.9 or later, `make`, and `curl`:

```sh
make source
make inventory
```

Or import an existing download:

```sh
python3 tools/import_source.py /path/to/HiredGunsCD32_DevFiles.tar.xz
```

The importer verifies the pinned SHA-256 before extraction, refuses unsafe archive
paths and links, and records every archive file's size and SHA-256. `make source`
keeps only the 290 inputs listed in `tools/source-files.txt`, removing verified
unused files from a previous full extraction. It refuses to overwrite or delete
modified references. The complete archive remains available for recovery and
historical research; `make source-full` extracts it again.

- `external/original/HiredGunsCD32_DevFiles/` — original reference files.
- `build/source-inventory.json` — reproducible file inventory.
- `docs/` — findings, scope, and implementation milestones.
- `tools/` — project tools; archive executables are never run by the importer.

Downloaded and extracted material and generated output are Git-ignored.

Source: [Internet Archive development files](https://archive.org/details/hired-guns-cd-32-dev-files).

## Running the game

From the project root, run `make preview` to build and serve single-player at
`http://localhost:8000/`. For an existing build, run
`python3 tools/serve.py --bind 0.0.0.0 --port 8000`.

For multiplayer, build the same assets with `make preview-build`, install the
Node dependency with `npm ci`, then run:

```sh
PUBLIC_ORIGIN=https://hiredguns.eringen.com npm start
```

This serves both game modes on port 8013. Forward HTTP and WebSocket requests
to the same process. The server allows at most **128 connected players across
all rooms**. Existing players can reconnect at capacity; additional players
receive a server-full message. The host chooses Multiplayer, player count, game type,
characters and mission. Open the copied invite in each additional browser.
Each player controls one character and sees the selected squad's viewports.
In View, Space fires, Shift+Up selects hand grenade power, and Shift+Down
pulls a block or reloads from compatible ammunition. Campaign progress belongs
to the room. Empty rooms expire after two minutes. Disk saves are single-player.

### Phone and tablet controls

Tap the original view regions to walk, turn, strafe, or interact. Hold a region
for about half a second and release to use its right-click action, such as
pulling in the center of the view. When standing on an item, tap its lower-left icon or the **Use** button (now labeled **Pick up**) to put it in your pack. Slide the item list up or down in Store, or drag an active DTS map in either direction. With a hand grenade equipped, hold the center throw area to charge from 1/4 to 4/4, then release to throw. Drag away to cancel the throw.

On phones and tablets, rotate to landscape. Your active character fills the large view on the left. In solo play, tap a teammate’s smaller view to select them. In multiplayer, each device enlarges its own character. Use the left pad to walk forward, walk backward, or turn. Hold the horizontal arrows on the right to strafe. Both thumbs can act at once. Hold **Fire** for repeated bursts,
use **Pull / reload** to pull a block or reload, and tap **Throw power** to
cycle the strength of a held hand grenade. **Store** opens the pack, where
**Equip** and **Stow** act on the selected item. Tap the character name to
cycle through the squad in single-player. In multiplayer the name shows which
character you control.


## Docker deployment behind Nginx

Download the two pinned input archives, then build and start the image:

```sh
make external/downloads/HiredGunsCD32_DevFiles.tar.xz external/downloads/libxmp-4.6.2.tar.gz
docker compose up -d --build
curl -fsS http://127.0.0.1:8013/healthz
```

The multi-stage Dockerfile rebuilds the original assets and runs the gameplay,
audio, HTTP, and multiplayer tests. Its final image contains only the Node
runtime, `ws`, game code and runtime assets. No original archive, compiler,
emulator, HD assets, or test dependencies are included. The process runs as an
unprivileged user with a read-only filesystem and a health check. Compose binds
port 8013 to localhost for a host-installed Nginx proxy and sets
`PUBLIC_ORIGIN=https://hiredguns.eringen.com`.

Point the subdomain to the server, obtain its TLS certificate, then install
[`deploy/nginx.conf`](deploy/nginx.conf) in Nginx's `conf.d` directory. Adjust the
certificate paths if the server uses a different certificate layout. The config
redirects HTTP to HTTPS, forwards the original Host and scheme, and supports
WebSocket upgrades and long-lived multiplayer connections. Validate with
`nginx -t` before reloading Nginx. Nginx must forward `/rooms/` to this same
container; static assets and WebSockets share one origin.

If Nginx runs in Docker, attach it and the game to the same Docker network and
change `proxy_pass` to `http://game:8013` (the Compose service name). A host
loopback address from inside the Nginx container does not reach the game.

To prepare an image for a typical x86 Linux server from an ARM development Mac:

```sh
docker build --platform linux/amd64 -t hiredguns:original .
docker save hiredguns:original | gzip > /tmp/hiredguns-original-amd64.tar.gz
```

Transfer that image archive to the deployment host, then use `docker load` and
`docker compose up -d --no-build`. No database or volumes are required: solo
saves stay in each browser's local storage; multiplayer rooms are held in memory
and end when the server restarts. Use one game instance behind Nginx.

## Verification

```sh
npm ci
make preview-build
npm test
npm start
# In another terminal, with Chrome installed:
npm run test:browser
node tools/check-save-browser.cjs chromium http://127.0.0.1:8013
```

The browser screen check exercises the original menus, character selection,
campaign, training, inventory, saved games, and all 47 map starts. Additional
mobile and Safari checks are in `tools/check-touch.cjs` and
`tools/check-save-browser.cjs webkit`; install the WebKit runtime with
`npx playwright install webkit` first. Full campaign completion and exact timing
comparisons with the original release remain outside this deployment check.
