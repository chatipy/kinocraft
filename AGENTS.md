# AGENTS.md — KinoCraft Video Studio

This repository is an MIT open-source video editing studio, style builder, and copyright-free asset library designed for both interactive browser editing and headless agentic workflows (Codex, Claude Code, Antigravity, Cursor).

## Agent Entry Points

- **Skill Guide**: Read `SKILL.md` for full workflows and asset schemas.
- **Headless CLI**: Run `npm run kinocraft -- <command>` or `npx tsx bin/kinocraft.ts <command>` (`stats`, `templates`, `assets`, `styles`, `inspect`, `compose`, `export-catalog`).
- **Headless TypeScript SDK**: Import from `src/sdk/index.ts` (`searchTemplates`, `searchAssets`, `composeProject`, `generateSrtFromClips`, `generateFfmpegFilterRecipe`).
- **Interactive Web Studio**: Run `npm run dev` (serves on port `3000`).

## Asset & Catalog Locations

- 500 Video Templates: `src/data/templateLibraryCatalog.ts`
- 100 Motion Graphics: `src/data/motionGraphicsCatalog.ts`
- 100 Animation & Keyframes: `src/data/animationsCatalog.ts`
- 100 Copyright-Free B-Roll & Cutaways: `src/data/brollCatalog.ts` + `src/assets/images/`
- 10 Copyright-Free Background Music Tracks: `src/data/backgroundMusicCatalog.ts` + `src/engine/musicEngine.ts`
- 14 Procedural SFX, 8 Film LUTs & 6 Style Kits: `src/data/presets.ts` + `src/engine/sfxEngine.ts`
- 60fps HTML5 Canvas Compositor: `src/engine/canvasRenderer.ts`

## Verification Commands

- Type-check: `npm run lint`
- Production build: `npm run build`
- CLI sanity check: `npm run kinocraft -- stats`
