import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Pause,
  Play,
  Sliders,
  Square,
  Terminal,
  Volume2,
} from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { BROLL_PLATE_SOURCES } from '../data/brollCatalog';
import { FOOTAGE_PLATES, LUT_PRESETS } from '../data/presets';
import { TEMPLATE_LIBRARY } from '../data/templateLibraryCatalog';
import { renderStudioFrame } from '../engine/canvasRenderer';
import { musicEngine } from '../engine/musicEngine';
import { sfxEngine } from '../engine/sfxEngine';
import {
  LutPresetId,
  MusicTrackId,
  SfxKind,
  StudioTab,
  VideoTemplate,
} from '../types/studio';

interface LandingPageViewProps {
  onNavigate: (tab: StudioTab) => void;
  onSelectTemplate: (template: VideoTemplate) => void;
}

interface HeroReelPreset {
  templateId: string;
  shortLabel: string;
  styleTag: string;
}

const HERO_REEL_PRESETS: HeroReelPreset[] = [
  { templateId: 'tpl-001', shortLabel: 'Cinema Gear Breakdown', styleTag: 'Kodak 2383 · 16:9' },
  { templateId: 'tpl-101', shortLabel: 'Anamorphic Film Trailer', styleTag: 'Teal & Orange · 16:9' },
  { templateId: 'tpl-251', shortLabel: 'Cyber Tokyo Title', styleTag: 'Tokyo Twilight · 16:9' },
  { templateId: 'tpl-451', shortLabel: '35mm Editorial Story', styleTag: 'Analog 35mm · 16:9' },
];

const CURVE_DEMOS = [
  {
    id: 'whip',
    label: 'Whip Snap',
    bezier: 'cubic-bezier(0.16, 1, 0.3, 1)',
    path: 'M 8 76 C 24 12, 38 12, 112 12',
    durationMs: 650,
  },
  {
    id: 'spring',
    label: 'Spring Pop',
    bezier: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    path: 'M 8 76 C 42 4, 72 2, 112 16',
    durationMs: 760,
  },
  {
    id: 'cinema',
    label: 'Cinema Drift',
    bezier: 'cubic-bezier(0.22, 1, 0.36, 1)',
    path: 'M 8 76 C 30 22, 56 14, 112 12',
    durationMs: 920,
  },
  {
    id: 'editorial',
    label: 'Editorial Ease',
    bezier: 'cubic-bezier(0.4, 0, 0.2, 1)',
    path: 'M 8 76 C 48 76, 36 12, 112 12',
    durationMs: 820,
  },
];

const LUT_PREVIEW_OPTIONS: {
  id: LutPresetId;
  label: string;
  filter: string;
  plateSrc: string;
  plateName: string;
}[] = [
  {
    id: 'kodak-2383',
    label: 'Kodak 2383',
    filter: 'contrast(1.16) saturate(1.08) sepia(0.14)',
    plateSrc: BROLL_PLATE_SOURCES.coffee,
    plateName: 'Espresso Pour Macro',
  },
  {
    id: 'tokyo-twilight',
    label: 'Tokyo Twilight',
    filter: 'contrast(1.22) saturate(1.25) hue-rotate(-14deg)',
    plateSrc: BROLL_PLATE_SOURCES.city,
    plateName: 'City Dusk Hyperlapse',
  },
  {
    id: 'golden-hour',
    label: 'Golden Hour',
    filter: 'contrast(1.1) saturate(1.22) sepia(0.22) brightness(1.04)',
    plateSrc: BROLL_PLATE_SOURCES.ocean,
    plateName: 'Coastal Aerial Drift',
  },
  {
    id: 'noir-mono',
    label: 'Silver Halide Noir',
    filter: 'grayscale(1) contrast(1.32) brightness(0.96)',
    plateSrc: BROLL_PLATE_SOURCES.tech,
    plateName: 'Creator Desk Studio',
  },
];

const AUDIO_PADS: Array<
  | { id: string; label: string; meta: string; type: 'sfx'; kind: SfxKind }
  | { id: string; label: string; meta: string; type: 'music'; trackId: MusicTrackId }
> = [
  { id: 'pad-whoosh', label: 'Cinema Whoosh', meta: '0.8s · Transition', type: 'sfx', kind: 'whoosh' },
  { id: 'pad-boom', label: 'Sub Bass Boom', meta: '1.4s · Impact', type: 'sfx', kind: 'sub-boom' },
  { id: 'pad-braaam', label: 'Trailer Braaam', meta: '2.1s · Brass Horn', type: 'sfx', kind: 'braaam' },
  { id: 'pad-lofi', label: 'Tokyo Midnight Lo-Fi', meta: '82 BPM · Music Bed', type: 'music', trackId: 'bgm-tokyo-lofi' },
  { id: 'pad-cinema', label: 'Alpine Cinema Score', meta: '76 BPM · Music Bed', type: 'music', trackId: 'bgm-alpine-cinema' },
];

const AGENT_TABS = [
  {
    id: 'install',
    label: 'Install Skill',
    description: 'Auto-discovered by Claude Code, Antigravity, OpenAI Codex, and Cursor.',
    code: `# Add KinoCraft skills & 500 templates to your agent workspace
npx skills add chatipy/kinocraft

# Or install the open-source SDK & CLI directly
npm install github:chatipy/kinocraft`,
  },
  {
    id: 'cli',
    label: 'Compose via CLI',
    description: 'Generate timeline JSON, SRT subtitles, and shell-safe FFmpeg filter commands.',
    code: `npm run kinocraft -- compose \\
  --template tpl-001 \\
  --broll broll-001,broll-011 \\
  --music bgm-tokyo-lofi \\
  --headline "MIDNIGHT IN TOKYO" \\
  --out project.json --srt captions.srt --ffmpeg`,
  },
  {
    id: 'sdk',
    label: 'TypeScript SDK',
    description: 'Headless Node/TS exports with zero browser dependencies.',
    code: `import { searchTemplates, composeProject, generateFfmpegFilterRecipe } from 'kinocraft-video-studio/sdk';

const [template] = searchTemplates({ category: 'Reels & Shorts', ratio: '9:16', limit: 1 });
const project = composeProject({ templateId: template.id, musicId: 'bgm-tokyo-lofi' });
const { args } = generateFfmpegFilterRecipe(project, 'raw.mp4', 'final.mp4');`,
  },
] as const;

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function LandingPageView({ onNavigate, onSelectTemplate }: LandingPageViewProps) {
  const [heroIndex, setHeroIndex] = useState(0);
  const [reelPlaying, setReelPlaying] = useState(true);
  const [reelProgress, setReelProgress] = useState(0);
  const [activeCurveId, setActiveCurveId] = useState(CURVE_DEMOS[0].id);
  const [curvePulse, setCurvePulse] = useState(0);
  const [activeLutId, setActiveLutId] = useState<LutPresetId>('kodak-2383');
  const [playingMusicId, setPlayingMusicId] = useState<MusicTrackId | null>(null);
  const [activeSfxPad, setActiveSfxPad] = useState<string | null>(null);
  const [agentTab, setAgentTab] = useState<(typeof AGENT_TABS)[number]['id']>('install');
  const [copiedCode, setCopiedCode] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const plateImgRef = useRef<HTMLImageElement | null>(null);
  const loadedPlateSrcRef = useRef<string>('');
  const sfxTimerRef = useRef<number | null>(null);

  const heroTemplates = useMemo(() => {
    return HERO_REEL_PRESETS.map((preset, idx) => {
      const found =
        TEMPLATE_LIBRARY.find((t) => t.id === preset.templateId) ??
        TEMPLATE_LIBRARY[idx * 50] ??
        TEMPLATE_LIBRARY[0];
      return { ...preset, template: found };
    });
  }, []);

  const activeHero = heroTemplates[heroIndex] ?? heroTemplates[0];
  const activeHeroPlate = useMemo(
    () => FOOTAGE_PLATES.find((p) => p.id === activeHero.template.plateId) ?? FOOTAGE_PLATES[0],
    [activeHero.template.plateId]
  );

  // Curated 10 templates spanning categories for the kinetic horizontal filmstrip
  const marqueeTemplates = useMemo(() => {
    const picks: VideoTemplate[] = [];
    for (let i = 0; i < 10; i++) {
      const tpl = TEMPLATE_LIBRARY[i * 50 + (i % 4)];
      if (tpl) picks.push(tpl);
    }
    return picks;
  }, []);

  // Preload active hero footage plate into an HTMLImageElement for 60fps canvas rendering
  useEffect(() => {
    if (loadedPlateSrcRef.current === activeHeroPlate.src && plateImgRef.current) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = activeHeroPlate.src;
    img.onload = () => {
      plateImgRef.current = img;
      loadedPlateSrcRef.current = activeHeroPlate.src;
    };
  }, [activeHeroPlate.src]);

  // Real 60fps Canvas Showreel animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let simTime = 1.6;
    let lastTs = performance.now();
    const cycleDuration = 6.5;

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (reelPlaying && !prefersReduced) {
        simTime += dt;
        if (simTime >= cycleDuration) {
          simTime = 0.25;
          setHeroIndex((prev) => (prev + 1) % heroTemplates.length);
        }
        setReelProgress(Math.min(1, simTime / cycleDuration));
      }

      renderStudioFrame({
        ctx,
        width: canvas.width,
        height: canvas.height,
        time: simTime,
        totalDuration: activeHero.template.duration,
        clips: activeHero.template.clips,
        vfx: activeHero.template.vfx,
        footageImage: plateImgRef.current,
        footageVideo: null,
        plate: activeHeroPlate,
      });

      if (reelPlaying && !prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [activeHero, activeHeroPlate, heroTemplates.length, reelPlaying]);

  // Stop any playing landing-page music preview on unmount
  useEffect(() => {
    return () => {
      musicEngine.stopPreview();
      if (sfxTimerRef.current) window.clearTimeout(sfxTimerRef.current);
    };
  }, []);

  const handleAuditionPad = (pad: (typeof AUDIO_PADS)[number]) => {
    if (pad.type === 'sfx') {
      sfxEngine.playSfx({ kind: pad.kind, volume: 0.85 });
      setActiveSfxPad(pad.id);
      if (sfxTimerRef.current) window.clearTimeout(sfxTimerRef.current);
      sfxTimerRef.current = window.setTimeout(() => setActiveSfxPad(null), 700);
      return;
    }

    if (playingMusicId === pad.trackId) {
      musicEngine.stopPreview();
      setPlayingMusicId(null);
    } else {
      setPlayingMusicId(pad.trackId);
      void musicEngine.playPreview(pad.trackId, () => {
        setPlayingMusicId((curr) => (curr === pad.trackId ? null : curr));
      });
    }
  };

  const activeCurve = CURVE_DEMOS.find((c) => c.id === activeCurveId) ?? CURVE_DEMOS[0];
  const activeLutPreview =
    LUT_PREVIEW_OPTIONS.find((l) => l.id === activeLutId) ?? LUT_PREVIEW_OPTIONS[0];
  const activeAgentSnippet = AGENT_TABS.find((t) => t.id === agentTab) ?? AGENT_TABS[0];

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(activeAgentSnippet.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="flex-1 bg-[#090A0D] text-[#F5F6F8] overflow-x-hidden">
        {/* SECTION 1: KINETIC HERO STAGE */}
        <section className="relative border-b border-[#1A1F2A]">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              {/* Left Proposition Column */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-8">
                <div className="space-y-6">
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                    className="text-xs sm:text-sm font-medium text-[#9CA6BA] tracking-wide"
                  >
                    Open-Source Video Studio
                    <span className="mx-2 text-[#475166]" aria-hidden="true">
                      ·
                    </span>
                    MIT License
                    <span className="mx-2 text-[#475166]" aria-hidden="true">
                      ·
                    </span>
                    Zero Watermarks
                  </motion.p>

                  <div className="overflow-hidden">
                    <motion.h1
                      initial={{ opacity: 0, y: 26 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 0.06, ease: EASE_OUT_EXPO }}
                      className="font-display font-bold tracking-tight text-[#F5F6F8] leading-[1.04]"
                      style={{ fontSize: 'clamp(2.35rem, 4.1vw, 3.85rem)' }}
                    >
                      Cut, grade, and animate cinema frames in the browser.
                    </motion.h1>
                  </div>

                  <motion.p
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.55, delay: 0.14, ease: EASE_OUT_EXPO }}
                    className="text-[15px] sm:text-base leading-relaxed text-[#A3ADBF] max-w-[54ch]"
                  >
                    Build multi-track timelines with 500 video templates, 100 motion graphics, 100
                    cubic-bezier keyframes, 100 copyright-free B-roll plates, and generative
                    audio—all running locally with zero API keys, plus a headless CLI for Claude
                    Code, Antigravity, and Codex.
                  </motion.p>
                </div>

                {/* Primary & Secondary Actions */}
                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.22, ease: EASE_OUT_EXPO }}
                  className="space-y-5"
                >
                  <div className="flex flex-wrap items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('studio')}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-amber-500 hover:bg-amber-400 active:bg-amber-500 text-[#090A0D] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090A0D]"
                    >
                      Launch Studio
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onNavigate('templates')}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-[#2A3140] hover:border-[#465169] bg-[#11141C] hover:bg-[#171B26] text-sm font-medium text-[#E4E8F1] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    >
                      Browse 500 Templates
                    </button>
                  </div>

                  <p className="text-xs text-[#7F889B]">
                    Exports 60fps WebM video, 1080p PNG stills, SRT captions, WAV stems, and FFmpeg
                    filter recipes directly on your machine.
                  </p>
                </motion.div>
              </div>

              {/* Right Focal Anchor: Real 60fps Live Canvas Showreel */}
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.65, delay: 0.1, ease: EASE_OUT_EXPO }}
                className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-[#222836] bg-[#0F1218] p-4 sm:p-5 gap-4"
              >
                {/* Live Canvas Viewport */}
                <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-[#060709] border border-[#1D2230]">
                  <canvas
                    ref={canvasRef}
                    width={960}
                    height={540}
                    className="w-full h-full object-cover block"
                    aria-label={`Live animated preview of ${activeHero.shortLabel} template`}
                  />

                  {/* Subtle Bottom Progress Bar */}
                  <div className="absolute left-0 right-0 bottom-0 h-[3px] bg-[#090A0D]/70">
                    <div
                      className="h-full bg-amber-500 origin-left"
                      style={{
                        transform: `scaleX(${reelProgress})`,
                        transition: 'transform 80ms linear',
                      }}
                    />
                  </div>
                </div>

                {/* Live Stage Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                    <button
                      type="button"
                      onClick={() => setReelPlaying((p) => !p)}
                      aria-label={reelPlaying ? 'Pause live showreel' : 'Play live showreel'}
                      className="w-9 h-9 rounded-md border border-[#272E3D] bg-[#141821] hover:bg-[#1C2230] text-[#E6EAF2] flex items-center justify-center shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                    >
                      {reelPlaying ? (
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#141821] border border-[#1E2432]">
                      {heroTemplates.map((preset, idx) => {
                        const selected = idx === heroIndex;
                        return (
                          <button
                            key={preset.templateId}
                            type="button"
                            onClick={() => {
                              setHeroIndex(idx);
                              setReelProgress(0);
                            }}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                              selected
                                ? 'bg-amber-500 text-[#090A0D] font-semibold'
                                : 'text-[#9BA4B8] hover:text-[#F5F6F8]'
                            }`}
                          >
                            {preset.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTemplate(activeHero.template)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md border border-[#2D3546] hover:border-amber-500/70 bg-[#141821] hover:bg-[#1B202C] text-xs font-semibold text-[#F5F6F8] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    Edit This Template
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  </button>
                </div>
              </motion.div>
            </div>

            {/* Full-Width 4-Column Quantitative Proof Strip */}
            <div className="mt-10 pt-8 border-t border-[#1B202B] grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
              <div>
                <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#F5F6F8]">
                  500
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#8F99AD]">
                  Multi-track templates across 10 video categories
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#F5F6F8]">
                  300+
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#8F99AD]">
                  Copyright-free motion, keyframe, and B-roll assets
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-[#F5F6F8]">
                  24
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#8F99AD]">
                  Generative stereo music beds & procedural SFX voices
                </p>
              </div>
              <div>
                <p className="font-mono-tabular text-2xl sm:text-3xl font-semibold text-amber-400">
                  100%
                </p>
                <p className="mt-1 text-xs sm:text-sm text-[#8F99AD]">
                  Local browser engine with zero API keys or watermarks
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: KINETIC FILMSTRIP REEL (CLICK ANY TEMPLATE TO OPEN IN STUDIO) */}
        <section className="py-12 border-b border-[#1A1F2A] bg-[#0B0D12]">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F5F6F8]">
                Click any frame to open it on the timeline
              </h2>
              <p className="mt-1 text-sm text-[#8E98AC]">
                Curated across Cinema, YouTube, Reels, Commercial, Podcast, and Editorial packs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('templates')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm"
            >
              View all 500 templates
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="kinocraft-marquee relative overflow-hidden py-2">
            <div className="kinocraft-marquee-track gap-4 px-4">
              {[...marqueeTemplates, ...marqueeTemplates].map((tpl, i) => {
                const plate =
                  FOOTAGE_PLATES.find((p) => p.id === tpl.plateId) ?? FOOTAGE_PLATES[0];
                return (
                  <button
                    key={`${tpl.id}-${i}`}
                    type="button"
                    onClick={() => onSelectTemplate(tpl)}
                    className="group relative w-[290px] sm:w-[320px] shrink-0 text-left rounded-lg overflow-hidden border border-[#202634] hover:border-amber-500/70 bg-[#10131A] transition-transform duration-200 hover:-translate-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <div
                      className="relative aspect-video w-full overflow-hidden"
                      style={{ background: plate.fallbackGradient }}
                    >
                      <img
                        src={plate.src}
                        alt={tpl.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
                      <div className="absolute inset-x-3.5 bottom-3">
                        <p
                          className="text-sm font-bold text-[#F5F6F8] truncate"
                          style={{ fontFamily: tpl.fontFamily }}
                        >
                          {tpl.headline}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#C5CDDC] truncate">
                          {tpl.category}
                          <span className="mx-1.5 text-[#7A8499]" aria-hidden="true">
                            ·
                          </span>
                          {tpl.aspectRatio}
                          <span className="mx-1.5 text-[#7A8499]" aria-hidden="true">
                            ·
                          </span>
                          {LUT_PRESETS[tpl.vfx.lut]?.name ?? tpl.vfx.lut}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* SECTION 3: CORE CAPABILITIES (ASYMMETRIC EDITORIAL BENTO GRID) */}
        <section className="py-16 lg:py-20 border-b border-[#1A1F2A]">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-medium text-amber-400">Studio Architecture</p>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#F5F6F8]">
                Every video discipline inside one local workspace
              </h2>
              <p className="mt-3 text-[15px] text-[#9BA4B8] leading-relaxed">
                Test real keyframes, color grades, and synthesized audio right here—or jump straight
                into any workspace module below.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* 01. Multi-Track Timeline & 60fps Compositor (7 cols) */}
              <div className="lg:col-span-7 rounded-xl border border-[#1E2432] bg-[#0F1218] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-[#F5F6F8]">
                    01. Multi-Track Timeline & 60fps Compositor
                  </h3>
                  <p className="text-sm text-[#9BA4B8] leading-relaxed max-w-[60ch]">
                    Drag, trim, and layer Motion Graphics, Kinetic Titles, Word-Sync Captions,
                    B-Roll Cutaways, Music Beds, and Sound Effects on an interactive timeline with
                    instant 16:9, 9:16, 1:1, and 4:5 aspect-ratio switching.
                  </p>
                </div>

                {/* Live Visual Timeline Schematic */}
                <div className="rounded-lg border border-[#1D2330] bg-[#090B10] p-4 space-y-2.5 overflow-hidden">
                  {[
                    { label: 'Motion', left: '6%', width: '42%', color: 'bg-amber-500/85' },
                    { label: 'Titles', left: '14%', width: '52%', color: 'bg-sky-400/80' },
                    { label: 'Captions', left: '22%', width: '64%', color: 'bg-emerald-400/80' },
                    { label: 'B-Roll', left: '34%', width: '38%', color: 'bg-orange-400/80' },
                    { label: 'Music', left: '0%', width: '100%', color: 'bg-indigo-400/75' },
                  ].map((track) => (
                    <div key={track.label} className="grid grid-cols-12 items-center gap-3">
                      <span className="col-span-2 text-[11px] font-mono-tabular text-[#8C95A8] truncate">
                        {track.label}
                      </span>
                      <div className="col-span-10 h-5 rounded bg-[#141822] relative overflow-hidden">
                        <div
                          className={`absolute top-0.5 bottom-0.5 rounded-sm ${track.color}`}
                          style={{ left: track.left, width: track.width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#808A9E]">
                    WebM 60fps · PNG 1080p · SRT Subtitles
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('studio')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-400 hover:text-amber-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm"
                  >
                    Open Studio
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* 02. 100 Motion Graphics & 100 Keyframe Curves (5 cols) */}
              <div className="lg:col-span-5 rounded-xl border border-[#1E2432] bg-[#0F1218] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-[#F5F6F8]">
                    02. 100 Motion Graphics & 100 Keyframes
                  </h3>
                  <p className="text-sm text-[#9BA4B8] leading-relaxed">
                    20 live canvas motion engines paired with real cubic-bezier easing curves,
                    spring overshoot, frame-stepping, and beat-sync loops.
                  </p>
                </div>

                {/* Interactive Cubic-Bezier Curve Preview */}
                <div className="rounded-lg border border-[#1D2330] bg-[#090B10] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <svg
                      viewBox="0 0 120 88"
                      className="w-28 h-20 shrink-0"
                      role="img"
                      aria-label={`${activeCurve.label} cubic-bezier curve`}
                    >
                      <line x1="8" y1="76" x2="112" y2="76" stroke="#242B3A" strokeWidth="1" />
                      <line x1="8" y1="12" x2="8" y2="76" stroke="#242B3A" strokeWidth="1" />
                      <path
                        d={activeCurve.path}
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                      <circle cx="8" cy="76" r="3" fill="#F5F6F8" />
                      <circle cx="112" cy="12" r="3" fill="#F59E0B" />
                    </svg>

                    <div className="flex-1 h-20 rounded-md bg-[#121620] border border-[#1F2636] relative overflow-hidden flex items-center px-3">
                      <div
                        key={`${activeCurve.id}-${curvePulse}`}
                        className="px-3 py-1.5 rounded bg-amber-500 text-[#090A0D] text-xs font-bold whitespace-nowrap"
                        style={{
                          transform: curvePulse % 2 === 1 ? 'translateX(44px) scale(1.06)' : 'translateX(0px) scale(1)',
                          transition: `transform ${activeCurve.durationMs}ms ${activeCurve.bezier}`,
                        }}
                      >
                        {activeCurve.label}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {CURVE_DEMOS.map((curve) => {
                      const active = curve.id === activeCurveId;
                      return (
                        <button
                          key={curve.id}
                          type="button"
                          onClick={() => {
                            setActiveCurveId(curve.id);
                            setCurvePulse((n) => n + 1);
                          }}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                            active
                              ? 'bg-[#222938] text-[#F5F6F8] border border-amber-500/60'
                              : 'bg-[#131722] text-[#8E98AC] hover:text-[#F5F6F8] border border-[#1F2534]'
                          }`}
                        >
                          {curve.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-mono-tabular text-[#808A9E] truncate">
                    {activeCurve.bezier}
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('library')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm"
                  >
                    Explore Library
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* 03. 100 Copyright-Free B-Roll Plates & 8 Film LUTs (5 cols) */}
              <div className="lg:col-span-5 rounded-xl border border-[#1E2432] bg-[#0F1218] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-[#F5F6F8]">
                    03. 100 B-Roll Cutaways & 8 Film LUTs
                  </h3>
                  <p className="text-sm text-[#9BA4B8] leading-relaxed">
                    Drop royalty-free cinema cutaways in full-frame, letterbox, split-screen, or
                    picture-in-picture layouts with live color grading.
                  </p>
                </div>

                {/* Live Interactive LUT Grade Switcher */}
                <div className="space-y-3">
                  <div
                    className="relative aspect-video rounded-lg overflow-hidden border border-[#222836]"
                    style={{
                      background:
                        'linear-gradient(135deg, #090A0D 0%, #1E2430 60%, #451A03 100%)',
                    }}
                  >
                    <img
                      src={activeLutPreview.plateSrc}
                      alt={activeLutPreview.plateName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-[filter] duration-200"
                      style={{ filter: activeLutPreview.filter }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute left-3.5 right-3.5 bottom-3 flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#F5F6F8]">
                        {activeLutPreview.plateName}
                      </span>
                      <span className="font-mono-tabular text-amber-400">
                        {activeLutPreview.label}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {LUT_PREVIEW_OPTIONS.map((lut) => {
                      const active = lut.id === activeLutId;
                      return (
                        <button
                          key={lut.id}
                          type="button"
                          onClick={() => setActiveLutId(lut.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md text-left transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                            active
                              ? 'bg-amber-500 text-[#090A0D] font-semibold'
                              : 'bg-[#141822] text-[#9BA4B8] hover:text-[#F5F6F8] border border-[#202634]'
                          }`}
                        >
                          {lut.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#808A9E]">Custom Style Builder included</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('style-builder')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm"
                  >
                    <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                    Style Builder
                  </button>
                </div>
              </div>

              {/* 04. Generative Background Music & Procedural SFX Deck (7 cols) */}
              <div className="lg:col-span-7 rounded-xl border border-[#1E2432] bg-[#0F1218] p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-2.5">
                  <h3 className="font-display text-lg sm:text-xl font-semibold text-[#F5F6F8]">
                    04. Copyright-Free Generative Music & Procedural SFX
                  </h3>
                  <p className="text-sm text-[#9BA4B8] leading-relaxed max-w-[62ch]">
                    Synthesize 10 stereo background music beds and 14 broadcast sound effects
                    locally via Web Audio—no copyright claims, no subscriptions, and 1-click 44.1kHz
                    WAV downloads. Click any pad below to audition live audio.
                  </p>
                </div>

                {/* Live Playable Audio Audition Pads */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {AUDIO_PADS.map((pad) => {
                    const isPlaying =
                      pad.type === 'music'
                        ? playingMusicId === pad.trackId
                        : activeSfxPad === pad.id;
                    return (
                      <button
                        key={pad.id}
                        type="button"
                        onClick={() => handleAuditionPad(pad)}
                        className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                          isPlaying
                            ? 'bg-amber-500/15 border-amber-500 text-[#F5F6F8]'
                            : 'bg-[#0A0C11] border-[#1F2533] hover:border-[#364057] text-[#E6EAF2]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold truncate">{pad.label}</span>
                          {isPlaying && pad.type === 'music' ? (
                            <Square className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                          ) : (
                            <Volume2
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isPlaying ? 'text-amber-400' : 'text-[#7F889B]'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <p className="mt-1 text-[11px] font-mono-tabular text-[#8C95A8]">
                          {isPlaying ? 'Playing live audio' : pad.meta}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-[#808A9E]">
                    44.1kHz Stereo WAV · Timeline-synced playback & WebM muxing
                  </span>
                  <button
                    type="button"
                    onClick={() => onNavigate('sfx')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm"
                  >
                    Open SFX Deck
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: BUILT FOR HUMANS & AGENTIC CODING TOOLS */}
        <section className="py-16 lg:py-20 border-b border-[#1A1F2A] bg-[#0B0D12]">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-medium text-amber-400">Open Source & Agent-Ready</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6F8]">
                Use every template and asset inside Claude Code, Antigravity, or Codex
              </h2>
              <p className="text-sm sm:text-[15px] text-[#9BA4B8] leading-relaxed">
                Install the open-source repository once to give your coding agent direct access to
                all 500 templates, 8 film LUTs, and 300+ copyright-free assets through native skill
                manifests, a structured CLI, and a headless TypeScript SDK.
              </p>

              <div className="pt-2 space-y-2 text-sm text-[#C4CCDB]">
                <p>
                  <span className="font-semibold text-[#F5F6F8]">Claude Code</span>
                  <span className="mx-2 text-[#475166]" aria-hidden="true">
                    ·
                  </span>
                  Auto-discovers workspace skill & CLAUDE instructions
                </p>
                <p>
                  <span className="font-semibold text-[#F5F6F8]">Google Antigravity</span>
                  <span className="mx-2 text-[#475166]" aria-hidden="true">
                    ·
                  </span>
                  Native agent skill manifest included
                </p>
                <p>
                  <span className="font-semibold text-[#F5F6F8]">OpenAI Codex</span>
                  <span className="mx-2 text-[#475166]" aria-hidden="true">
                    ·
                  </span>
                  Universal AGENTS instructions & JSON CLI output
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-[#202634] bg-[#0F1218] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#1C222F] bg-[#121620]">
                <div className="flex items-center gap-1">
                  {AGENT_TABS.map((tab) => {
                    const active = tab.id === agentTab;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setAgentTab(tab.id);
                          setCopiedCode(false);
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                          active
                            ? 'bg-amber-500 text-[#090A0D] font-semibold'
                            : 'text-[#9BA4B8] hover:text-[#F5F6F8]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleCopySnippet}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#2A3242] hover:border-[#424E66] bg-[#0C0E14] text-xs font-medium text-[#E4E8F1] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <div className="p-5 space-y-3">
                <p className="text-xs text-[#8E98AC] flex items-center gap-2">
                  <Terminal className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  <span>{activeAgentSnippet.description}</span>
                </p>
                <pre className="p-4 rounded-lg bg-[#08090D] border border-[#1B202C] text-xs sm:text-[13px] leading-relaxed font-mono-tabular text-[#D9E0EE] overflow-x-auto">
                  <code>{activeAgentSnippet.code}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: FINAL CONVERSION BAND */}
        <section className="py-16 lg:py-20">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8">
            <div className="rounded-xl border border-[#222836] bg-[#0F1218] px-6 py-10 sm:px-10 sm:py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-2xl space-y-2.5">
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6F8]">
                  Start editing your next sequence right now
                </h2>
                <p className="text-sm sm:text-base text-[#9BA4B8]">
                  No sign-up wall, no cloud queue, and no watermarks. Open the timeline or pick a
                  template to start cutting immediately.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-amber-500 hover:bg-amber-400 text-[#090A0D] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  Open KinoCraft Studio
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('library')}
                  className="px-5 py-3 rounded-md border border-[#2A3140] hover:border-[#465169] bg-[#141822] text-sm font-medium text-[#E4E8F1] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  Browse Asset Library
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* QUIET FOOTER */}
        <footer className="border-t border-[#181D27] py-8">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#7E879A]">
            <div className="flex items-center gap-3">
              <span className="font-display text-sm font-bold text-[#F5F6F8]">KinoCraft</span>
              <span aria-hidden="true">·</span>
              <span>MIT Open-Source License · 100% Copyright-Free Assets</span>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              {(
                [
                  ['studio', 'Studio'],
                  ['templates', 'Templates'],
                  ['style-builder', 'Style Builder'],
                  ['library', 'Asset Library'],
                  ['sfx', 'SFX Deck'],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => onNavigate(tab)}
                  className="hover:text-[#F5F6F8] transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm"
                >
                  {label}
                </button>
              ))}
              <a
                href="https://github.com/chatipy/kinocraft"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-amber-400 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm"
              >
                GitHub
              </a>
            </div>
          </div>
        </footer>
      </main>
    </MotionConfig>
  );
}
