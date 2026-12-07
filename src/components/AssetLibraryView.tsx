import { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, Download, Film, Loader2, Music, Pause, Play, Plus, Search } from 'lucide-react';
import { AFTER_EFFECTS_SUBCATEGORIES } from '../data/afterEffectsCatalog';
import { ANIMATION_SUBCATEGORIES } from '../data/animationsCatalog';
import { BACKGROUND_MUSIC_GENRES } from '../data/backgroundMusicCatalog';
import { BROLL_SUBCATEGORIES } from '../data/brollCatalog';
import { MOTION_GRAPHICS_SUBCATEGORIES } from '../data/motionGraphicsCatalog';
import { FOOTAGE_PLATES, LIBRARY_ASSETS, LUT_PRESETS } from '../data/presets';
import { drawAfterEffectLayer } from '../engine/canvasRenderer';
import { triggerBlobDownload } from '../engine/exportUtils';
import { musicEngine } from '../engine/musicEngine';
import { sfxEngine } from '../engine/sfxEngine';
import {
  AfterEffectPreset,
  BrollPreset,
  KeyframePreset,
  LibraryAsset,
  MusicTrackId,
  MusicTrackPreset,
} from '../types/studio';

interface AssetLibraryViewProps {
  favorites: string[];
  onToggleFavorite: (id: string) => void;
  onAddToStudio: (asset: LibraryAsset) => void;
  onUseBrollAsBase?: (broll: BrollPreset) => void;
}

type FilterKey =
  | 'all'
  | 'after-effects'
  | 'broll'
  | 'music'
  | 'motion'
  | 'animation'
  | 'text'
  | 'caption'
  | 'vfx'
  | 'sfx'
  | 'saved';

const FILTERS: { id: FilterKey; label: string }[] = [
  { id: 'all', label: 'All Assets' },
  { id: 'after-effects', label: 'After Effects' },
  { id: 'broll', label: 'B-roll & Cutaways' },
  { id: 'music', label: 'Background Music' },
  { id: 'motion', label: 'Motion Graphics' },
  { id: 'animation', label: 'Animation & Keyframes' },
  { id: 'text', label: 'Text Titles' },
  { id: 'caption', label: 'Captions' },
  { id: 'vfx', label: 'VFX & LUTs' },
  { id: 'sfx', label: 'Sound Effects' },
  { id: 'saved', label: 'Saved' },
];

function AfterEffectSpecimenPreview({ fx, plateSrc }: { fx: AfterEffectPreset; plateSrc: string }) {
  const [hovered, setHovered] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let simTime = 1.15;
    let lastTs = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      if (hovered && !prefersReduced) {
        simTime = (simTime + dt) % Math.max(2, fx.duration);
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawAfterEffectLayer({
        ctx,
        kind: fx.kind,
        width: canvas.width,
        height: canvas.height,
        localTime: simTime,
        progress: (simTime % fx.duration) / fx.duration,
        fadeEnv: 1,
        intensity: fx.intensity,
        speed: fx.speed,
        accentColor: fx.accentColor,
        secondaryColor: fx.secondaryColor,
      });

      if (hovered && !prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [fx, hovered]);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="w-full h-full relative overflow-hidden bg-[#06080D] select-none"
    >
      <img
        src={plateSrc}
        alt={fx.title}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover opacity-75"
      />
      <canvas
        ref={canvasRef}
        width={320}
        height={180}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25 pointer-events-none" />
      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-white/90 pointer-events-none">
        <span className="truncate">{fx.aeReference}</span>
        <span className="text-amber-300 shrink-0">{hovered ? 'Live FX' : 'Hover FX'}</span>
      </div>
    </div>
  );
}

function BrollSpecimenPreview({ broll }: { broll: BrollPreset }) {
  const [hovered, setHovered] = useState(false);

  const scale = hovered ? broll.zoomEnd : broll.zoomStart;
  const tx = (hovered ? broll.panXEnd : broll.panXStart) * 100;
  const ty = (hovered ? broll.panYEnd : broll.panYStart) * 100;

  const frameLabel =
    broll.frameStyle === 'pip-corner'
      ? 'PiP Cutaway'
      : broll.frameStyle === 'split-left'
        ? 'Split Left'
        : broll.frameStyle === 'split-right'
          ? 'Split Right'
          : broll.frameStyle === 'letterbox'
            ? '2.39:1 Scope'
            : 'Full Cutaway';

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="w-full h-full relative overflow-hidden bg-[#06080D] select-none"
    >
      <img
        src={broll.src}
        alt={broll.title}
        loading="lazy"
        referrerPolicy="no-referrer"
        style={{
          filter: broll.cssFilter,
          transform: `translate3d(${tx.toFixed(1)}%, ${ty.toFixed(1)}%, 0) scale(${scale.toFixed(3)})`,
          transition: 'transform 2.4s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="w-full h-full object-cover"
      />

      {/* Optical tint wash */}
      <div
        className="absolute inset-0 pointer-events-none mix-blend-screen"
        style={{ backgroundColor: broll.tintColor, opacity: broll.tintAlpha }}
      />

      {/* Visual cutaway framing indicator */}
      {broll.frameStyle === 'letterbox' && (
        <>
          <div className="absolute inset-x-0 top-0 h-3.5 bg-black pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-3.5 bg-black pointer-events-none" />
        </>
      )}

      {broll.frameStyle === 'split-left' && (
        <div className="absolute inset-y-0 right-0 w-1/2 bg-[#090A0D]/72 border-l border-amber-400/70 pointer-events-none" />
      )}

      {broll.frameStyle === 'split-right' && (
        <div className="absolute inset-y-0 left-0 w-1/2 bg-[#090A0D]/72 border-r border-amber-400/70 pointer-events-none" />
      )}

      {broll.frameStyle === 'pip-corner' && (
        <div className="absolute inset-0 bg-[#090A0D]/55 pointer-events-none flex items-end justify-end p-2.5">
          <div className="w-[46%] h-[48%] rounded border border-amber-400/80 overflow-hidden shadow-lg relative">
            <img
              src={broll.src}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              style={{ filter: broll.cssFilter }}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/25 pointer-events-none" />

      <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-white/90 pointer-events-none">
        <span className="truncate">{frameLabel} · {broll.cameraMove}</span>
        <span className="text-amber-300 shrink-0">{broll.duration.toFixed(1)}s</span>
      </div>
    </div>
  );
}

function formatDurationMMSS(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function MusicTrackSpecimen({
  track,
  isPlaying,
  isLoading,
  progressRatio,
  elapsedSec,
  onTogglePlay,
}: {
  track: MusicTrackPreset;
  isPlaying: boolean;
  isLoading: boolean;
  progressRatio: number;
  elapsedSec: number;
  onTogglePlay: () => void;
}) {
  const peaks = useMemo(() => musicEngine.getWaveformPeaks(track.id, 38), [track.id]);

  return (
    <div
      className="w-full h-full px-4 py-3.5 flex flex-col justify-between bg-[#080B11] relative"
      style={{
        background: `radial-gradient(circle at 18% 15%, ${track.accentColor}20, #080B11 70%)`,
      }}
    >
      {/* Top Meta Row */}
      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
        <span className="flex items-center gap-1.5 text-[#CBD2E0] truncate">
          <Music className="w-3.5 h-3.5 shrink-0" style={{ color: track.accentColor }} />
          <span className="truncate">{track.mood}</span>
        </span>
        <span className="text-[#8C95A8] shrink-0">
          {isPlaying ? `${formatDurationMMSS(elapsedSec)} / ` : ''}
          {formatDurationMMSS(track.duration)}
        </span>
      </div>

      {/* Stereo Waveform Strip */}
      <div className="w-full h-14 flex items-center gap-[2.5px] my-1">
        {peaks.map((peak, i) => {
          const barRatio = i / peaks.length;
          const active = isPlaying && barRatio <= progressRatio;
          return (
            <span
              key={i}
              style={{
                height: `${Math.max(16, Math.round(peak * 100))}%`,
                backgroundColor: active ? track.accentColor : isPlaying ? `${track.accentColor}48` : '#323B4E',
              }}
              className="flex-1 rounded-full transition-colors duration-100"
            />
          );
        })}
      </div>

      {/* Play Control & Instrument Tags */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onTogglePlay}
          disabled={isLoading}
          className="px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
          style={{
            backgroundColor: isPlaying ? track.accentColor : '#171C27',
            color: isPlaying ? '#090A0D' : '#F5F6F8',
          }}
        >
          {isLoading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="w-3.5 h-3.5" />
          ) : (
            <Play className="w-3.5 h-3.5" style={{ color: track.accentColor }} />
          )}
          <span>{isLoading ? 'Rendering...' : isPlaying ? 'Pause' : 'Play Track'}</span>
        </button>

        <span className="text-[10px] font-mono-tabular text-[#8C95A8] truncate">
          {track.bpm} BPM · {track.musicalKey}
        </span>
      </div>
    </div>
  );
}

function KeyframeCurvePreview({ kf }: { kf: KeyframePreset }) {
  const [playing, setPlaying] = useState(false);
  const [x1, y1, x2, y2] = kf.cubicBezier;

  // Map normalized [0..1] X and [-0.5..1.7] Y into crisp SVG graph coordinates
  const mapX = (x: number) => 22 + x * 116;
  const mapY = (y: number) => 92 - y * 56;

  const p0x = mapX(0);
  const p0y = mapY(0);
  const c1x = mapX(x1);
  const c1y = mapY(y1);
  const c2x = mapX(x2);
  const c2y = mapY(y2);
  const p1x = mapX(1);
  const p1y = mapY(1);

  const curvePath = `M ${p0x} ${p0y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p1x} ${p1y}`;
  const cssTiming = `cubic-bezier(${x1}, ${Math.max(-0.5, Math.min(1.7, y1))}, ${x2}, ${Math.max(-0.5, Math.min(1.7, y2))})`;

  const triggerPlay = () => {
    setPlaying(false);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => setPlaying(true));
    });
  };

  return (
    <div
      onMouseEnter={triggerPlay}
      onClick={triggerPlay}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') triggerPlay();
      }}
      aria-label={`Preview ${kf.name} keyframe curve`}
      className="w-full h-full bg-[#07090E] relative flex items-center justify-between px-4 py-3 gap-3 cursor-pointer select-none"
    >
      {/* Left: After Effects / Fusion Style Bezier Graph Editor */}
      <svg viewBox="0 0 160 118" className="w-[58%] h-full overflow-visible" aria-hidden="true">
        {/* Baseline grid lines */}
        <line x1="22" y1="36" x2="138" y2="36" stroke="#1E2433" strokeDasharray="3 3" strokeWidth="1" />
        <line x1="22" y1="64" x2="138" y2="64" stroke="#181D29" strokeWidth="1" />
        <line x1="22" y1="92" x2="138" y2="92" stroke="#1E2433" strokeDasharray="3 3" strokeWidth="1" />
        <line x1="22" y1="22" x2="22" y2="104" stroke="#1A202D" strokeWidth="1" />
        <line x1="80" y1="22" x2="80" y2="104" stroke="#151A25" strokeWidth="1" />
        <line x1="138" y1="22" x2="138" y2="104" stroke="#1A202D" strokeWidth="1" />

        {/* Tangent handle lines */}
        <line x1={p0x} y1={p0y} x2={c1x} y2={c1y} stroke="#475569" strokeWidth="1" />
        <line x1={p1x} y1={p1y} x2={c2x} y2={c2y} stroke="#475569" strokeWidth="1" />

        {/* Bezier curve */}
        <path d={curvePath} fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />

        {/* Tangent control dots */}
        <circle cx={c1x} cy={c1y} r="2.8" fill="#0E1117" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx={c2x} cy={c2y} r="2.8" fill="#0E1117" stroke="#94A3B8" strokeWidth="1.5" />

        {/* Keyframe diamond markers */}
        <polygon points={`${p0x},${p0y - 4.5} ${p0x + 4.5},${p0y} ${p0x},${p0y + 4.5} ${p0x - 4.5},${p0y}`} fill="#F59E0B" />
        <polygon points={`${p1x},${p1y - 4.5} ${p1x + 4.5},${p1y} ${p1x},${p1y + 4.5} ${p1x - 4.5},${p1y}`} fill="#F59E0B" />
      </svg>

      {/* Right: Interactive Motion Stage */}
      <div className="w-[40%] h-full flex flex-col items-center justify-center gap-2 border-l border-[#161B26] pl-3 overflow-hidden">
        <div className="w-full h-16 rounded-md bg-[#0E121A] border border-[#1E2534] flex items-center justify-center overflow-hidden relative">
          <div
            style={{
              transitionProperty: 'transform, opacity, filter',
              transitionDuration: playing ? `${Math.max(0.32, Math.min(1.1, kf.duration))}s` : '0ms',
              transitionTimingFunction: kf.steps ? `steps(${kf.steps}, end)` : cssTiming,
              transform: playing
                ? 'translate3d(0px, 0px, 0) scale(1) rotate(0deg)'
                : `translate3d(${Math.max(-28, Math.min(28, (kf.startX ?? 0) * 0.14))}px, ${Math.max(
                    -22,
                    Math.min(22, (kf.startY ?? 0) * 0.18)
                  )}px, 0) scale(${Math.max(0.5, Math.min(1.4, kf.startScale ?? 0.85))}) rotate(${Math.max(
                    -18,
                    Math.min(18, kf.startRotate ?? 0)
                  )}deg)`,
              opacity: playing ? 1 : 0.35,
              filter: playing ? 'blur(0px)' : `blur(${Math.min(5, (kf.startBlur ?? 0) * 0.35)}px)`,
            }}
            className="w-11 h-7 rounded bg-amber-500/20 border border-amber-500/80 flex items-center justify-center text-[10px] font-mono-tabular font-semibold text-amber-300"
          >
            KF
          </div>
        </div>
        <span className="text-[10px] font-mono-tabular text-[#8C95A8] text-center truncate w-full">
          {kf.loopMode && kf.loopMode !== 'none' ? `Loop · ${kf.loopMode}` : 'Hover to play'}
        </span>
      </div>
    </div>
  );
}

function MotionSpecimenPreview({ asset }: { asset: LibraryAsset }) {
  const tpl = asset.clipTemplate;
  const accent = tpl?.accentColor ?? '#F59E0B';
  const color = tpl?.color ?? '#FFFFFF';
  const font = tpl?.fontFamily ?? "'Syne', sans-serif";
  const variant = tpl?.motionVariant;

  if (variant === 'lower-third') {
    return (
      <div className="w-full h-full p-5 flex items-end justify-start bg-[#080A0F]">
        <div
          className="w-[88%] px-3.5 py-2.5 rounded-sm border-t-2"
          style={{
            backgroundColor: tpl?.bgColor ?? '#0F1218',
            borderTopColor: accent,
          }}
        >
          <div style={{ fontFamily: font, color }} className="text-sm font-bold truncate">
            {tpl?.text}
          </div>
          <div className="text-[11px] text-[#9BA3B4] truncate mt-0.5">{tpl?.subtext}</div>
        </div>
      </div>
    );
  }

  if (variant === 'rec-frame' || variant === 'hud-telemetry') {
    return (
      <div className="w-full h-full p-4 relative flex flex-col justify-between bg-[#07090E] font-mono-tabular">
        {/* Corner brackets */}
        <span className="absolute top-3 left-3 w-3.5 h-3.5 border-t-2 border-l-2 border-white/55" />
        <span className="absolute top-3 right-3 w-3.5 h-3.5 border-t-2 border-r-2 border-white/55" />
        <span className="absolute bottom-3 left-3 w-3.5 h-3.5 border-b-2 border-l-2 border-white/55" />
        <span className="absolute bottom-3 right-3 w-3.5 h-3.5 border-b-2 border-r-2 border-white/55" />

        <div className="flex items-center justify-between text-[10px] px-2 pt-1 text-white/85">
          <span style={{ color: accent }}>{variant === 'rec-frame' ? 'REC 00:04:18' : 'HDG 284°'}</span>
          <span className="truncate max-w-[55%]">{tpl?.text}</span>
        </div>

        <div className="flex items-center justify-center">
          <div className="w-10 h-px" style={{ backgroundColor: `${accent}88` }} />
          <div className="w-2.5 h-2.5 mx-1.5 border" style={{ borderColor: accent }} />
          <div className="w-10 h-px" style={{ backgroundColor: `${accent}88` }} />
        </div>

        <div className="text-[10px] text-right px-2 pb-1 text-white/70 truncate">
          {tpl?.subtext}
        </div>
      </div>
    );
  }

  if (variant === 'audio-bars') {
    const heights = [28, 52, 74, 46, 86, 94, 62, 78, 92, 54, 84, 66, 90, 48, 70, 38];
    return (
      <div className="w-full h-full px-6 py-4 flex flex-col items-center justify-center gap-2.5 bg-[#080A0F]">
        <div className="text-[10px] font-mono-tabular text-white/75 truncate max-w-full">
          {tpl?.text}
        </div>
        <div className="w-full h-16 flex items-end gap-1">
          {heights.map((h, i) => (
            <span
              key={i}
              style={{
                height: `${h}%`,
                backgroundColor: i % 4 === 0 ? accent : color,
              }}
              className="flex-1 rounded-t-[2px] opacity-90"
            />
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'vu-meter') {
    const segs = Array.from({ length: 16 }, (_, i) => i);
    return (
      <div className="w-full h-full px-5 flex flex-col justify-center gap-2.5 bg-[#080A0F] font-mono-tabular">
        <div className="flex justify-between text-[10px]">
          <span style={{ color }}>{tpl?.text}</span>
          <span style={{ color: accent }}>{tpl?.subtext}</span>
        </div>
        {[12, 10].map((lit, rowIdx) => (
          <div key={rowIdx} className="flex items-center gap-1">
            <span className="text-[10px] text-[#8C95A8] w-3">{rowIdx === 0 ? 'L' : 'R'}</span>
            {segs.map((i) => (
              <span
                key={i}
                style={{
                  backgroundColor:
                    i < lit
                      ? i >= 13
                        ? '#EF4444'
                        : i >= 10
                          ? '#F59E0B'
                          : accent
                      : 'rgba(255,255,255,0.1)',
                }}
                className="h-2.5 flex-1 rounded-[1px]"
              />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'ring-gauge') {
    const pct = Math.min(100, parseFloat((tpl?.text || '94').replace(/[^0-9.]/g, '')) || 94);
    const circ = 2 * Math.PI * 34;
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-[#080A0F]">
        <div className="relative w-20 h-20 flex items-center justify-center">
          <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
            <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="6" />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke={accent}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - pct / 100)}
            />
          </svg>
          <span style={{ fontFamily: font, color }} className="absolute text-base font-bold font-mono-tabular">
            {tpl?.text}
          </span>
        </div>
        <span className="text-[10px] font-mono-tabular text-[#9BA3B4]">{tpl?.subtext}</span>
      </div>
    );
  }

  if (variant === 'comparison-bar') {
    return (
      <div className="w-full h-full px-6 flex flex-col justify-center gap-3 bg-[#080A0F]">
        <div className="space-y-1">
          <div className="text-[11px] font-medium text-white truncate">{tpl?.text}</div>
          <div className="h-2 rounded-sm bg-white/10 overflow-hidden">
            <div className="h-full w-[82%]" style={{ backgroundColor: accent }} />
          </div>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] text-[#9BA3B4] truncate">{tpl?.subtext}</div>
          <div className="h-2 rounded-sm bg-white/10 overflow-hidden">
            <div className="h-full w-[38%] bg-slate-300/60" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'callout-box') {
    return (
      <div className="w-full h-full px-5 flex items-center justify-center bg-[#080A0F]">
        <div className="flex items-center gap-2.5 max-w-full">
          <div className="flex items-center shrink-0">
            <span
              className="w-3 h-3 rounded-full border-2 flex items-center justify-center"
              style={{ borderColor: accent }}
            >
              <span className="w-1 h-1 rounded-full" style={{ backgroundColor: accent }} />
            </span>
            <span className="w-7 h-[2px]" style={{ backgroundColor: accent }} />
          </div>
          <div className="px-3 py-2 bg-[#121620] border border-[#242B3B] rounded-sm min-w-0">
            <div style={{ fontFamily: font, color }} className="text-xs font-bold truncate">
              {tpl?.text}
            </div>
            <div style={{ color: accent }} className="text-[10px] font-mono-tabular truncate">
              {tpl?.subtext}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'social-bar') {
    return (
      <div className="w-full h-full px-5 flex items-center justify-center bg-[#080A0F]">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#131722] border border-white/10 max-w-full">
          <div
            className="w-7 h-7 rounded flex items-center justify-center shrink-0"
            style={{ backgroundColor: accent }}
          >
            <Play className="w-3.5 h-3.5 text-[#090A0D] fill-current" />
          </div>
          <div className="min-w-0">
            <div style={{ fontFamily: font, color }} className="text-xs font-bold truncate">
              {tpl?.text}
            </div>
            <div className="text-[10px] text-[#9BA3B4] truncate">{tpl?.subtext}</div>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'progress-bar') {
    const isTop = (tpl?.y ?? 97) < 50;
    return (
      <div className="w-full h-full relative flex flex-col items-center justify-center bg-[#080A0F]">
        <div
          className={`absolute inset-x-0 h-1.5 bg-white/10 ${isTop ? 'top-0' : 'bottom-0'}`}
        >
          <div className="h-full w-[68%]" style={{ backgroundColor: accent }} />
        </div>
        <span className="text-xs font-mono-tabular text-[#8C95A8]">
          {isTop ? 'Top Edge · 68%' : 'Bottom Edge · 68%'}
        </span>
      </div>
    );
  }

  if (variant === 'marquee-ribbon') {
    return (
      <div className="w-full h-full flex items-center bg-[#080A0F] overflow-hidden">
        <div
          className="w-full py-2.5 px-3 whitespace-nowrap overflow-hidden text-xs font-bold tracking-wider"
          style={{
            backgroundColor: tpl?.bgColor ?? accent,
            color,
            fontFamily: font,
          }}
        >
          {tpl?.text} {tpl?.text}
        </div>
      </div>
    );
  }

  if (variant === 'split-wipe') {
    return (
      <div className="w-full h-full relative overflow-hidden bg-[#0E1118] flex items-center justify-center">
        <div
          className="absolute inset-y-0 left-0 w-[62%] flex items-center justify-center border-r-4"
          style={{
            backgroundColor: tpl?.bgColor ?? '#090A0D',
            borderRightColor: accent,
          }}
        >
          {tpl?.text && (
            <span style={{ fontFamily: font, color }} className="text-sm font-extrabold tracking-wide px-2 truncate">
              {tpl.text}
            </span>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'kinetic-rings') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#080A0F] relative">
        <div className="w-28 h-28 rounded-full border border-white/25 flex items-center justify-center">
          <div
            className="w-20 h-20 rounded-full border-2 border-dashed flex flex-col items-center justify-center text-center px-2"
            style={{ borderColor: accent }}
          >
            <span style={{ fontFamily: font, color }} className="text-[10px] font-bold leading-tight">
              {tpl?.text}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'film-frame') {
    return (
      <div className="w-full h-full p-3.5 bg-[#050608] flex flex-col justify-between">
        <div className="text-[9px] font-mono-tabular" style={{ color: accent }}>
          {tpl?.text}
        </div>
        <div className="flex-1 my-1.5 border border-white/20 bg-gradient-to-br from-[#121622] to-[#0A0C10]" />
        <div className="text-[9px] font-mono-tabular text-right" style={{ color }}>
          {tpl?.subtext}
        </div>
      </div>
    );
  }

  if (variant === 'kinetic-banner') {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#080A0F]">
        <div
          className="w-full py-4 px-4 text-center"
          style={{ backgroundColor: tpl?.bgColor ?? accent }}
        >
          <div style={{ fontFamily: font, color }} className="text-base font-extrabold truncate">
            {tpl?.text}
          </div>
          {tpl?.subtext && (
            <div style={{ color }} className="text-[10px] font-mono-tabular opacity-80 mt-0.5 truncate">
              {tpl.subtext}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'countdown-timer') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-[#080A0F] font-mono-tabular">
        <div className="px-5 py-2.5 rounded-md bg-[#11151E] border-t-2 text-center" style={{ borderTopColor: accent }}>
          <div style={{ color }} className="text-2xl font-bold leading-none">
            0{tpl?.text}.0
          </div>
          <div style={{ color: accent }} className="text-[10px] mt-1.5">
            {tpl?.subtext}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'quote-card') {
    return (
      <div className="w-full h-full px-5 flex flex-col items-center justify-center text-center bg-[#080A0F]">
        <span className="w-8 h-0.5 mb-2.5" style={{ backgroundColor: accent }} />
        <p style={{ fontFamily: font, color }} className="text-xs font-semibold line-clamp-2 leading-snug">
          “{tpl?.text}”
        </p>
        <span style={{ color: accent }} className="text-[10px] font-mono-tabular mt-2 truncate max-w-full">
          {tpl?.subtext}
        </span>
      </div>
    );
  }

  // Default specimen (stat-counter, chapter-card, corner-badge, titles, captions)
  return (
    <div
      className="w-full h-full p-5 flex flex-col items-center justify-center text-center relative"
      style={{
        background: `radial-gradient(circle at 50% 20%, ${accent}1F, #080A0F 75%)`,
      }}
    >
      <div
        style={{
          fontFamily: font,
          color: variant === 'stat-counter' ? accent : color,
          textTransform: tpl?.uppercase ? 'uppercase' : 'none',
        }}
        className="text-xl sm:text-2xl font-bold leading-tight max-w-full px-2 truncate"
      >
        {tpl?.text || asset.title}
      </div>
      {tpl?.subtext && (
        <div
          style={{ color: variant === 'stat-counter' ? color : accent }}
          className="text-[11px] font-mono-tabular mt-2 truncate max-w-full"
        >
          {tpl.subtext}
        </div>
      )}
    </div>
  );
}

export function AssetLibraryView({
  favorites,
  onToggleFavorite,
  onAddToStudio,
  onUseBrollAsBase,
}: AssetLibraryViewProps) {
  const [filter, setFilter] = useState<FilterKey>('after-effects');
  const [aeSub, setAeSub] = useState<string>('All');
  const [brollSub, setBrollSub] = useState<string>('All');
  const [motionSub, setMotionSub] = useState<string>('All');
  const [animSub, setAnimSub] = useState<string>('All');
  const [musicGenre, setMusicGenre] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [playingTrackId, setPlayingTrackId] = useState<MusicTrackId | null>(null);
  const [loadingTrackId, setLoadingTrackId] = useState<MusicTrackId | null>(null);
  const [downloadingTrackId, setDownloadingTrackId] = useState<MusicTrackId | null>(null);
  const [playProgress, setPlayProgress] = useState<{ elapsed: number; duration: number }>({
    elapsed: 0,
    duration: 1,
  });

  useEffect(() => {
    return () => {
      musicEngine.stopPreview();
    };
  }, []);

  useEffect(() => {
    if (!playingTrackId) return;
    let rafId = 0;
    const tick = () => {
      const state = musicEngine.getPreviewProgress();
      if (state.trackId === playingTrackId && state.duration > 0) {
        setPlayProgress({ elapsed: state.elapsed, duration: state.duration });
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [playingTrackId]);

  const handleToggleMusicPlay = async (trackId: MusicTrackId) => {
    if (playingTrackId === trackId) {
      musicEngine.stopPreview();
      setPlayingTrackId(null);
      return;
    }
    setLoadingTrackId(trackId);
    try {
      const duration = await musicEngine.playPreview(trackId, () => {
        setPlayingTrackId((curr) => (curr === trackId ? null : curr));
      });
      setPlayProgress({ elapsed: 0, duration });
      setPlayingTrackId(trackId);
    } finally {
      setLoadingTrackId((curr) => (curr === trackId ? null : curr));
    }
  };

  const handleDownloadMusicWav = async (track: MusicTrackPreset) => {
    setDownloadingTrackId(track.id);
    try {
      const blob = await musicEngine.exportWavBlob(track.id);
      const slug = track.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      triggerBlobDownload(blob, `${slug}-copyright-free.wav`);
    } finally {
      setDownloadingTrackId((curr) => (curr === track.id ? null : curr));
    }
  };

  const counts = useMemo(() => {
    const map: Record<FilterKey, number> = {
      all: LIBRARY_ASSETS.length,
      'after-effects': 0,
      broll: 0,
      music: 0,
      motion: 0,
      animation: 0,
      text: 0,
      caption: 0,
      vfx: 0,
      sfx: 0,
      saved: favorites.length,
    };
    for (const a of LIBRARY_ASSETS) {
      map[a.category] += 1;
    }
    return map;
  }, [favorites.length]);

  const filtered = useMemo(() => {
    return LIBRARY_ASSETS.filter((asset) => {
      if (filter === 'saved' && !favorites.includes(asset.id)) return false;
      if (filter !== 'all' && filter !== 'saved' && asset.category !== filter) return false;
      if (filter === 'after-effects' && aeSub !== 'All' && asset.subCategory !== aeSub) return false;
      if (filter === 'broll' && brollSub !== 'All' && asset.subCategory !== brollSub) return false;
      if (filter === 'motion' && motionSub !== 'All' && asset.subCategory !== motionSub) return false;
      if (filter === 'animation' && animSub !== 'All' && asset.subCategory !== animSub) return false;
      if (filter === 'music' && musicGenre !== 'All' && asset.subCategory !== musicGenre) return false;
      if (query.trim().length > 0) {
        const q = query.toLowerCase();
        const hay = `${asset.title} ${asset.subCategory} ${asset.description} ${asset.meta}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [filter, aeSub, brollSub, motionSub, animSub, musicGenre, query, favorites]);

  return (
    <div className="max-w-[1440px] mx-auto w-full px-5 lg:px-8 py-8 space-y-6">
      {/* Header & Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-[#1C212C] pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-amber-400">Free Production Library</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6F8]">
            After Effects, B-Roll, Background Music, Motion Graphics & Keyframes
          </h1>
          <p className="text-sm text-[#9BA3B4]">
            Browse 20 real-time After Effects compositing presets, 100 copyright-free B-roll & Cutaways, 10 background music tracks, 100 Motion Graphics, 100 cubic-bezier Animation & Keyframes, titles, captions, LUTs, and SFX.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#7D8699] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search After Effects, B-roll, music, motion..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#11141C] border border-[#232937] focus:border-amber-500 text-sm text-[#F5F6F8] placeholder:text-[#6E778B] outline-none"
          />
        </div>
      </div>

      {/* Primary Interactive Segmented Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#11141C] border border-[#1E232E] rounded-lg overflow-x-auto max-w-full">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFilter(f.id);
                  if (f.id !== 'after-effects') setAeSub('All');
                  if (f.id !== 'broll') setBrollSub('All');
                  if (f.id !== 'motion') setMotionSub('All');
                  if (f.id !== 'animation') setAnimSub('All');
                  if (f.id !== 'music') setMusicGenre('All');
                }}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filter === f.id
                    ? 'bg-[#222836] text-[#F5F6F8]'
                    : 'text-[#8C95A8] hover:text-[#E2E6EF]'
                }`}
              >
                {f.label} ({counts[f.id]})
              </button>
            ))}
          </div>

          <span className="text-xs font-mono-tabular text-[#8C95A8]">
            Showing {filtered.length} of {LIBRARY_ASSETS.length} assets
          </span>
        </div>

        {/* After Effects Sub-Category Filter Bar */}
        {filter === 'after-effects' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {AFTER_EFFECTS_SUBCATEGORIES.map((sub) => {
                const active = aeSub === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setAeSub(sub)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#0E1117] border-[#1F2430] text-[#8C95A8] hover:text-[#E2E6EF]'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-[#9BA3B4] font-mono-tabular">
              20 Live 60fps Compositing Adjustment Layers · Hover to Preview
            </span>
          </div>
        )}

        {/* Motion Graphics Sub-Category Filter Bar */}
        {filter === 'motion' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {MOTION_GRAPHICS_SUBCATEGORIES.map((sub) => {
              const active = motionSub === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setMotionSub(sub)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                      : 'bg-[#0E1117] border-[#1F2430] text-[#8C95A8] hover:text-[#E2E6EF]'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        )}

        {/* Animation & Keyframes Sub-Category Filter Bar */}
        {filter === 'animation' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {ANIMATION_SUBCATEGORIES.map((sub) => {
              const active = animSub === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setAnimSub(sub)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                      : 'bg-[#0E1117] border-[#1F2430] text-[#8C95A8] hover:text-[#E2E6EF]'
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        )}

        {/* B-Roll & Cutaways Sub-Category Filter Bar */}
        {filter === 'broll' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {BROLL_SUBCATEGORIES.map((sub) => {
                const active = brollSub === sub;
                return (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setBrollSub(sub)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#0E1117] border-[#1F2430] text-[#8C95A8] hover:text-[#E2E6EF]'
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-[#9BA3B4] font-mono-tabular">
              100% Copyright-Free · CC0 Commercial Safe · Hover to Preview Camera Move
            </span>
          </div>
        )}

        {/* Background Music Genre Filter Bar & Copyright-Free Notice */}
        {filter === 'music' && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {BACKGROUND_MUSIC_GENRES.map((genre) => {
                const active = musicGenre === genre;
                return (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setMusicGenre(genre)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#0E1117] border-[#1F2430] text-[#8C95A8] hover:text-[#E2E6EF]'
                    }`}
                  >
                    {genre}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-[#9BA3B4] font-mono-tabular">
              100% Copyright-Free · Procedurally Generated 44.1kHz Stereo WAV
            </span>
          </div>
        )}
      </div>

      {/* Asset Cards Grid */}
      {filtered.length === 0 ? (
        <div className="py-20 text-center border border-[#1C212C] rounded-xl bg-[#0D1016] space-y-3">
          <p className="text-sm font-medium text-[#E2E6EF]">No matching studio assets found</p>
          <p className="text-xs text-[#8C95A8]">
            Try clearing your search query or switching to another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('motion');
              setMotionSub('All');
              setQuery('');
            }}
            className="px-4 py-2 rounded-md bg-[#1D222E] hover:bg-[#272E3E] text-xs font-medium text-white cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((asset, idx) => {
            const isSaved = favorites.includes(asset.id);
            const plate = FOOTAGE_PLATES[idx % FOOTAGE_PLATES.length];
            const lutFilter =
              asset.vfxPreset?.lut && LUT_PRESETS[asset.vfxPreset.lut]
                ? LUT_PRESETS[asset.vfxPreset.lut].cssFilter
                : 'none';
            const sfxPeaks = asset.sfxPreset
              ? sfxEngine.getWaveformPeaks(
                  {
                    kind: asset.sfxPreset.kind,
                    duration: asset.duration,
                    pitch: asset.sfxPreset.pitch,
                    filterCutoff: asset.sfxPreset.filter,
                    reverbMix: asset.sfxPreset.reverb,
                  },
                  32
                )
              : null;

            return (
              <article
                key={asset.id}
                className="rounded-xl bg-[#0E1117] border border-[#1F2430] hover:border-[#364056] overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  {/* Live Visual Specimen Thumbnail */}
                  <div className="h-40 relative overflow-hidden bg-[#090B10] border-b border-[#1A1F29]">
                    {asset.category === 'vfx' ? (
                      <div
                        className="w-full h-full relative"
                        style={{ background: plate.fallbackGradient }}
                      >
                        <img
                          src={plate.src}
                          alt={asset.title}
                          referrerPolicy="no-referrer"
                          style={{ filter: lutFilter }}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                        <div className="absolute bottom-3 left-3.5 text-xs font-mono-tabular text-white/90">
                          {asset.vfxPreset?.lut ? LUT_PRESETS[asset.vfxPreset.lut].name : 'Optical FX'}
                        </div>
                      </div>
                    ) : asset.category === 'sfx' && sfxPeaks ? (
                      <div className="w-full h-full px-6 flex flex-col items-center justify-center gap-4 bg-[#0B0E14]">
                        <div className="w-full h-14 flex items-center gap-[3px]">
                          {sfxPeaks.map((p, i) => (
                            <span
                              key={i}
                              style={{ height: `${Math.max(12, p * 100)}%` }}
                              className="flex-1 bg-amber-500/80 rounded-full"
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (asset.sfxPreset) {
                              sfxEngine.playSfx({
                                kind: asset.sfxPreset.kind,
                                duration: asset.duration,
                                pitch: asset.sfxPreset.pitch,
                                filterCutoff: asset.sfxPreset.filter,
                                reverbMix: asset.sfxPreset.reverb,
                                volume: asset.sfxPreset.volume,
                              });
                            }
                          }}
                          className="px-3.5 py-1.5 rounded-md bg-[#191E2A] hover:bg-[#232A3B] text-xs font-medium text-[#F5F6F8] flex items-center gap-1.5 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 text-amber-400" />
                          <span>Audition Sound</span>
                        </button>
                      </div>
                    ) : asset.category === 'after-effects' && asset.afterEffectPreset ? (
                      <AfterEffectSpecimenPreview fx={asset.afterEffectPreset} plateSrc={plate.src} />
                    ) : asset.category === 'broll' && asset.brollPreset ? (
                      <BrollSpecimenPreview broll={asset.brollPreset} />
                    ) : asset.category === 'music' && asset.musicPreset ? (
                      <MusicTrackSpecimen
                        track={asset.musicPreset}
                        isPlaying={playingTrackId === asset.musicPreset.id}
                        isLoading={loadingTrackId === asset.musicPreset.id}
                        progressRatio={
                          playingTrackId === asset.musicPreset.id && playProgress.duration > 0
                            ? playProgress.elapsed / playProgress.duration
                            : 0
                        }
                        elapsedSec={playingTrackId === asset.musicPreset.id ? playProgress.elapsed : 0}
                        onTogglePlay={() => void handleToggleMusicPlay(asset.musicPreset!.id)}
                      />
                    ) : asset.category === 'animation' && asset.keyframePreset ? (
                      <KeyframeCurvePreview kf={asset.keyframePreset} />
                    ) : (
                      <MotionSpecimenPreview asset={asset} />
                    )}
                  </div>

                  {/* Clean Metadata & Prose (Zero-Pill) */}
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-sm font-semibold text-[#F5F6F8] leading-snug">
                        {asset.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(asset.id)}
                        aria-label={isSaved ? 'Remove bookmark' : 'Bookmark asset'}
                        className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                          isSaved ? 'text-amber-400' : 'text-[#6E778B] hover:text-white'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
                      </button>
                    </div>

                    <div className="text-[11px] text-[#8C95A8] font-mono-tabular">
                      {asset.subCategory} · {asset.meta}
                    </div>
                    <p className="text-xs text-[#A7B0C2] leading-relaxed line-clamp-2">
                      {asset.description}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      musicEngine.stopPreview();
                      setPlayingTrackId(null);
                      onAddToStudio(asset);
                    }}
                    className="flex-1 py-2 px-3 rounded-md bg-[#171C27] hover:bg-amber-500 text-[#E2E6EF] hover:text-[#090A0D] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {asset.category === 'vfx'
                        ? 'Apply Grade in Studio'
                        : asset.category === 'after-effects'
                          ? 'Add Effect Layer'
                          : asset.category === 'animation'
                            ? 'Apply Keyframe to Layer'
                            : asset.category === 'broll'
                              ? 'Add Cutaway'
                              : 'Add to Timeline'}
                    </span>
                  </button>

                  {asset.category === 'broll' && asset.brollPreset && onUseBrollAsBase && (
                    <button
                      type="button"
                      onClick={() => onUseBrollAsBase(asset.brollPreset!)}
                      title="Set as main canvas background footage"
                      aria-label={`Set ${asset.title} as base footage`}
                      className="h-8 px-2.5 rounded-md bg-[#171C27] hover:bg-[#232A3B] text-[#CBD2E0] hover:text-white flex items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer shrink-0"
                    >
                      <Film className="w-3.5 h-3.5 text-amber-400" />
                      <span>Base</span>
                    </button>
                  )}

                  {asset.category === 'music' && asset.musicPreset && (
                    <button
                      type="button"
                      onClick={() => void handleDownloadMusicWav(asset.musicPreset!)}
                      disabled={downloadingTrackId === asset.musicPreset.id}
                      title="Download 16-bit WAV (Copyright-Free)"
                      aria-label={`Download ${asset.title} as WAV`}
                      className="h-8 w-9 rounded-md bg-[#171C27] hover:bg-[#232A3B] text-[#CBD2E0] hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
                    >
                      {downloadingTrackId === asset.musicPreset.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
