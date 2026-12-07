import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Plus, Trash2, Wand2 } from 'lucide-react';
import { DEFAULT_VFX, FONT_OPTIONS, FOOTAGE_PLATES, LUT_PRESETS, STYLE_KITS } from '../data/presets';
import { renderStudioFrame } from '../engine/canvasRenderer';
import { triggerBlobDownload } from '../engine/exportUtils';
import { AnimationStyle, LutPresetId, StyleKit, TimelineClip } from '../types/studio';

interface StyleBuilderViewProps {
  customStyles: StyleKit[];
  onSaveCustomStyle: (kit: StyleKit) => void;
  onDeleteCustomStyle: (id: string) => void;
  onApplyStyleKit: (kit: StyleKit) => void;
}

const ANIMATIONS: { value: AnimationStyle; label: string }[] = [
  { value: 'pop-bounce', label: 'Pop Bounce' },
  { value: 'karaoke-word', label: 'Karaoke Word Box' },
  { value: 'slide-mask', label: 'Slide Mask' },
  { value: 'blur-reveal', label: 'Optical Blur' },
  { value: 'glitch-in', label: 'Chromatic Glitch' },
  { value: 'fade-up', label: 'Clean Fade Up' },
  { value: 'typewriter', label: 'Typewriter Mono' },
  { value: 'kinetic-scale', label: 'Kinetic Zoom' },
];

export function StyleBuilderView({
  customStyles,
  onSaveCustomStyle,
  onDeleteCustomStyle,
  onApplyStyleKit,
}: StyleBuilderViewProps) {
  const allKits = useMemo(() => [...customStyles, ...STYLE_KITS], [customStyles]);
  const [draft, setDraft] = useState<StyleKit>({
    ...STYLE_KITS[0],
    id: 'draft',
    name: 'Custom Cinema Style',
  });
  const [sampleHeadline, setSampleHeadline] = useState('CRAFTED FOR CINEMA');
  const [sampleCaption, setSampleCaption] = useState('Consistent visual identity across every edit');
  const [plateIdx, setPlateIdx] = useState(0);
  const [savedNotice, setSavedNotice] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgTick, setImgTick] = useState(0);

  const activePlate = FOOTAGE_PLATES[plateIdx] ?? FOOTAGE_PLATES[0];

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImgTick((t) => t + 1);
    };
    img.src = activePlate.src;
  }, [activePlate.src]);

  // Continuous live looping canvas preview for the active style draft
  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const loopDur = 4.2;

    const previewClips: TimelineClip[] = [
      {
        id: 'preview-title',
        track: 'text',
        name: 'Preview Headline',
        start: 0.15,
        duration: 3.9,
        enabled: true,
        text: sampleHeadline,
        subtext: `${draft.category.toUpperCase()} · ${LUT_PRESETS[draft.vfx.lut].name.toUpperCase()}`,
        fontFamily: draft.fontFamily,
        fontSize: 64,
        fontWeight: draft.fontWeight,
        uppercase: draft.uppercase,
        letterSpacing: draft.letterSpacing,
        color: draft.textColor,
        accentColor: draft.accentColor,
        bgColor: draft.bgColor,
        bgOpacity: 0,
        strokeWidth: draft.strokeWidth,
        strokeColor: '#090A0D',
        shadowBlur: 18,
        animation: draft.animation,
        x: 50,
        y: 38,
        scale: 1,
        opacity: 1,
      },
      {
        id: 'preview-caption',
        track: 'caption',
        name: 'Preview Caption',
        start: 0.45,
        duration: 3.6,
        enabled: true,
        text: sampleCaption,
        fontFamily: draft.fontFamily,
        fontSize: 42,
        fontWeight: draft.fontWeight,
        uppercase: draft.uppercase,
        letterSpacing: draft.letterSpacing,
        color: draft.textColor,
        accentColor: draft.accentColor,
        bgColor: draft.bgColor,
        bgOpacity: draft.bgOpacity,
        strokeWidth: draft.strokeWidth,
        strokeColor: '#090A0D',
        shadowBlur: 12,
        animation: draft.animation,
        highlightWord: draft.highlightWord,
        x: 50,
        y: 78,
        scale: 1,
        opacity: 1,
      },
    ];

    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const t = ((now - start) / 1000) % loopDur;
      renderStudioFrame({
        ctx,
        width: 960,
        height: 540,
        time: t,
        totalDuration: loopDur,
        clips: previewClips,
        vfx: draft.vfx,
        footageImage: imgRef.current,
        footageVideo: null,
        plate: activePlate,
      });

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [draft, sampleHeadline, sampleCaption, activePlate, imgTick]);

  const handleSave = () => {
    const cleanName = draft.name.trim() || 'Untitled Style Kit';
    const kit: StyleKit = {
      ...draft,
      id: `custom-${Date.now()}`,
      name: cleanName,
      isCustom: true,
    };
    onSaveCustomStyle(kit);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleExportKitJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    triggerBlobDownload(blob, `${draft.name.toLowerCase().replace(/\s+/g, '-')}-style-kit.json`);
  };

  return (
    <div className="max-w-[1440px] mx-auto w-full px-5 lg:px-8 py-8 space-y-10">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1C212C] pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-amber-400">Style System Workbench</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6F8]">
            Build reusable motion, caption, and color style kits
          </h1>
          <p className="text-sm text-[#9BA3B4]">
            Design typography rules, entrance easing, caption highlights, and 35mm LUT color grades together, then apply the complete visual language to your timeline in one click.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportKitJson}
            className="px-3.5 py-2 rounded-md border border-[#283040] bg-[#131720] hover:bg-[#1A202D] text-xs font-medium text-[#E2E6EF] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="px-4 py-2 rounded-md bg-[#1F2534] hover:bg-[#2A3246] text-xs font-semibold text-[#F5F6F8] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{savedNotice ? 'Saved to Library' : 'Save Style Kit'}</span>
          </button>
          <button
            type="button"
            onClick={() => onApplyStyleKit(draft)}
            className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-[#090A0D] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>Apply to Studio</span>
          </button>
        </div>
      </div>

      {/* Live Preview + Controls Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Real-time Looping Preview Stage */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl overflow-hidden border border-[#222836] bg-[#050608]">
            <canvas ref={canvasRef} width={960} height={540} className="w-full h-auto block aspect-video" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#9BA3B4]">
              <span>Live 4.2s motion loop</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span>{LUT_PRESETS[draft.vfx.lut].name}</span>
              <span aria-hidden="true" className="mx-2">·</span>
              <span className="font-mono-tabular">Grain {draft.vfx.grain}%</span>
            </div>

            <div className="flex items-center gap-1.5">
              {FOOTAGE_PLATES.map((p, idx) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlateIdx(idx)}
                  className={`px-2.5 py-1 rounded text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    plateIdx === idx
                      ? 'bg-[#222836] text-amber-400 font-medium'
                      : 'text-[#8C95A8] hover:text-white bg-[#12151D]'
                  }`}
                >
                  {p.name.split(' ')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* Sample preview copy inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs text-[#9BA3B4]">Test Title Copy</label>
              <input
                type="text"
                value={sampleHeadline}
                onChange={(e) => setSampleHeadline(e.target.value)}
                className="w-full bg-[#11141C] border border-[#232937] focus:border-amber-500 rounded-md px-3 py-2 text-xs text-[#F5F6F8] outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#9BA3B4]">Test Caption Copy</label>
              <input
                type="text"
                value={sampleCaption}
                onChange={(e) => setSampleCaption(e.target.value)}
                className="w-full bg-[#11141C] border border-[#232937] focus:border-amber-500 rounded-md px-3 py-2 text-xs text-[#F5F6F8] outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right: Style DNA Controls */}
        <div className="lg:col-span-5 bg-[#0E1117] border border-[#1E232E] rounded-xl p-5 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs text-[#9BA3B4]">Style Kit Name</label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                className="w-full bg-[#141821] border border-[#242B39] focus:border-amber-500 rounded-md px-3 py-2 text-sm text-[#F5F6F8] outline-none"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs text-[#9BA3B4]">Category</label>
              <input
                type="text"
                value={draft.category}
                onChange={(e) => setDraft((d) => ({ ...d, category: e.target.value }))}
                className="w-full bg-[#141821] border border-[#242B39] focus:border-amber-500 rounded-md px-3 py-2 text-sm text-[#F5F6F8] outline-none"
              />
            </div>
          </div>

          <div className="space-y-3.5 pt-4 border-t border-[#1B202B]">
            <h2 className="text-xs font-semibold text-[#D5DAE5]">Typography & Animation Behavior</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-[#9BA3B4]">Display & Caption Font</label>
                <select
                  value={draft.fontFamily}
                  onChange={(e) => setDraft((d) => ({ ...d, fontFamily: e.target.value }))}
                  className="w-full bg-[#141821] border border-[#242B39] rounded-md px-2.5 py-2 text-xs text-[#F5F6F8] outline-none cursor-pointer"
                >
                  {FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-[#9BA3B4]">Motion Preset</label>
                <select
                  value={draft.animation}
                  onChange={(e) => setDraft((d) => ({ ...d, animation: e.target.value as AnimationStyle }))}
                  className="w-full bg-[#141821] border border-[#242B39] rounded-md px-2.5 py-2 text-xs text-[#F5F6F8] outline-none cursor-pointer"
                >
                  {ANIMATIONS.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <label className="flex items-center justify-between bg-[#141821] border border-[#242B39] rounded-md px-2.5 py-1.5 text-xs text-[#9BA3B4] cursor-pointer">
                <span>Ink</span>
                <input
                  type="color"
                  value={draft.textColor}
                  onChange={(e) => setDraft((d) => ({ ...d, textColor: e.target.value }))}
                  className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between bg-[#141821] border border-[#242B39] rounded-md px-2.5 py-1.5 text-xs text-[#9BA3B4] cursor-pointer">
                <span>Accent</span>
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft((d) => ({ ...d, accentColor: e.target.value }))}
                  className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between bg-[#141821] border border-[#242B39] rounded-md px-2.5 py-1.5 text-xs text-[#9BA3B4] cursor-pointer">
                <span>Strip</span>
                <input
                  type="color"
                  value={draft.bgColor}
                  onChange={(e) => setDraft((d) => ({ ...d, bgColor: e.target.value }))}
                  className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, uppercase: !d.uppercase }))}
                className={`flex-1 py-1.5 rounded-md border text-xs font-medium cursor-pointer transition-colors ${
                  draft.uppercase
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                    : 'bg-[#141821] border-[#242B39] text-[#9BA3B4]'
                }`}
              >
                Uppercase Lock
              </button>
              <button
                type="button"
                onClick={() => setDraft((d) => ({ ...d, highlightWord: !d.highlightWord }))}
                className={`flex-1 py-1.5 rounded-md border text-xs font-medium cursor-pointer transition-colors ${
                  draft.highlightWord
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                    : 'bg-[#141821] border-[#242B39] text-[#9BA3B4]'
                }`}
              >
                Active Word Sync
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9BA3B4]">Stroke</span>
                  <span className="font-mono-tabular">{draft.strokeWidth}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  value={draft.strokeWidth}
                  onChange={(e) => setDraft((d) => ({ ...d, strokeWidth: Number(e.target.value) }))}
                  className="studio-slider"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9BA3B4]">Caption Backdrop</span>
                  <span className="font-mono-tabular">{Math.round(draft.bgOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(draft.bgOpacity * 100)}
                  onChange={(e) => setDraft((d) => ({ ...d, bgOpacity: Number(e.target.value) / 100 }))}
                  className="studio-slider"
                />
              </div>
            </div>
          </div>

          {/* Look & VFX Recipe */}
          <div className="space-y-3.5 pt-4 border-t border-[#1B202B]">
            <h2 className="text-xs font-semibold text-[#D5DAE5]">Color Science & Optical Finish</h2>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(LUT_PRESETS) as LutPresetId[]).map((lutKey) => (
                <button
                  key={lutKey}
                  type="button"
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      vfx: { ...DEFAULT_VFX, ...LUT_PRESETS[lutKey].defaults, lut: lutKey },
                    }))
                  }
                  className={`px-2.5 py-1.5 text-left rounded-md border text-xs transition-colors cursor-pointer truncate ${
                    draft.vfx.lut === lutKey
                      ? 'bg-amber-500/15 border-amber-500/50 text-white font-medium'
                      : 'bg-[#141821] border-[#212734] text-[#9BA3B4] hover:text-white'
                  }`}
                >
                  {LUT_PRESETS[lutKey].name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9BA3B4]">Film Grain</span>
                  <span className="font-mono-tabular">{draft.vfx.grain}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={draft.vfx.grain}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, vfx: { ...d.vfx, grain: Number(e.target.value) } }))
                  }
                  className="studio-slider"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9BA3B4]">Halation</span>
                  <span className="font-mono-tabular">{draft.vfx.halation}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={draft.vfx.halation}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, vfx: { ...d.vfx, halation: Number(e.target.value) } }))
                  }
                  className="studio-slider"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9BA3B4]">Letterbox</span>
                  <span className="font-mono-tabular">{draft.vfx.letterbox}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={18}
                  value={draft.vfx.letterbox}
                  onChange={(e) =>
                    setDraft((d) => ({ ...d, vfx: { ...d.vfx, letterbox: Number(e.target.value) } }))
                  }
                  className="studio-slider"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#9BA3B4]">Chromatic Split</span>
                  <span className="font-mono-tabular">{draft.vfx.chromaticAberration}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={draft.vfx.chromaticAberration}
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      vfx: { ...d.vfx, chromaticAberration: Number(e.target.value) },
                    }))
                  }
                  className="studio-slider"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Curated & Custom Style Kits Grid */}
      <section className="space-y-4 pt-4 border-t border-[#1A1F29]">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F5F6F8]">Style Kits</h2>
            <p className="text-xs text-[#8C95A8] mt-0.5">
              Load any starter kit into the builder or apply it directly to your timeline.
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-[#8C95A8]">{allKits.length} kits available</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {allKits.map((kit) => (
            <div
              key={kit.id}
              className="rounded-xl bg-[#0F1218] border border-[#1F2430] hover:border-[#343D52] p-5 flex flex-col justify-between gap-4 transition-colors"
            >
              <div className="space-y-3">
                {/* Typographic Specimen Swatch */}
                <div
                  className="h-24 rounded-lg border border-[#1E232E] px-4 flex flex-col items-center justify-center text-center overflow-hidden"
                  style={{
                    background: `radial-gradient(circle at 20% 20%, ${kit.accentColor}22, #090A0D 75%)`,
                  }}
                >
                  <span
                    style={{
                      fontFamily: kit.fontFamily,
                      color: kit.textColor,
                      textTransform: kit.uppercase ? 'uppercase' : 'none',
                      letterSpacing: `${kit.letterSpacing * 0.5}px`,
                    }}
                    className="text-xl font-bold leading-tight truncate max-w-full"
                  >
                    {kit.name}
                  </span>
                  <span
                    style={{ color: kit.accentColor }}
                    className="text-[11px] font-mono-tabular mt-1"
                  >
                    {LUT_PRESETS[kit.vfx.lut].name} · {kit.animation}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#F5F6F8]">{kit.name}</h3>
                    {kit.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomStyle(kit.id)}
                        aria-label={`Delete ${kit.name}`}
                        className="text-[#7D8699] hover:text-rose-400 cursor-pointer p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#8C95A8] mt-0.5">
                    {kit.category} {kit.isCustom ? '· Custom Saved' : '· Studio Preset'}
                  </p>
                  <p className="text-xs text-[#A7B0C2] mt-2 leading-relaxed">{kit.description}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#1A1F29]">
                <button
                  type="button"
                  onClick={() => setDraft({ ...kit })}
                  className="flex-1 py-2 px-3 rounded-md bg-[#161A24] hover:bg-[#1F2534] text-xs font-medium text-[#E2E6EF] transition-colors cursor-pointer"
                >
                  Customize
                </button>
                <button
                  type="button"
                  onClick={() => onApplyStyleKit(kit)}
                  className="flex-1 py-2 px-3 rounded-md bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-[#090A0D] text-xs font-semibold transition-colors cursor-pointer"
                >
                  Apply to Studio
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
