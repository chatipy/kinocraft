#!/usr/bin/env tsx
import fs from 'node:fs';
import path from 'node:path';
import {
  KINOCRAFT_MANIFEST,
  LIBRARY_ASSETS,
  LUT_PRESETS,
  STYLE_KITS,
  VIDEO_TEMPLATES_500,
  composeProject,
  generateFfmpegFilterRecipe,
  generateSrtFromClips,
  getAssetById,
  getStyleKitById,
  getTemplateById,
  listLuts,
  searchAssets,
  searchTemplates,
} from '../src/sdk/index.ts';
import { AspectRatioKey, LibraryAsset, LutPresetId } from '../src/types/studio.ts';

function parseArgs(argv: string[]): { command: string; positional: string[]; flags: Record<string, string | boolean> } {
  const [command = 'help', ...rest] = argv;
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};

  for (let i = 0; i < rest.length; i++) {
    const token = rest[i];
    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const next = rest[i + 1];
        if (next && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positional.push(token);
    }
  }
  return { command, positional, flags };
}

function asString(val: string | boolean | undefined): string | undefined {
  return typeof val === 'string' ? val : undefined;
}

function asNumber(val: string | boolean | undefined): number | undefined {
  if (typeof val !== 'string') return undefined;
  const n = Number(val);
  return Number.isFinite(n) ? n : undefined;
}

function asCsv(val: string | boolean | undefined): string[] | undefined {
  if (typeof val !== 'string' || !val.trim()) return undefined;
  return val
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function resolveSafeOutputPath(target: string): string {
  const baseDir = path.resolve(process.cwd());
  const resolved = path.resolve(baseDir, target);
  if (!resolved.startsWith(baseDir + path.sep)) {
    console.error(`Error: Refusing to write outside the current working directory: "${target}"`);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  return resolved;
}

function printHelp(): void {
  console.log(`KinoCraft Open-Source Video Editing CLI (Agent & Developer Edition)

Usage:
  kinocraft <command> [options]

Commands:
  stats                                   Show inventory counts across all templates, styles, and assets
  templates [--query q] [--category c]    Search 500 multi-track video templates
            [--style s] [--ratio 16:9|9:16|1:1|4:5] [--limit 20] [--json]
  assets    [--category after-effects|broll|music|motion|animation|text|caption|vfx|sfx|all]
            [--sub subcategory] [--query q] [--limit 20] [--json]
  styles    [--json]                      List all Style Kits and Film LUT profiles
  inspect   <id>                          Output full JSON spec for a template, asset, style kit, or LUT
  compose   [--template id] [--style id]  Compose a full video project JSON, SRT captions & FFmpeg command
            [--broll id1,id2] [--music id] [--motion id1,id2] [--keyframe id] [--sfx id1,id2]
            [--headline "..."] [--subheadline "..."] [--captions "Line 1|Line 2"]
            [--ratio 16:9|9:16|1:1|4:5] [--duration 10] [--out project.json] [--srt captions.srt] [--ffmpeg]
  export-catalog [--out catalog.json]     Export full searchable JSON catalog of all templates & assets

Examples:
  kinocraft stats
  kinocraft templates --category "Reels & Shorts" --limit 5 --json
  kinocraft assets --category broll --sub "Urban & Nightlife" --limit 5 --json
  kinocraft assets --category music --json
  kinocraft compose --template tpl-001 --broll broll-001,broll-011 --music bgm-tokyo-lofi --out edit.json --srt edit.srt --ffmpeg`);
}

function main(): void {
  const { command, positional, flags } = parseArgs(process.argv.slice(2));
  const jsonMode = Boolean(flags.json);

  switch (command) {
    case 'stats': {
      console.log(JSON.stringify(KINOCRAFT_MANIFEST, null, 2));
      return;
    }

    case 'templates': {
      const results = searchTemplates({
        query: asString(flags.query),
        category: asString(flags.category),
        designStyle: asString(flags.style),
        aspectRatio: asString(flags.ratio) as AspectRatioKey | undefined,
        limit: asNumber(flags.limit) ?? 20,
      });

      const summary = results.map((t) => ({
        id: t.id,
        title: t.title,
        category: t.category,
        designStyle: t.designStyle,
        aspectRatio: t.aspectRatio,
        duration: t.duration,
        lut: t.vfx.lut,
        clips: t.clips.length,
      }));

      if (jsonMode) {
        console.log(JSON.stringify(summary, null, 2));
      } else {
        for (const t of summary) {
          console.log(`${t.id}  [${t.aspectRatio}]  ${t.title}  (${t.category} · ${t.designStyle})`);
        }
        console.log(`\nShowing ${summary.length} templates (of ${VIDEO_TEMPLATES_500.length} total). Pass --json for structured output.`);
      }
      return;
    }

    case 'assets': {
      const results = searchAssets({
        query: asString(flags.query),
        category: (asString(flags.category) as LibraryAsset['category'] | 'all' | undefined) ?? 'all',
        subCategory: asString(flags.sub),
        trendingOnly: Boolean(flags.trending),
        limit: asNumber(flags.limit) ?? 20,
      });

      const summary = results.map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        subCategory: a.subCategory,
        duration: a.duration,
        meta: a.meta,
        ...(a.brollPreset ? { src: a.brollPreset.src, frameStyle: a.brollPreset.frameStyle } : {}),
        ...(a.musicPreset ? { bpm: a.musicPreset.bpm, key: a.musicPreset.musicalKey, mood: a.musicPreset.mood } : {}),
        ...(a.keyframePreset ? { cubicBezier: a.keyframePreset.cubicBezier, easing: a.keyframePreset.easingLabel } : {}),
      }));

      if (jsonMode) {
        console.log(JSON.stringify(summary, null, 2));
      } else {
        for (const a of summary) {
          console.log(`${a.id}  [${a.category}]  ${a.title}  (${a.subCategory} · ${a.meta})`);
        }
        console.log(`\nShowing ${summary.length} assets (of ${LIBRARY_ASSETS.length} total). Pass --json for structured output.`);
      }
      return;
    }

    case 'styles': {
      const payload = {
        styleKits: STYLE_KITS.map((k) => ({
          id: k.id,
          name: k.name,
          category: k.category,
          fontFamily: k.fontFamily,
          lut: k.vfx.lut,
          accentColor: k.accentColor,
          animation: k.animation,
        })),
        luts: listLuts(),
      };
      console.log(JSON.stringify(payload, null, 2));
      return;
    }

    case 'inspect': {
      const id = positional[0];
      if (!id) {
        console.error('Error: Please provide an asset, template, style kit, or LUT ID (e.g. tpl-001, broll-001, bgm-tokyo-lofi).');
        process.exit(1);
      }
      const found =
        getTemplateById(id) ??
        getAssetById(id) ??
        getStyleKitById(id) ??
        (id in LUT_PRESETS ? { id, ...LUT_PRESETS[id as LutPresetId] } : undefined);

      if (!found) {
        console.error(`Error: No KinoCraft item found with ID "${id}".`);
        process.exit(1);
      }
      console.log(JSON.stringify(found, null, 2));
      return;
    }

    case 'compose': {
      const captionRaw = asString(flags.captions);
      const captionLines = captionRaw
        ? captionRaw
            .split('|')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

      const project = composeProject({
        name: asString(flags.name),
        templateId: asString(flags.template),
        styleKitId: asString(flags.style),
        aspectRatio: asString(flags.ratio) as AspectRatioKey | undefined,
        duration: asNumber(flags.duration),
        headline: asString(flags.headline),
        subheadline: asString(flags.subheadline),
        captionLines,
        brollIds: asCsv(flags.broll),
        motionIds: asCsv(flags.motion),
        keyframeId: asString(flags.keyframe),
        musicId: asString(flags.music),
        sfxIds: asCsv(flags.sfx),
      });

      const outPath = asString(flags.out);
      const resolvedOutPath = outPath ? resolveSafeOutputPath(outPath) : undefined;
      if (resolvedOutPath) {
        fs.writeFileSync(resolvedOutPath, JSON.stringify(project, null, 2), 'utf8');
      }

      const srtPath = asString(flags.srt);
      const srtContent = generateSrtFromClips(project.clips);
      const resolvedSrtPath = srtPath ? resolveSafeOutputPath(srtPath) : undefined;
      if (resolvedSrtPath) {
        fs.writeFileSync(resolvedSrtPath, srtContent, 'utf8');
      }

      const ffmpeg = flags.ffmpeg
        ? generateFfmpegFilterRecipe(project, asString(flags.input) ?? 'input.mp4', asString(flags.output) ?? 'output-kinocraft.mp4')
        : undefined;

      const response = {
        project,
        ...(resolvedOutPath ? { writtenProjectFile: resolvedOutPath } : {}),
        ...(resolvedSrtPath ? { writtenSrtFile: resolvedSrtPath } : {}),
        ...(ffmpeg ? { ffmpeg } : {}),
      };
      console.log(JSON.stringify(response, null, 2));
      return;
    }

    case 'export-catalog': {
      const outPath = asString(flags.out) ?? 'kinocraft-catalog.json';
      const payload = {
        manifest: KINOCRAFT_MANIFEST,
        styleKits: STYLE_KITS,
        luts: listLuts(),
        templates: VIDEO_TEMPLATES_500.map((t) => ({
          id: t.id,
          title: t.title,
          category: t.category,
          designStyle: t.designStyle,
          aspectRatio: t.aspectRatio,
          duration: t.duration,
          lut: t.vfx.lut,
          description: t.description,
        })),
        assets: LIBRARY_ASSETS.map((a) => ({
          id: a.id,
          title: a.title,
          category: a.category,
          subCategory: a.subCategory,
          duration: a.duration,
          meta: a.meta,
          description: a.description,
        })),
      };
      const safeOut = resolveSafeOutputPath(outPath);
      fs.writeFileSync(safeOut, JSON.stringify(payload, null, 2), 'utf8');
      console.log(JSON.stringify({ written: safeOut, counts: KINOCRAFT_MANIFEST.counts }, null, 2));
      return;
    }

    default:
      printHelp();
  }
}

main();
