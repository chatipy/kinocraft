---
name: kinocraft-video-studio
description: >
  Open-source video editing toolkit, style builder, and copyright-free asset library for AI coding agents
  (Claude Code, Antigravity, Codex). Use whenever the user asks to edit videos, pick video templates,
  apply LUT color grades, generate animated captions or SRT subtitles, insert motion graphics, apply
  cubic-bezier keyframe easing, layer copyright-free B-roll cutaways, add royalty-free background music
  or SFX, or generate FFmpeg / Remotion / KinoCraft timeline compositions.
---

# KinoCraft Video Studio — Agent Skill

KinoCraft is an MIT-licensed, 100% copyright-free open-source video editing library and web studio built for both human editors and agentic coding environments (**Claude Code**, **Antigravity**, **OpenAI Codex**, and custom Node/TypeScript pipelines).

## Included Inventory (100% Open Source & Copyright-Free)

- **500 Video Templates** (`tpl-001` – `tpl-500`) across 10 categories, 8 design styles, and 4 aspect ratios (`16:9`, `9:16`, `1:1`, `4:5`)
- **100 Motion Graphics** (`mg-*`) across 10 subcategories (Lower Thirds, HUD/REC, Audio Bars, Ring Gauges, Callouts, Marquees, Countdowns, Quote Cards, etc.)
- **100 Animation & Keyframes** (`anim-*`) with real cubic-bezier control points (`[x1, y1, x2, y2]`), frame-stepping, and continuous loop modes
- **100 B-Roll & Cutaways** (`broll-001` – `broll-100`) backed by 10 local 4K-style copyright-free cinema plates (`src/assets/images/`), Ken Burns camera moves, optical color grades, and `full` / `letterbox` / `pip-corner` / `split-left` / `split-right` layouts
- **10 Background Music Tracks** (`bgm-*`) synthesized copyright-free via Web Audio (`44.1kHz` stereo WAV)
- **14 Procedural Sound Effects** (`whoosh`, `whip-pan`, `sub-boom`, `braaam`, `glitch-zap`, `tape-rewind`, `riser`, `ui-pop`, `shutter`, `chime`, `keystroke`, `metal-slam`, `reverse-swell`, `vinyl-crackle`)
- **8 Film LUT Profiles & 6 Curated Style Kits** (`Kodak 2383`, `Teal & Orange`, `Tokyo Twilight`, `Silver Halide Noir`, `Analog Tape 94`, `Bleach Bypass`, `Golden Hour`, `Rec.709 Neutral`)

## Quick CLI Workflow (Recommended for Agents)

Run commands via `npm run kinocraft -- <command>` or `npx tsx bin/kinocraft.ts <command>` (append `--json` for structured output):

1. **Inspect inventory & category names**
   ```bash
   npx tsx bin/kinocraft.ts stats
   ```
2. **Search 500 video templates**
   ```bash
   npx tsx bin/kinocraft.ts templates --category "Reels & Shorts" --ratio 9:16 --limit 10 --json
   npx tsx bin/kinocraft.ts templates --query "cyber" --style "Cyber Tokyo" --json
   ```
3. **Search Motion Graphics, Keyframes, B-Roll, Background Music, Titles, Captions, VFX, or SFX**
   ```bash
   npx tsx bin/kinocraft.ts assets --category broll --sub "Urban & Nightlife" --limit 10 --json
   npx tsx bin/kinocraft.ts assets --category music --json
   npx tsx bin/kinocraft.ts assets --category motion --query "lower third" --json
   npx tsx bin/kinocraft.ts assets --category animation --sub "Bounce & Spring" --json
   ```
4. **List Style Kits & Film LUTs**
   ```bash
   npx tsx bin/kinocraft.ts styles
   ```
5. **Inspect exact JSON schema for any ID**
   ```bash
   npx tsx bin/kinocraft.ts inspect tpl-001
   npx tsx bin/kinocraft.ts inspect broll-001
   npx tsx bin/kinocraft.ts inspect bgm-tokyo-lofi
   ```
6. **Compose a Complete Video Project JSON + SRT Subtitles + FFmpeg Render Command**
   ```bash
   npx tsx bin/kinocraft.ts compose \
     --template tpl-001 \
     --style kit-creator-viral \
     --broll broll-001,broll-011 \
     --music bgm-tokyo-lofi \
     --headline "MIDNIGHT LAUNCH" \
     --subheadline "SHOT IN 35MM" \
     --captions "Every frame matters|Grade once, ship everywhere" \
     --out project.json \
     --srt subtitles.srt \
     --ffmpeg
   ```

## Programmatic TypeScript / Node SDK

Agents writing TypeScript scripts, Remotion compositions, or automated video pipelines can import directly from `./src/sdk/index.ts` (or `kinocraft-video-studio/sdk` when installed via npm/GitHub):

```ts
import {
  searchTemplates,
  searchAssets,
  composeProject,
  generateSrtFromClips,
  generateFfmpegFilterRecipe,
} from './src/sdk/index.ts';

const [tpl] = searchTemplates({ category: 'YouTube & Creators', limit: 1 });
const [broll] = searchAssets({ category: 'broll', subCategory: 'Creator & Workspace', limit: 1 });
const [music] = searchAssets({ category: 'music', query: 'Lo-Fi', limit: 1 });

const project = composeProject({
  templateId: tpl.id,
  brollIds: [broll.id],
  musicId: music.id,
  headline: 'HOW WE BUILT THIS',
  captionLines: ['Start with a sharp hook', 'Cutaways keep retention high'],
});

const srt = generateSrtFromClips(project.clips);
const { command } = generateFfmpegFilterRecipe(project, 'raw.mp4', 'final.mp4');
```

## Working Rules for Agents

- Always query real IDs with `templates`, `assets`, or `styles` before composing — never guess IDs.
- All bundled B-roll images in `src/assets/images/` and synthesized music/SFX engines are 100% copyright-free under MIT.
- When editing local video files (`.mp4`, `.mov`), use `compose --ffmpeg` to derive exact aspect-ratio scaling, exposure/contrast/saturation, color temperature, film grain, vignette, and cinema letterbox filter graphs matching KinoCraft's LUTs and Style Kits.
- To launch the interactive browser compositor & 60fps WebM exporter locally, run `npm run dev` on port `3000`.
