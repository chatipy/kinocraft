---
name: kinocraft-video-studio
description: >
  Open-source video editing toolkit, style builder, and copyright-free asset library for Claude Code.
  Provides 500 video templates, 100 motion graphics, 100 cubic-bezier animations & keyframes,
  100 copyright-free B-roll cutaways, 10 background music tracks, 14 procedural SFX, 8 Film LUTs,
  and an agent CLI + TypeScript SDK for composing timelines, SRT captions, and FFmpeg recipes.
---

# KinoCraft Video Studio (Claude Code Skill)

Use KinoCraft's headless CLI and TypeScript SDK to browse, inspect, and assemble professional video edits using 100% copyright-free open-source templates, styles, and assets.

## Commands

- Inventory: `npx tsx bin/kinocraft.ts stats`
- Search 500 templates: `npx tsx bin/kinocraft.ts templates --query "<term>" --category "<cat>" --ratio 16:9|9:16|1:1|4:5 --json`
- Search assets (`broll`, `music`, `motion`, `animation`, `text`, `caption`, `vfx`, `sfx`):
  `npx tsx bin/kinocraft.ts assets --category broll --limit 10 --json`
- Style Kits & LUTs: `npx tsx bin/kinocraft.ts styles`
- Inspect any ID: `npx tsx bin/kinocraft.ts inspect <id>`
- Compose project JSON + SRT + FFmpeg command:
  `npx tsx bin/kinocraft.ts compose --template <id> --style <id> --broll <id1,id2> --music <id> --out project.json --srt captions.srt --ffmpeg`

## SDK Import

Import headless TypeScript functions from `src/sdk/index.ts` (`searchTemplates`, `searchAssets`, `composeProject`, `generateSrtFromClips`, `generateFfmpegFilterRecipe`, `KINOCRAFT_MANIFEST`).
See root `SKILL.md` for full documentation and examples.
