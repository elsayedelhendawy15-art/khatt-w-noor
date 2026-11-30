# خط ونور — Khatt w Noor (v3 studio)

Files: `engine.js` (engine v2) · `studio.js` (v3 layer) · `scenes.js` (your script) · `index.html` + `app.js` + `style.css` (preview player).

## Use
Edit `SCRIPT` in `scenes.js` (one line = one beat; `/` = line break; `*word*` = orange keyword), open `index.html`.
`?series=din|edu|fun` · `?intro=0` · `?outro=0` · `?r=9x16|16x9|1x1|4x5`.

## Render to MP4
    node render.js index.html frames 30 3 1080 1920
    ffmpeg -framerate 30 -i frames/%05d.jpg -c:v libx264 -pix_fmt yuv420p out.mp4
Voice sync / sfx: use the skill's sync.py + sfx.py on `out/meta.json`. The beat count in timing.js must equal BEATS
(intro and outro are beats with no words — use `?intro=0&outro=0` while syncing, or give them an empty word list; not tested).

## v3
- 10 scenes in `LIB`, picked from the meaning of each line (keywords in `KEYS`), never the question scene by accident, max 2 repeats in a row
- Series presets (`SERIES`): outfits rotation + closing line; background rhythm alternates light/dark, wipe on a flip, iris otherwise
- Intro (spark rises, rings, logo) and outro (spark, call-to-action, logo); the orange spark `spark()` / `sparkDrop()` is the channel motif
- `reveal(svg, k)` draws any line-art scenery on stroke by stroke
- Camera shot cycle per beat (wide / pan / close push); per-scene sound-effect cues
Add a scene: add an entry to `LIB` (+ `LIB_BG`, `LIB_SFX`, keywords in `KEYS`).
