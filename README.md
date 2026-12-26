# Grains

Slow vintage film visuals for the browser that can follow live music, with a timeline for making videos. Open `index.html` directly in Chrome or Edge; there is no build step.

- `js/scenes.js` space and laboratory pictures (one GLSL function each) and the mirror shapes
- `js/scenes-film.js` pictures and reels after Whitney, Smith, McLaren, Ruttmann, Belson and Lye
- `js/scenes-light.js` lights and grainy animation: city bokeh, night road, projector beam, neon, sand, charcoal and so on
- `js/scenes-trails.js` long exposures with a moving camera: neon swooshes, whip pans, zoom bursts, tunnel lamps, lens ghosts
- `js/effects.js` effects, palettes, film stocks, and the engine's internal passes
- `js/patch.js` the reel format, movers, `SOURCES` (things that can move a control) and the default music reactions
- `js/reels.js` built-in reels
- `js/ear.js` live listening: loudness, bass, mids, highs, hits, plus the waveform and spectrum the pictures can draw
- `js/engine.js` WebGL2 rendering, `js/ui.js` panel, `js/app.js` clock, saving and keys

**Add a picture or effect:** add one entry to `SCENES` or `EFFECTS`. The panel builds itself from those lists.
Give a picture `pal:0` and it gets the Palette control; its shader then reads `uPal[0]` (dark sky) and `uPal[1..4]` (lamps). Add colours to `PALETTES`, at the end, so saved films keep theirs.
A picture's `ear` entry says which of its controls follow the music by default.

**Listening:** Microphone or interface works everywhere. This computer (system audio) works only in this local copy,
in Chrome or Edge on Windows: choose Entire screen and switch on system audio. Sound played through an ASIO driver may not be included.
Opened as a file, the browser asks for the microphone each time.

## The timeline

Press Timeline. Reels, single pictures, and your own videos, photos and songs go on tracks; Export writes an MP4.

- `js/film.js` the film as plain data, and `Vault`, which keeps it and its files in this browser (IndexedDB)
- `js/cut.js` works out any frame of the film, playback, your own videos, undo, opening and saving
- `js/sound.js` measures songs ahead of time, plays them, mixes them for export
- `js/timeline.js` tracks, clips, toolbar and the panel's timeline views
- `js/lanes.js` automation: lanes under a track where any control is drawn over time
- `js/export.js` draws every frame in full and encodes it
- `js/vendor/mediabunny.min.js` third-party MP4 writer (mediabunny 1.66.8, MPL-2.0), loaded only when exporting

**Rules worth keeping:** a frame depends only on its place in the film, never on how you got there, so preview and export match.
Times are in beats, except how far into a sound file a clip starts, which is in seconds. A clip holds an ordinary reel, so new pictures and effects work on the timeline by themselves.

**Automation:** press A, or the small line button on a track. Choose what and which control, then click to add a point. Drag a point to move it, drag the line to lift
a stretch, double-click a point to delete it, press B to draw freehand, hold Alt to ignore the grid. Each effect also has an Off/On lane.
In the panel, right-click a slider and choose Automate this. Automation on a clip moves with the clip; on a track or the whole film it stays put.

**Films:** Save a copy writes one `.grains` file with your videos and songs inside. Exporting needs Chrome or Edge.

**Desktop app later:** `film.js`, `cut.js`, `sound.js` and `engine.js` can move across as they are. `Vault` and the saving parts of `export.js` are what would change.
