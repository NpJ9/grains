# Grains

Slow vintage film visuals for the browser that can follow live music, with a timeline for making videos. Open `index.html` directly in Chrome or Edge; there is no build step. There is also a Windows app, see the end.

- `js/scenes.js` space and laboratory pictures (one GLSL function each) and the mirror shapes
- `js/scenes-film.js` pictures and reels after Whitney, Smith, McLaren, Ruttmann, Belson and Lye
- `js/scenes-light.js` lights and grainy animation: city bokeh, night road, projector beam, neon, sand, charcoal and so on
- `js/scenes-trails.js` long exposures with a moving camera: neon swooshes, whip pans, zoom bursts, tunnel lamps, lens ghosts
- `js/scenes-lab.js` pictures made for the experiments: jellyfish, nerve cells, wet window, ripple pool, reactor core, cracked screen
- `js/scenes-shapes.js` moving shapes after particular films by Fischinger, McLaren and Lye: rings, diamonds, squares, spirals, paper discs, cells, painted bands
- `js/effects.js` effects, palettes, film stocks, and the engine's internal passes
- `js/racks.js` racks: 32 ready-made chains of effects, 12 of them experiments
- `js/patch.js` the reel format, movers, `SOURCES` (things that can move a control) and the default music reactions
- `js/movers.js` movers: LFOs and envelopes with drawn shapes, when they run, and the ready-made ones; `js/sketch.js` the editor for drawing them
- `js/reels.js` built-in reels
- `js/mixes.js` reels made by picking from random mixes: 20 with the Bubble chamber, with movers in tempo, and 48 experiments wired to bass, mids, highs and hits; `js/mixes-more.js` 12 quiet, minimal reels and 12 made of moving shapes
- `js/ear.js` live listening: loudness, bass, mids, highs, hits, plus the waveform and spectrum the pictures can draw
- `js/engine.js` WebGL2 rendering, `js/ui.js` the panel on the right, `js/app.js` clock, saving and keys
- `js/devices.js` the strip of modules along the bottom: every picture, effect, rack and mover with its dials, and the info box
- `js/faces.js` the small drawing on each effect, `js/stills.js` the small pictures, kept between visits
- `js/splash.js` the start screen and its 13 openings, `js/logos.js` the names to choose from and the 20 logos, `js/letters.js` their lettering
- `js/files.js` Save, Open, New, recent films and earlier versions, the same code for the browser and the app
- `js/help.js` every explanation in the app: the info box and the Learn tab both read it. `js/learn.js` the Learn tab and its lessons

**The start screen:** Continue, Make a music video, Play live or Open a film. Click the logo at the top left to come back to it. Change the name, logo and opening flicks through all of them: left and right for the logo, up and down for the opening, Page Up and Page Down for the name.
Any name can be typed in, and any logo can set it: `lay` in `logos.js` puts the lettering together from `letters.js`. Only the logo changes with the name; the rest of the app still says Grains.
An opening is an ordinary picture (`SPLASHES` in `splash.js`) drawn by the same engine and effects as the film, with the logo as its file. It is compiled only when it is chosen. The choice is kept in `localStorage` as `grains.look`.

**Speed:** the picture lowers its detail when the computer cannot keep up and raises it again afterwards (`Detail` in `engine.js`). Clips on the timeline are kept from one drawing to the next (`made` in `timeline.js`), and choosing one moves only the highlight (`mark`).
Avoid reading sizes or scroll positions right after changing the page; it makes the browser lay everything out again.

**Add a picture or effect:** add one entry to `SCENES` or `EFFECTS`. The strip and the panel build themselves from those lists.
Then explain it in `help.js` (`HELP_FX` or `HELP_SCENE`), and give an effect its small drawing in `faces.js`.
Give a picture `pal:0` and it gets the Palette control; its shader then reads `uPal[0]` (dark sky) and `uPal[1..4]` (lamps). Add colours to `PALETTES`, at the end, so saved films keep theirs.
A picture's `ear` entry says which of its controls follow the music by default.

**The devices:** the strip runs left to right, as the picture does: pictures, effects, movers. Drag a dial up or down, Shift for fine steps, double-click to reset, click the number to type. The wave beside a dial lets a mover or the music turn it.
Drag a title bar to reorder, double-click it to fold. Ctrl Alt L hides the strip. On the timeline it shows whatever is selected: a clip, a track, a sound or the whole film.
A module is built again only when something it shows has changed (`keep` in `devices.js`): anything new it shows must be part of what `keep` compares.

**Listening:** Microphone or interface works everywhere. This computer (system audio) works only in this local copy,
in Chrome or Edge on Windows: choose Entire screen and switch on system audio. Sound played through an ASIO driver may not be included.
Opened as a file, the browser asks for the microphone each time.

## The timeline

Press Timeline. Reels, single pictures, and your own videos, photos and songs go on tracks; Export writes an MP4.

- `js/film.js` the film as plain data, and `Vault`, which keeps it and its files in this browser (IndexedDB)
- `js/cut.js` works out any frame of the film, playback, your own videos, undo, opening and saving
- `js/sound.js` measures songs ahead of time, plays them, mixes them for export
- `js/tempo.js` finds a song's tempo and where its bars begin. `lay` and `align` in `cut.js` then put the song on the grid
- `js/timeline.js` tracks, clips, toolbar and the panel's timeline views
- `js/lanes.js` automation: lanes under a track where any control is drawn over time
- `js/record.js` recording: what is turned while the film plays becomes automation
- `js/midi.js` MIDI devices: linking knobs and pads to controls, and what they do when they move
- `js/area.js` highlighted time, the cursor, copy and paste, and the commands behind the keys
- `js/marks.js` markers: named places in the film
- `js/export.js` draws every frame in full and encodes it. Your own videos are decoded picture by picture for this (`reader` in `cut.js`), because a `<video>` can hand over a late frame when the computer is busy
- `js/vendor/mediabunny.min.js` third-party MP4 writer (mediabunny 1.66.8, MPL-2.0), loaded only when exporting

**Rules worth keeping:** a frame depends only on its place in the film, never on how you got there, so preview and export match.
Times are in beats, except how far into a sound file a clip starts, which is in seconds. A clip holds an ordinary reel, so new pictures and effects work on the timeline by themselves.

**Working like Ableton Live:** the mouse and keys follow Live's Arrangement. The full list of keys is under Learn, Keys.

- A clip moves by its title bar and is trimmed at the ends of it. Dragging anywhere below the title bar, or in empty space, highlights time, across as many rows as you like.
- Ctrl X, C, V, D, E, L and Delete work on what is highlighted, or on the chosen clip. Pasting and duplicating replace what was there. Dragging a clip over another still dissolves between them.
- Space plays from the blue cursor, Shift Space carries on from where it stopped.
- Ctrl T adds a track in the desktop app. A browser keeps it for its own tabs, so use Add a track there.

**Songs and the grid:** the first song dropped in sets the tempo of the film, and its first beat goes on a bar line, so clips that snap to the grid land on the beat. Silence before the first beat is trimmed.
Click the song for the Beat device: Half, Double, Beat earlier, Beat later, and Bar starts at cursor (Live's Set 1.1.1 Here). Later songs keep the film's tempo unless you press Use its tempo.

**MIDI:** press MIDI at the top (Ctrl M), click a control, move a knob or press a pad. Or right-click any control. Links in Live and to buttons stay in the app and work in every preset; links on the timeline are saved in the film. Chrome, Edge and the desktop app can do this.

**Recording:** press the red button on the timeline, or R, and turn anything while the film plays, by mouse or MIDI. A take writes over what was there from the moment you touch a control, and is one step to undo.

**Automation:** press A, or U for one track. Near the line a faint point shows where a click will add one; press and drag to place it in one go. Away from the line a drag highlights and a double-click adds a point. Click a point to choose it, then Delete, or double-click it to remove it. Ctrl-drag the line to move a stretch, Alt-drag to bend it,
Alt double-click to straighten it. Drag the background to highlight, then copy, paste or duplicate it, also onto a different control. The small squares round a highlight stretch, squash and tilt it. Right-click for shapes and exact values.
Automation on a clip moves with the clip; on a track or the whole film it stays put, like Live with Lock Envelopes on. The Ctrl Shift commands (duplicate, delete, copy time) move all of it.

**Speed:** a clip, a track and the whole film each have a Speed that can be drawn, moved by a mover or linked to MIDI. The three multiply, and zero stands still. It is the speed of the picture only: cuts, effects' own clocks and the song keep time.
`run` in `cut.js` adds the speed up from the start of the clip, so any frame can still be reached directly.

**Folding:** the arrow on a track or a lane folds it to a thin strip; Alt-click folds them all. G folds the row last clicked, Alt G everything. What is folded is kept in the film (`folded`) but is never a step to undo or a change to save.

**Markers:** M drops one at the cursor, or on the beat while playing. Click to go there, drag to move, double-click to rename, right-click for more. Ctrl Left and Right jump between them, and clips snap to them.

**Racks:** Add, then Racks. Drag one onto a track. In the strip a rack shows its Amount and everything inside; change it, name it and press Save rack to keep it with yours.
Group into a rack turns the single effects in use into one. Everything in a rack can be automated. In the data a rack sits in `fx` among the single effects and has its own `fx`; use `flatFx`, `fxParams` and `fxName` rather than assuming `EFFECTS[f.id]`.
To add a built-in one, add an entry to `RACKS` in `racks.js`.

**Films:** the name at the top says whether the film is saved. Click it for New, Open, recent films, Save as, Rename and earlier versions. Ctrl S saves, Ctrl O opens. One `.grains` file holds everything, with your videos and songs inside.
Work in progress is also kept by itself, saved or not. A version is put aside every ten minutes of changes and whenever another film takes its place; the last six are under Go back to.
Chrome and Edge save over the same file. Other browsers download a copy each time. Exporting needs Chrome or Edge.

## The desktop app

The same page in its own window (Electron), for Windows. It works offline and adds:

- Drop songs, videos and photos anywhere on the window (in the browser too). Over the live visuals this opens the timeline.
- Double-click a `.grains` file to open it. Ctrl N starts a new film.
- Music, This computer: one press, no sharing window.
- Exports carry on while the window is minimised, and replace an older video only once finished. Ctrl Shift R opens Export, F11 fills the screen.
- It uses the faster graphics card, keeps the screen awake while the film plays, and, with the start screen switched off, comes back where you left it.

**Make the installer:** `node desktop/build.mjs` (Node 22 or later). It prints where the installer is. Everything bulky goes in `%LOCALAPPDATA%\Grains-build`, outside the project. Raise `version` in `desktop/package.json` first; installing over the old one keeps your films and reels.
**Try a change without building:** after one build, run `%LOCALAPPDATA%\Grains-build\app\node_modules\electron\dist\electron.exe desktop`. F12 opens the developer tools.

- `desktop/main.js` the window, files, and what the page is allowed to do. The page never gets a file path, only a token for a file you chose
- `desktop/preload.js` the full list of what the page can ask for
- `js/desktop.js` the page's side: the disk that `files.js` saves to, and the window. `Desktop` is null in a browser, which is how shared code tells the two apart
- `desktop/icon.html` draws `icon.ico`

The installer is not signed, so Windows may warn anyone who downloads it. The app keeps its own reels, racks and current film, separate from any browser: move a film by saving it in one and opening it in the other.
The font is Jost (SIL Open Font License, `css/fonts/OFL.txt`), kept here so nothing is fetched.
