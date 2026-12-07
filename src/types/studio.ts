export type StudioTab = 'home' | 'studio' | 'templates' | 'style-builder' | 'library' | 'sfx';

export type AspectRatioKey = '16:9' | '9:16' | '1:1' | '4:5';

export type ClipTrackType = 'motion' | 'text' | 'caption' | 'sfx' | 'music' | 'broll';

export type BrollFrameStyle = 'full' | 'letterbox' | 'pip-corner' | 'split-left' | 'split-right';

export interface BrollPreset {
  id: string;
  title: string;
  subCategory: string;
  src: string;
  cameraMove: string;
  resolution: string;
  fps: string;
  duration: number;
  frameStyle: BrollFrameStyle;
  zoomStart: number;
  zoomEnd: number;
  panXStart: number;
  panXEnd: number;
  panYStart: number;
  panYEnd: number;
  cssFilter: string;
  tintColor: string;
  tintAlpha: number;
  fadeDuration: number;
  license: string;
  description: string;
  trending?: boolean;
}

export type MusicTrackId =
  | 'bgm-tokyo-lofi'
  | 'bgm-alpine-cinema'
  | 'bgm-corporate-pulse'
  | 'bgm-neon-drive'
  | 'bgm-tech-doc'
  | 'bgm-golden-acoustic'
  | 'bgm-trailer-tension'
  | 'bgm-podcast-rhodes'
  | 'bgm-luxury-ambient'
  | 'bgm-indie-piano';

export interface MusicTrackPreset {
  id: MusicTrackId;
  title: string;
  genre: string;
  mood: string;
  bpm: number;
  musicalKey: string;
  duration: number; // seconds (seamless loop length)
  accentColor: string;
  description: string;
  license: string;
  instruments: string[];
  trending?: boolean;
}

export type AnimationStyle =
  | 'fade-up'
  | 'pop-bounce'
  | 'slide-mask'
  | 'glitch-in'
  | 'typewriter'
  | 'kinetic-scale'
  | 'blur-reveal'
  | 'karaoke-word';

export type MotionGraphicVariant =
  | 'lower-third'
  | 'callout-box'
  | 'social-bar'
  | 'audio-bars'
  | 'chapter-card'
  | 'rec-frame'
  | 'progress-bar'
  | 'stat-counter'
  | 'split-wipe'
  | 'corner-badge'
  | 'ring-gauge'
  | 'marquee-ribbon'
  | 'countdown-timer'
  | 'quote-card'
  | 'hud-telemetry'
  | 'vu-meter'
  | 'comparison-bar'
  | 'kinetic-rings'
  | 'film-frame'
  | 'kinetic-banner';

export type SfxKind =
  | 'whoosh'
  | 'whip-pan'
  | 'sub-boom'
  | 'braaam'
  | 'glitch-zap'
  | 'tape-rewind'
  | 'riser'
  | 'ui-pop'
  | 'shutter'
  | 'chime'
  | 'keystroke'
  | 'metal-slam'
  | 'reverse-swell'
  | 'vinyl-crackle';

export type AfterEffectKind =
  | 'cc-light-sweep'
  | 'anamorphic-flare'
  | 'deep-glow'
  | 'saber-energy'
  | 'rgb-prism-split'
  | 'radial-zoom-blur'
  | 'vhs-tracking-glitch'
  | 'film-burn-leak'
  | 'cinema-dust-particles'
  | 'cc-snowfall'
  | 'cc-rainfall'
  | 'halftone-dots'
  | 'crt-phosphor-grid'
  | 'vegas-stroke-chase'
  | 'strobe-shutter'
  | 'digital-glitch-blocks'
  | 'lens-iris-vignette'
  | 'prism-light-refraction'
  | 'cinema-flash-transition'
  | 'echo-trail-rings';

export interface AfterEffectPreset {
  id: string;
  title: string;
  subCategory: string;
  kind: AfterEffectKind;
  aeReference: string;
  accentColor: string;
  secondaryColor: string;
  intensity: number; // 0 to 100
  speed: number; // 0.25 to 3.0
  duration: number;
  description: string;
  trending?: boolean;
}

export type LutPresetId =
  | 'neutral'
  | 'kodak-2383'
  | 'teal-orange'
  | 'tokyo-twilight'
  | 'noir-mono'
  | 'vhs-analog'
  | 'bleach-bypass'
  | 'golden-hour';

export interface VfxSettings {
  lut: LutPresetId;
  exposure: number; // -40 to 40
  contrast: number; // -40 to 60
  saturation: number; // -100 to 80
  temperature: number; // -50 to 50
  grain: number; // 0 to 100
  vignette: number; // 0 to 100
  chromaticAberration: number; // 0 to 100
  scanlines: number; // 0 to 100
  halation: number; // 0 to 100
  letterbox: number; // 0 to 20 (% height top & bottom)
  cameraShake: number; // 0 to 100
  zoomPulse: number; // 0 to 100
}

export interface TimelineClip {
  id: string;
  track: ClipTrackType;
  name: string;
  start: number; // seconds
  duration: number; // seconds
  enabled: boolean;

  // Text / Caption / Motion Graphics shared content
  text?: string;
  subtext?: string;
  fontFamily?: string;
  fontSize?: number; // base canvas px (at 1080 height reference)
  fontWeight?: number;
  uppercase?: boolean;
  letterSpacing?: number;
  color?: string;
  accentColor?: string;
  bgColor?: string;
  bgOpacity?: number;
  strokeWidth?: number;
  strokeColor?: string;
  shadowBlur?: number;
  animation?: AnimationStyle;
  x?: number; // 0 to 100 (% of canvas width)
  y?: number; // 0 to 100 (% of canvas height)
  scale?: number; // 0.5 to 2.0
  opacity?: number; // 0 to 1

  // Motion Graphic specific
  motionVariant?: MotionGraphicVariant;

  // Caption specific
  highlightWord?: boolean;

  // Custom Keyframe & Easing Engine
  keyframePreset?: KeyframePreset;

  // SFX specific
  sfxKind?: SfxKind;
  sfxPitch?: number; // 0.5 to 2.0
  sfxFilter?: number; // 200 to 12000 Hz
  sfxReverb?: number; // 0 to 1
  sfxVolume?: number; // 0 to 1

  // Background Music specific
  musicTrackId?: MusicTrackId;
  musicVolume?: number; // 0 to 1
  musicFadeIn?: number; // seconds
  musicFadeOut?: number; // seconds

  // B-Roll & Cutaways specific
  brollSrc?: string;
  brollFrameStyle?: BrollFrameStyle;
  brollZoomStart?: number;
  brollZoomEnd?: number;
  brollPanXStart?: number;
  brollPanXEnd?: number;
  brollPanYStart?: number;
  brollPanYEnd?: number;
  brollFilter?: string;
  brollTintColor?: string;
  brollTintAlpha?: number;
  brollFadeDuration?: number;
  brollCameraMove?: string;

  // After Effects compositing adjustment layer
  afterEffectKind?: AfterEffectKind;
  afterEffectIntensity?: number; // 0 to 100
  afterEffectSpeed?: number; // 0.25 to 3.0
  afterEffectSecondaryColor?: string;
}

export interface FootagePlate {
  id: string;
  name: string;
  category: string;
  src: string;
  fallbackGradient: string;
  motionMode: 'zoom-in' | 'pan-right' | 'pan-left' | 'zoom-out';
  durationLabel: string;
}

export interface StyleKit {
  id: string;
  name: string;
  category: string;
  description: string;
  fontFamily: string;
  fontWeight: number;
  uppercase: boolean;
  letterSpacing: number;
  textColor: string;
  accentColor: string;
  bgColor: string;
  bgOpacity: number;
  strokeWidth: number;
  animation: AnimationStyle;
  highlightWord: boolean;
  vfx: VfxSettings;
  isCustom?: boolean;
}

export interface KeyframePreset {
  id: string;
  name: string;
  easingLabel: string;
  cubicBezier: [number, number, number, number];
  propertyTrack: string;
  duration: number;
  animationStyle: AnimationStyle;
  startX?: number; // px offset at t=0
  startY?: number; // px offset at t=0
  startScale?: number; // scale multiplier at t=0
  endScale?: number; // target scale multiplier
  startRotate?: number; // degrees at t=0
  startBlur?: number; // px blur at t=0
  steps?: number; // posterize frame stepping (e.g. 6 or 8 steps)
  loopMode?: 'none' | 'float' | 'pulse' | 'shake' | 'pan' | 'breathe' | 'orbit' | 'jitter';
  loopIntensity?: number; // 0 to 1
}

export interface LibraryAsset {
  id: string;
  title: string;
  category: 'motion' | 'animation' | 'after-effects' | 'text' | 'caption' | 'vfx' | 'sfx' | 'music' | 'broll';
  subCategory: string;
  duration: number;
  meta: string;
  description: string;
  trending?: boolean;
  clipTemplate?: Omit<TimelineClip, 'id' | 'start' | 'enabled'>;
  keyframePreset?: KeyframePreset;
  afterEffectPreset?: AfterEffectPreset;
  vfxPreset?: Partial<VfxSettings>;
  sfxPreset?: {
    kind: SfxKind;
    pitch: number;
    filter: number;
    reverb: number;
    volume: number;
  };
  musicPreset?: MusicTrackPreset;
  brollPreset?: BrollPreset;
}

export type TemplateCategory =
  | 'YouTube & Creators'
  | 'Reels & Shorts'
  | 'Cinema & Trailers'
  | 'Commercial & Ads'
  | 'Podcast & Interviews'
  | 'Music & Concerts'
  | 'News & Sports'
  | 'Corporate & Pitch'
  | 'Travel & Drone'
  | 'Retro & Editorial';

export type TemplateDesignStyle =
  | 'Cinema Anamorphic'
  | 'Creator High-Retention'
  | 'Editorial Minimal'
  | 'Brutalist Kinetic'
  | 'Cyber Tokyo'
  | 'Luxury Atelier'
  | 'Analog 35mm'
  | 'Broadcast Pro';

export interface VideoTemplate {
  id: string;
  index: number;
  title: string;
  category: TemplateCategory;
  designStyle: TemplateDesignStyle;
  aspectRatio: AspectRatioKey;
  duration: number;
  plateId: string;
  vfx: VfxSettings;
  fontFamily: string;
  uppercase: boolean;
  textColor: string;
  accentColor: string;
  bgColor: string;
  animation: AnimationStyle;
  motionVariant: MotionGraphicVariant;
  headline: string;
  subheadline: string;
  captionLine: string;
  sfxKind: SfxKind;
  description: string;
  clips: TimelineClip[];
}
