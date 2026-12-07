import {
  AFTER_EFFECTS_ASSETS,
  AFTER_EFFECTS_CATALOG,
  AFTER_EFFECTS_SUBCATEGORIES,
} from '../data/afterEffectsCatalog';
import { ANIMATION_KEYFRAMES_ASSETS, ANIMATION_SUBCATEGORIES } from '../data/animationsCatalog';
import {
  BACKGROUND_MUSIC_ASSETS,
  BACKGROUND_MUSIC_GENRES,
  BACKGROUND_MUSIC_TRACKS,
} from '../data/backgroundMusicCatalog';
import {
  BROLL_CUTAWAYS_ASSETS,
  BROLL_CUTAWAYS_CATALOG,
  BROLL_PLATE_SOURCES,
  BROLL_SUBCATEGORIES,
} from '../data/brollCatalog';
import { MOTION_GRAPHICS_ASSETS, MOTION_GRAPHICS_SUBCATEGORIES } from '../data/motionGraphicsCatalog';
import {
  ASPECT_RATIOS,
  DEFAULT_VFX,
  FOOTAGE_PLATES,
  LIBRARY_ASSETS,
  LUT_PRESETS,
  SFX_CATALOG,
  STYLE_KITS,
} from '../data/presets';
import {
  TEMPLATE_CATEGORIES,
  TEMPLATE_DESIGN_STYLES,
  TEMPLATE_LIBRARY,
} from '../data/templateLibraryCatalog';

const VIDEO_TEMPLATES_500 = TEMPLATE_LIBRARY;
import {
  AspectRatioKey,
  LibraryAsset,
  LutPresetId,
  StyleKit,
  TemplateCategory,
  TemplateDesignStyle,
  TimelineClip,
  VfxSettings,
  VideoTemplate,
} from '../types/studio';

export * from '../types/studio';
export {
  AFTER_EFFECTS_ASSETS,
  AFTER_EFFECTS_CATALOG,
  AFTER_EFFECTS_SUBCATEGORIES,
  ANIMATION_KEYFRAMES_ASSETS,
  ANIMATION_SUBCATEGORIES,
  ASPECT_RATIOS,
  BACKGROUND_MUSIC_ASSETS,
  BACKGROUND_MUSIC_GENRES,
  BACKGROUND_MUSIC_TRACKS,
  BROLL_CUTAWAYS_ASSETS,
  BROLL_CUTAWAYS_CATALOG,
  BROLL_PLATE_SOURCES,
  BROLL_SUBCATEGORIES,
  DEFAULT_VFX,
  FOOTAGE_PLATES,
  LIBRARY_ASSETS,
  LUT_PRESETS,
  MOTION_GRAPHICS_ASSETS,
  MOTION_GRAPHICS_SUBCATEGORIES,
  SFX_CATALOG,
  STYLE_KITS,
  TEMPLATE_CATEGORIES,
  TEMPLATE_DESIGN_STYLES,
  TEMPLATE_LIBRARY,
  VIDEO_TEMPLATES_500,
};

export interface KinoCraftProject {
  schemaVersion: '1.0.0';
  name: string;
  aspectRatio: AspectRatioKey;
  dimensions: { width: number; height: number };
  duration: number;
  vfx: VfxSettings;
  clips: TimelineClip[];
  sourceTemplateId?: string;
  appliedStyleKitId?: string;
  license: 'MIT · 100% Copyright-Free Assets';
}

export const KINOCRAFT_MANIFEST = {
  name: 'kinocraft-video-studio',
  license: 'MIT',
  counts: {
    templates: VIDEO_TEMPLATES_500.length,
    afterEffects: AFTER_EFFECTS_ASSETS.length,
    motionGraphics: MOTION_GRAPHICS_ASSETS.length,
    animationsAndKeyframes: ANIMATION_KEYFRAMES_ASSETS.length,
    brollAndCutaways: BROLL_CUTAWAYS_ASSETS.length,
    backgroundMusic: BACKGROUND_MUSIC_TRACKS.length,
    soundEffects: SFX_CATALOG.length,
    styleKits: STYLE_KITS.length,
    luts: Object.keys(LUT_PRESETS).length,
    totalLibraryAssets: LIBRARY_ASSETS.length,
  },
  templateCategories: TEMPLATE_CATEGORIES,
  templateDesignStyles: TEMPLATE_DESIGN_STYLES,
  afterEffectsSubcategories: AFTER_EFFECTS_SUBCATEGORIES,
  motionSubcategories: MOTION_GRAPHICS_SUBCATEGORIES,
  animationSubcategories: ANIMATION_SUBCATEGORIES,
  brollSubcategories: BROLL_SUBCATEGORIES,
  musicGenres: BACKGROUND_MUSIC_GENRES,
};

export interface TemplateSearchOptions {
  query?: string;
  category?: TemplateCategory | string;
  designStyle?: TemplateDesignStyle | string;
  aspectRatio?: AspectRatioKey;
  limit?: number;
}

export function searchTemplates(options: TemplateSearchOptions = {}): VideoTemplate[] {
  const { query, category, designStyle, aspectRatio, limit } = options;
  const q = query?.trim().toLowerCase() ?? '';

  const matched = VIDEO_TEMPLATES_500.filter((tpl) => {
    if (category && category !== 'All' && tpl.category.toLowerCase() !== category.toLowerCase()) {
      return false;
    }
    if (designStyle && designStyle !== 'All' && tpl.designStyle.toLowerCase() !== designStyle.toLowerCase()) {
      return false;
    }
    if (aspectRatio && tpl.aspectRatio !== aspectRatio) {
      return false;
    }
    if (q) {
      const hay = `${tpl.id} ${tpl.title} ${tpl.category} ${tpl.designStyle} ${tpl.headline} ${tpl.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return typeof limit === 'number' && limit > 0 ? matched.slice(0, limit) : matched;
}

export function getTemplateById(id: string): VideoTemplate | undefined {
  return VIDEO_TEMPLATES_500.find((t) => t.id === id);
}

export interface AssetSearchOptions {
  query?: string;
  category?: LibraryAsset['category'] | 'all';
  subCategory?: string;
  trendingOnly?: boolean;
  limit?: number;
}

export function searchAssets(options: AssetSearchOptions = {}): LibraryAsset[] {
  const { query, category, subCategory, trendingOnly, limit } = options;
  const q = query?.trim().toLowerCase() ?? '';

  const matched = LIBRARY_ASSETS.filter((asset) => {
    if (category && category !== 'all' && asset.category !== category) return false;
    if (subCategory && subCategory !== 'All' && asset.subCategory.toLowerCase() !== subCategory.toLowerCase()) {
      return false;
    }
    if (trendingOnly && !asset.trending) return false;
    if (q) {
      const hay = `${asset.id} ${asset.title} ${asset.category} ${asset.subCategory} ${asset.meta} ${asset.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return typeof limit === 'number' && limit > 0 ? matched.slice(0, limit) : matched;
}

export function getAssetById(id: string): LibraryAsset | undefined {
  return LIBRARY_ASSETS.find((a) => a.id === id);
}

export function getStyleKitById(id: string): StyleKit | undefined {
  return STYLE_KITS.find((s) => s.id === id);
}

export function listLuts(): Array<{ id: LutPresetId; name: string; subtitle: string; defaults: Partial<VfxSettings> }> {
  return (Object.keys(LUT_PRESETS) as LutPresetId[]).map((id) => ({
    id,
    name: LUT_PRESETS[id].name,
    subtitle: LUT_PRESETS[id].subtitle,
    defaults: LUT_PRESETS[id].defaults,
  }));
}

export interface ComposeProjectOptions {
  name?: string;
  templateId?: string;
  styleKitId?: string;
  aspectRatio?: AspectRatioKey;
  duration?: number;
  headline?: string;
  subheadline?: string;
  captionLines?: string[];
  brollIds?: string[];
  motionIds?: string[];
  keyframeId?: string;
  musicId?: string;
  sfxIds?: string[];
}

/**
 * Headless project composer for AI agents (Claude Code, Antigravity, Codex) and scripts.
 * Produces a complete KinoCraft timeline JSON that can be imported into the Studio UI
 * or converted to SRT captions and FFmpeg filter graphs.
 */
export function composeProject(options: ComposeProjectOptions = {}): KinoCraftProject {
  const template = options.templateId ? getTemplateById(options.templateId) : undefined;
  const styleKit = options.styleKitId ? getStyleKitById(options.styleKitId) : undefined;

  const aspectRatio: AspectRatioKey = options.aspectRatio ?? template?.aspectRatio ?? '16:9';
  const duration = Math.max(2, options.duration ?? template?.duration ?? 10);
  let vfx: VfxSettings = {
    ...(template?.vfx ?? DEFAULT_VFX),
    ...(styleKit?.vfx ?? {}),
  };

  const clips: TimelineClip[] = template
    ? template.clips.map((c, idx) => ({ ...c, id: `clip-${idx + 1}` }))
    : [];

  // Override headline / subheadline if provided
  if (options.headline || options.subheadline) {
    const titleClip = clips.find((c) => c.track === 'text');
    if (titleClip) {
      if (options.headline) titleClip.text = options.headline;
      if (options.subheadline) titleClip.subtext = options.subheadline;
    } else {
      clips.push({
        id: `text-${clips.length + 1}`,
        track: 'text',
        name: 'Primary Title',
        start: 0.3,
        duration: Math.min(3.5, duration - 0.3),
        enabled: true,
        text: options.headline ?? 'KINOCRAFT STUDIO',
        subtext: options.subheadline ?? '',
        fontFamily: styleKit?.fontFamily ?? "'Syne', sans-serif",
        fontSize: 72,
        fontWeight: styleKit?.fontWeight ?? 800,
        uppercase: styleKit?.uppercase ?? true,
        letterSpacing: styleKit?.letterSpacing ?? 3,
        color: styleKit?.textColor ?? '#FFFFFF',
        accentColor: styleKit?.accentColor ?? '#F59E0B',
        bgColor: styleKit?.bgColor ?? '#090A0D',
        bgOpacity: 0,
        animation: styleKit?.animation ?? 'slide-mask',
        x: 50,
        y: 44,
        scale: 1,
        opacity: 1,
      });
    }
  }

  // Replace or add custom caption lines evenly distributed across timeline
  if (options.captionLines && options.captionLines.length > 0) {
    const nonCaption = clips.filter((c) => c.track !== 'caption');
    clips.length = 0;
    clips.push(...nonCaption);

    const slot = Math.max(1.2, (duration - 0.8) / options.captionLines.length);
    options.captionLines.forEach((line, i) => {
      const start = Number((0.4 + i * slot).toFixed(2));
      const dur = Number(Math.min(slot - 0.15, duration - start).toFixed(2));
      if (dur <= 0.2) return;
      clips.push({
        id: `caption-${i + 1}`,
        track: 'caption',
        name: `Caption ${i + 1}`,
        start,
        duration: dur,
        enabled: true,
        text: line,
        fontFamily: styleKit?.fontFamily ?? "'Anton', sans-serif",
        fontSize: 48,
        fontWeight: styleKit?.fontWeight ?? 700,
        uppercase: styleKit?.uppercase ?? true,
        color: styleKit?.textColor ?? '#FFFFFF',
        accentColor: styleKit?.accentColor ?? '#F59E0B',
        bgColor: styleKit?.bgColor ?? '#090A0D',
        bgOpacity: styleKit?.bgOpacity ?? 0.65,
        strokeWidth: styleKit?.strokeWidth ?? 4,
        strokeColor: '#090A0D',
        animation: styleKit?.animation ?? 'pop-bounce',
        highlightWord: styleKit?.highlightWord ?? true,
        x: 50,
        y: 80,
        scale: 1,
        opacity: 1,
      });
    });
  }

  // Add requested Motion Graphics
  (options.motionIds ?? []).forEach((id, idx) => {
    const asset = getAssetById(id);
    if (!asset?.clipTemplate) return;
    const start = Number(Math.min(duration - 1.5, idx * 2.5 + 0.5).toFixed(2));
    clips.push({
      ...asset.clipTemplate,
      id: `motion-${idx + 1}`,
      start,
      duration: Math.min(asset.clipTemplate.duration, duration - start),
      enabled: true,
    });
  });

  // Add requested B-Roll Cutaways
  (options.brollIds ?? []).forEach((id, idx) => {
    const asset = getAssetById(id);
    const b = asset?.brollPreset;
    if (!b) return;
    const start = Number(Math.min(duration - 1.2, idx * 3.0 + 1.5).toFixed(2));
    clips.push({
      id: `broll-${idx + 1}`,
      track: 'broll',
      name: b.title,
      start,
      duration: Math.min(b.duration, duration - start),
      enabled: true,
      opacity: 1,
      x: 77,
      y: 26,
      scale: 1,
      brollSrc: b.src,
      brollFrameStyle: b.frameStyle,
      brollZoomStart: b.zoomStart,
      brollZoomEnd: b.zoomEnd,
      brollPanXStart: b.panXStart,
      brollPanXEnd: b.panXEnd,
      brollPanYStart: b.panYStart,
      brollPanYEnd: b.panYEnd,
      brollFilter: b.cssFilter,
      brollTintColor: b.tintColor,
      brollTintAlpha: b.tintAlpha,
      brollFadeDuration: b.fadeDuration,
      brollCameraMove: b.cameraMove,
    });
  });

  // Apply Animation & Keyframe preset across text/motion layers
  if (options.keyframeId) {
    const kf = getAssetById(options.keyframeId)?.keyframePreset;
    if (kf) {
      for (const clip of clips) {
        if (clip.track === 'text' || clip.track === 'motion') {
          clip.keyframePreset = kf;
          clip.animation = kf.animationStyle;
        }
      }
    }
  }

  // Apply Style Kit typography across text & caption layers
  if (styleKit) {
    for (const clip of clips) {
      if (clip.track === 'text' || clip.track === 'caption') {
        clip.fontFamily = styleKit.fontFamily;
        clip.fontWeight = styleKit.fontWeight;
        clip.uppercase = styleKit.uppercase;
        clip.letterSpacing = styleKit.letterSpacing;
        clip.color = styleKit.textColor;
        clip.accentColor = styleKit.accentColor;
        clip.bgColor = styleKit.bgColor;
        clip.strokeWidth = styleKit.strokeWidth;
        clip.animation = styleKit.animation;
      } else if (clip.track === 'motion') {
        clip.accentColor = styleKit.accentColor;
      }
    }
  }

  // Add Background Music bed
  if (options.musicId) {
    const music = getAssetById(options.musicId)?.musicPreset;
    if (music) {
      clips.push({
        id: 'music-bed-1',
        track: 'music',
        name: music.title,
        start: 0,
        duration,
        enabled: true,
        musicTrackId: music.id,
        musicVolume: 0.65,
        musicFadeIn: 0.4,
        musicFadeOut: 0.8,
      });
    }
  }

  // Add Sound Effects
  (options.sfxIds ?? []).forEach((id, idx) => {
    const sfxAsset = getAssetById(id);
    if (!sfxAsset?.sfxPreset) return;
    const start = Number(Math.min(duration - 0.5, idx * 2.0 + 0.2).toFixed(2));
    clips.push({
      id: `sfx-custom-${idx + 1}`,
      track: 'sfx',
      name: sfxAsset.title,
      start,
      duration: Math.min(sfxAsset.duration, duration - start),
      enabled: true,
      sfxKind: sfxAsset.sfxPreset.kind,
      sfxPitch: sfxAsset.sfxPreset.pitch,
      sfxFilter: sfxAsset.sfxPreset.filter,
      sfxReverb: sfxAsset.sfxPreset.reverb,
      sfxVolume: sfxAsset.sfxPreset.volume,
    });
  });

  // Ensure vfx object is cloned
  vfx = { ...vfx };

  return {
    schemaVersion: '1.0.0',
    name: options.name ?? template?.title ?? 'KinoCraft Agent Composition',
    aspectRatio,
    dimensions: {
      width: ASPECT_RATIOS[aspectRatio].width,
      height: ASPECT_RATIOS[aspectRatio].height,
    },
    duration,
    vfx,
    clips,
    sourceTemplateId: template?.id,
    appliedStyleKitId: styleKit?.id,
    license: 'MIT · 100% Copyright-Free Assets',
  };
}

function formatSrtTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe % 1) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function generateSrtFromClips(clips: TimelineClip[]): string {
  const captions = clips
    .filter((c) => (c.track === 'caption' || c.track === 'text') && c.enabled && (c.text ?? '').trim().length > 0)
    .sort((a, b) => a.start - b.start);

  if (captions.length === 0) {
    return '1\n00:00:00,000 --> 00:00:03,000\nNo active captions on timeline.\n';
  }

  return captions
    .map((clip, i) => {
      const body = clip.subtext ? `${clip.text}\n${clip.subtext}` : clip.text ?? '';
      return `${i + 1}\n${formatSrtTime(clip.start)} --> ${formatSrtTime(clip.start + clip.duration)}\n${body}\n`;
    })
    .join('\n');
}

function sanitizeCliPath(value: string): string {
  return value.replace(/[\0\r\n]/g, '').trim() || 'video.mp4';
}

function quoteShellArg(value: string): string {
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

/**
 * Translates a KinoCraftProject's VFX grade, aspect ratio, and letterbox settings into a
 * ready-to-run FFmpeg video filter chain so coding agents can apply KinoCraft looks directly
 * to local MP4/MOV footage.
 */
export function generateFfmpegFilterRecipe(
  project: KinoCraftProject,
  inputFile = 'input.mp4',
  outputFile = 'output-kinocraft.mp4'
): { videoFilter: string; args: string[]; command: string } {
  const { width, height } = project.dimensions;
  const { vfx } = project;
  const filters: string[] = [];

  // Scale & center-crop to target aspect ratio
  filters.push(`scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`);

  // Primary exposure / contrast / saturation
  const brightness = Math.max(-0.5, Math.min(0.5, vfx.exposure / 100));
  const contrast = Math.max(0.5, Math.min(2.0, 1 + vfx.contrast / 100));
  const saturation = Math.max(0, Math.min(2.5, 1 + vfx.saturation / 100));
  filters.push(`eq=brightness=${brightness.toFixed(2)}:contrast=${contrast.toFixed(2)}:saturation=${saturation.toFixed(2)}`);

  // Color temperature tint approximation
  if (Math.abs(vfx.temperature) >= 4) {
    const rShift = (vfx.temperature / 100) * 0.14;
    const bShift = -(vfx.temperature / 100) * 0.14;
    filters.push(`colorbalance=rm=${rShift.toFixed(3)}:bm=${bShift.toFixed(3)}`);
  }

  // Organic 35mm film grain
  if (vfx.grain > 4) {
    const strength = Math.round((vfx.grain / 100) * 18);
    filters.push(`noise=alls=${strength}:allf=t+u`);
  }

  // Optical vignette
  if (vfx.vignette > 4) {
    const angle = (0.35 + (vfx.vignette / 100) * 0.45).toFixed(2);
    filters.push(`vignette=angle=${angle}`);
  }

  // Theatrical letterbox bars
  if (vfx.letterbox > 0) {
    const barPx = Math.round((height * vfx.letterbox) / 100);
    filters.push(`drawbox=x=0:y=0:w=iw:h=${barPx}:color=black@1:t=fill`);
    filters.push(`drawbox=x=0:y=ih-${barPx}:w=iw:h=${barPx}:color=black@1:t=fill`);
  }

  const safeInput = sanitizeCliPath(inputFile);
  const safeOutput = sanitizeCliPath(outputFile);
  const videoFilter = filters.join(',');
  const args = [
    '-y',
    '-i',
    safeInput,
    '-vf',
    videoFilter,
    '-c:v',
    'libx264',
    '-crf',
    '18',
    '-preset',
    'medium',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    safeOutput,
  ];
  const command = ['ffmpeg', ...args.map(quoteShellArg)].join(' ');
  return { videoFilter, args, command };
}
