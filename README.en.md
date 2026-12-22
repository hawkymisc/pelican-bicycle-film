[日本語](README.md) | English

# Still, I Pedal — a pelican riding a bicycle

A 64-second 3DCG short film. A pelican rides along a stormy coastal road, leaps off a cape, and flies over a sea of clouds toward the sunrise.
The models, animation, scenery, music and sound effects are all made with code.

- Picture: three.js / GLSL (1920×1080, 30 fps, letterboxed widescreen)
- Music: a score written in Python (NumPy), played with CC0 orchestral samples
- Sound effects: rain, wind, waves, thunder, chain and bell, all synthesized

The Japanese title, 「それでも、漕ぐ。」, appears on screen in the last shot.

## Requirements

| | Used for |
|---|---|
| Node.js 20 or later | Bundling and driving the renderer |
| Python 3.10 or later | Music and sound effects |
| ffmpeg (with libx264) | Encoding |
| Google Chrome or Chromium | Rendering (WebGL2) |
| Noto Serif CJK JP and Noto Sans CJK JP fonts | The title. On Debian / Ubuntu: `apt install fonts-noto-cjk` |

## Usage

```bash
npm run setup      # install dependencies and report anything missing
npm run build      # soundtrack → every shot → out/film.mp4
```

You can also run each stage on its own.

```bash
npm run audio             # audio/mix.wav (under a minute)
WORKERS=2 npm run video   # scenes/*.mp4 (one file per shot; finished shots are skipped if you stop and restart)
npm run mux               # join everything into out/film.mp4
```

On a 2-core machine without a GPU, rendering every shot took about an hour with `WORKERS=2`.

Set `CHROME_PATH` to choose the browser and `CHROME_ARGS` to add launch switches.
If WebGL does not work on a machine without a GPU, try `CHROME_ARGS="--enable-unsafe-swiftshader"`.

### Checking or changing one part

```bash
node tools/snap.mjs a_ '[{"s":"leap","t":3.4}]'                          # a still → out/a_0.jpg
node tools/strip.mjs '[{"id":"a","s":"crash","t":0.9,"dt":0.35,"n":8}]'  # a run of frames
node tools/prof.mjs hero soar                                            # time spent in each render pass
rm scenes/10_leap.mp4 && node tools/render.mjs A leap && npm run mux     # re-render a single shot
```

## Shots

| # | Name | Seconds | What happens |
|---|---|---|---|
| 0 | `light` | 0–4 | A light approaches through the rain |
| 1 | `pedal` | 4–8 | Feet on the pedals |
| 2 | `hero` | 8–14 | Riding with the stormy sea behind |
| 3 | `face` | 14–18 | Profile close-up |
| 4 | `aerial` | 18–24 | Aerial view of the headland and lighthouse |
| 5 | `crash` | 24–28 | A huge wave breaks |
| 6 | `eye` | 28–32 | Light reaches the pelican's eye |
| 7 | `sprint` | 32–34.5 | Sprinting toward the light, seen from behind |
| 8 | `power` | 34.5–36 | The pedals speed up |
| 9 | `charge` | 36–38.5 | Standing on the pedals, seen from the front |
| 10 | `leap` | 38.5–44.5 | The leap off the cape |
| 11 | `soar` | 44.5–50.5 | Above the sea of clouds |
| 12 | `flock` | 50.5–55.5 | The flock joins |
| 13 | `finale` | 55.5–64 | Sunrise and title |

## Layout

```
src/film.js       shots, cameras, acting, lighting
src/pelican.js    the pelican (feathers, wings, leg IK, bill, scarf cloth simulation)
src/bike.js       the bicycle (frame, spokes, moving chain)
src/env.js        skies, ocean, road, terrain, rain, spray, lightning, lighthouse
src/clouds.js     the sea of clouds (ray-marched volumetric clouds)
src/engine.js     shadows, road reflections, motion blur, depth of field, bloom, color grading
src/mat.js        shared lighting and materials
src/studio.js     a simple studio for checking the models (tools/snap.mjs --entry studio.js)
audio/score.py    the score and its performance
audio/samp.py     the sampler
audio/sfx.py      sound effects
audio/master.py   mixing and loudness
audio/chk.py      pitch check for each instrument (run it inside audio/)
samples/          the samples in use, and the list of all candidates
```

## Assets and licenses

**Code**: [MIT License](LICENSE). It does not cover the samples in `samples/VSCO-2-CE/`, which are CC0 as described below.

**Orchestral samples**: [VSCO 2: Community Edition](https://github.com/sgossner/VSCO-2-CE) (Versilian Studios / Sam Gossner, Ivy Audio / Simon Dalzell), CC0 1.0.
The license allows redistribution, so the 183 files this score uses (about 260 MB) are bundled unmodified in `samples/VSCO-2-CE/`, together with the original `LICENSE` and `Readme.txt`. Project page: <http://vis.versilstudios.net/vsco-community.html>

If you change notes, dynamics or instruments, the score may need samples that are not bundled. This script downloads them from the original repository with `curl`, at a pinned commit, and verifies each file.

```bash
bash scripts/fetch-samples.sh            # everything in samples/manifest.tsv that is missing (about 560 MB)
bash scripts/fetch-samples.sh "F Horn"   # only paths containing this text
```

**Fonts**: Noto CJK (SIL Open Font License 1.1). Not bundled.

**Libraries**: three.js (MIT), esbuild (MIT), playwright-core (Apache-2.0) and others, installed through npm and pip.
