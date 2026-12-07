# CLAUDE.md — KinoCraft Video Studio

KinoCraft is an open-source (MIT) video editing studio and agentic video asset toolkit with 500 templates, 100 motion graphics, 100 cubic-bezier animation & keyframe curves, 100 copyright-free B-roll cutaways, 10 copyright-free background music tracks, 14 procedural SFX, 8 Film LUTs, and Style Kits.

## Using KinoCraft from Claude Code

1. Use the headless CLI to search and compose video projects without opening a browser:
   ```bash
   npx tsx bin/kinocraft.ts stats
   npx tsx bin/kinocraft.ts templates --category "YouTube & Creators" --limit 5 --json
   npx tsx bin/kinocraft.ts assets --category broll --limit 10 --json
   npx tsx bin/kinocraft.ts compose --template tpl-001 --broll broll-001 --music bgm-tokyo-lofi --out project.json --srt captions.srt --ffmpeg
   ```
2. Or import the headless SDK directly in Node/TypeScript scripts via `src/sdk/index.ts`.
3. See `SKILL.md` (and `.claude/skills/kinocraft-video-studio/SKILL.md`) for full CLI flags, SDK API signatures, and FFmpeg recipes.
4. Run `npm run lint` and `npm run build` after any code modifications.
