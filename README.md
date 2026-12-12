# KinoCraft Video Studio

Open-source (**MIT**) video editing studio, style builder, and 100% copyright-free asset toolkit built for both browser editing and **agentic coding apps** (**Claude Code**, **Antigravity**, **OpenAI Codex**, **Cursor**, and custom Node/TypeScript pipelines).

## What's Inside (100% Copyright-Free & Open Source)

| Category | Count | Details |
| --- | ---: | --- |
| **Video Templates** | **500** | Multi-track templates across 10 categories, 8 design styles, and 4 aspect ratios (`16:9`, `9:16`, `1:1`, `4:5`) |
| **After Effects** | **20** | Real-time 60fps compositing adjustment layers (`CC Light Sweep`, `Anamorphic Flare`, `Deep Glow`, `Saber`, `RGB Prism`, `VHS Tracking`, `CC Snowfall/Rainfall`, `Echo Trails`) |
| **Motion Graphics** | **100** | 20 live canvas engines (Lower Thirds, HUD/REC, Audio Bars, VU Meters, Ring Gauges, Marquees, Callouts, Countdowns, Quote Cards) |
| **Animation & Keyframes** | **100** | Real cubic-bezier easing curves (`[x1, y1, x2, y2]`), frame-stepping, and continuous loop presets |
| **B-Roll & Cutaways** | **100** | 100% copyright-free cinema plates with Ken Burns motion, optical grades, and `full`, `letterbox`, `pip-corner`, `split-left`, `split-right` layouts |
| **Background Music** | **10** | Copyright-free generative stereo tracks (`44.1kHz` 16-bit WAV export + synced timeline playback) |
| **Sound Effects (SFX)** | **14** | Procedural Web Audio SFX deck (Whooshes, Sub Booms, Braaams, Risers, UI Pops, Shutter, Vinyl) with WAV export |
| **Film LUTs & Style Kits** | **14** | 8 Film LUT color profiles (`Kodak 2383`, `Teal & Orange`, `Tokyo Twilight`, `Silver Halide Noir`, etc.) + 6 Style Kits + custom Style Builder |

---

## Install for Agentic Apps (Claude Code, Antigravity, Codex)

This repository includes native skill manifests and instructions for all major agent platforms:

- **Universal Agent Skills CLI** (`Claude Code`, `Codex`, `Antigravity`, `Cursor`, etc.):
  ```bash
  npx skills add chatipy/kinocraft
  ```
- **Claude Code**:
  Auto-discovers `.claude/skills/kinocraft-video-studio/SKILL.md` and `CLAUDE.md` when cloned or installed into a workspace.
- **Google Antigravity**:
  Auto-discovers `.agent/skills/kinocraft-video-studio/SKILL.md` and root `SKILL.md`.
- **OpenAI Codex**:
  Auto-discovers `.agents/skills/kinocraft-video-studio/SKILL.md` and `AGENTS.md`.
- **Install directly from GitHub via npm**:
  ```bash
  npm install github:chatipy/kinocraft
  ```

---

## Headless Agent CLI

Agents and developers can query all 800+ templates, styles, and assets directly from the terminal with structured `--json` output:

```bash
# View full inventory counts and categories
npm run kinocraft -- stats

# Search 500 video templates
npm run kinocraft -- templates --category "Reels & Shorts" --ratio 9:16 --limit 10 --json

# Browse 100 copyright-free B-roll & cutaways, 10 music tracks, 100 motion graphics, or 100 keyframes
npm run kinocraft -- assets --category broll --sub "Urban & Nightlife" --limit 10 --json
npm run kinocraft -- assets --category music --json
npm run kinocraft -- assets --category animation --sub "Bounce & Spring" --json

# List Style Kits and Film LUT profiles
npm run kinocraft -- styles

# Inspect full JSON specification for any template, asset, style kit, or LUT
npm run kinocraft -- inspect tpl-001

# Compose a full video project JSON + SRT captions + ready-to-run FFmpeg render command
npm run kinocraft -- compose \
  --template tpl-001 \
  --style kit-creator-viral \
  --broll broll-001,broll-011 \
  --music bgm-tokyo-lofi \
  --headline "MIDNIGHT IN TOKYO" \
  --captions "Every frame tells a story|Edited with KinoCraft" \
  --out project.json \
  --srt captions.srt \
  --ffmpeg

# Export the complete searchable catalog as one JSON file
npm run kinocraft -- export-catalog --out kinocraft-catalog.json
```

---

## Programmatic TypeScript / Node SDK

Import KinoCraft's headless SDK (`src/sdk/index.ts` or `kinocraft-video-studio/sdk`) inside any Node.js, Remotion, FFmpeg, or AI agent script:

```ts
import {
  KINOCRAFT_MANIFEST,
  searchTemplates,
  searchAssets,
  composeProject,
  generateSrtFromClips,
  generateFfmpegFilterRecipe,
} from 'kinocraft-video-studio/sdk';

const [template] = searchTemplates({ category: 'YouTube & Creators', limit: 1 });
const [broll] = searchAssets({ category: 'broll', subCategory: 'Creator & Workspace', limit: 1 });
const [music] = searchAssets({ category: 'music', limit: 1 });

const project = composeProject({
  templateId: template.id,
  brollIds: [broll.id],
  musicId: music.id,
  headline: 'OPEN SOURCE VIDEO STUDIO',
  captionLines: ['Zero watermarks', '100% copyright free'],
});

const srt = generateSrtFromClips(project.clips);
const { command } = generateFfmpegFilterRecipe(project, 'input.mp4', 'output.mp4');
```

---

## Run the Interactive Browser Studio

```bash
npm install
npm run dev
```

Open `http://localhost:3000` to use the 60fps HTML5 Canvas compositor, multi-track drag/resize timeline, Style Builder, 500-Template Library, Asset Library, SFX Deck, and WebM/PNG/SRT/WAV exporter.

---

## Deploy on Netlify at `https://vidcine.com/kinocraft`

This repository includes a pre-configured `netlify.toml` that builds KinoCraft with `VITE_BASE_PATH=/kinocraft/` so all JavaScript bundles, stylesheets, and cinema plate images load cleanly under `/kinocraft/`.

1. **Deploy `chatipy/kinocraft` on Netlify** (`https://kinocrafts.netlify.app`) — Netlify automatically reads `netlify.toml` and builds with base path `/kinocraft/`.
2. **Proxy `/kinocraft` from your main `vidcine.com` Netlify repo** by adding these rules to your `vidcine.com` site's `netlify.toml` (above any catch-all `/*` SPA redirect):

```toml
[[redirects]]
  from = "/kinocraft"
  to = "https://kinocrafts.netlify.app/"
  status = 200
  force = true

[[redirects]]
  from = "/kinocraft/*"
  to = "https://kinocrafts.netlify.app/:splat"
  status = 200
  force = true
```

*(If you use a `_redirects` file in your `vidcine.com` repo instead, add:)*
```text
/kinocraft   https://kinocrafts.netlify.app/        200!
/kinocraft/* https://kinocrafts.netlify.app/:splat  200!
```

---

## Repository & Community

- **Live Studio**: [https://vidcine.com/kinocraft](https://vidcine.com/kinocraft)
- **GitHub Repository**: [https://github.com/chatipy/kinocraft](https://github.com/chatipy/kinocraft)

Install KinoCraft templates, styles, After Effects, and copyright-free assets directly in Claude Code, Antigravity, or Codex:

```bash
npx skills add chatipy/kinocraft
```

## License

MIT — see [LICENSE](./LICENSE). All code, templates, style kits, generated B-roll plates, and procedural audio engines are open source and free for personal and commercial use.
