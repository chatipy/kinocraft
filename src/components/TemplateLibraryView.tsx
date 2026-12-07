import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Play,
  Search,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import { ASPECT_RATIOS, FOOTAGE_PLATES, LUT_PRESETS } from '../data/presets';
import {
  TEMPLATE_CATEGORIES,
  TEMPLATE_DESIGN_STYLES,
  TEMPLATE_LIBRARY,
} from '../data/templateLibraryCatalog';
import { renderStudioFrame } from '../engine/canvasRenderer';
import { sfxEngine } from '../engine/sfxEngine';
import {
  AspectRatioKey,
  TemplateCategory,
  TemplateDesignStyle,
  VideoTemplate,
} from '../types/studio';

interface TemplateLibraryViewProps {
  savedTemplateIds: string[];
  onToggleSaveTemplate: (id: string) => void;
  onUseTemplate: (template: VideoTemplate) => void;
}

const PAGE_SIZE = 24;
const ASPECT_OPTIONS: ('All' | AspectRatioKey)[] = ['All', '16:9', '9:16', '1:1', '4:5'];

function TemplatePreviewModal({
  template,
  onClose,
  onUseTemplate,
}: {
  template: VideoTemplate;
  onClose: () => void;
  onUseTemplate: (t: VideoTemplate) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(0);

  const plate = useMemo(
    () => FOOTAGE_PLATES.find((p) => p.id === template.plateId) ?? FOOTAGE_PLATES[0],
    [template.plateId]
  );
  const dims = ASPECT_RATIOS[template.aspectRatio];

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded((n) => n + 1);
    };
    img.src = plate.src;
  }, [plate.src]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();
    const previewLoop = 6.5;

    const tick = (now: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const t = ((now - start) / 1000) % previewLoop;
      renderStudioFrame({
        ctx,
        width: dims.width,
        height: dims.height,
        time: t,
        totalDuration: template.duration,
        clips: template.clips,
        vfx: template.vfx,
        footageImage: imgRef.current,
        footageVideo: null,
        plate,
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [template, dims.width, dims.height, plate, imgLoaded]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tpl-preview-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl rounded-xl bg-[#0E1117] border border-[#232937] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-3.5 border-b border-[#1D222E] flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 id="tpl-preview-title" className="font-display text-base sm:text-lg font-bold text-[#F5F6F8] truncate">
              {template.title}
            </h2>
            <p className="text-xs text-[#8C95A8] font-mono-tabular">
              #{String(template.index).padStart(3, '0')} · {template.category} · {template.designStyle} · {template.aspectRatio}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close template preview"
            className="w-8 h-8 rounded-md text-[#8C95A8] hover:text-white hover:bg-[#1B202C] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 bg-[#07090D] flex items-center justify-center overflow-hidden">
          <div
            className="rounded-lg overflow-hidden border border-[#222836] bg-black"
            style={{
              aspectRatio: `${dims.width} / ${dims.height}`,
              height: template.aspectRatio === '9:16' || template.aspectRatio === '4:5' ? '56vh' : 'auto',
              width: template.aspectRatio === '16:9' ? 'min(100%, 760px)' : 'auto',
              maxHeight: '56vh',
            }}
          >
            <canvas
              ref={canvasRef}
              width={dims.width}
              height={dims.height}
              className="w-full h-full block object-contain"
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-[#1D222E] flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5 text-xs text-[#9BA3B4] max-w-xl">
            <p className="text-[#D5DAE5]">{template.description}</p>
            <p className="font-mono-tabular text-[#8C95A8]">
              Includes Hero Title · {template.motionVariant} Motion Graphic · Synced Captions · {template.sfxKind} SFX · {LUT_PRESETS[template.vfx.lut].name}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                sfxEngine.playSfx({
                  kind: template.sfxKind,
                  duration: 1.0,
                  pitch: 1,
                  filterCutoff: 3400,
                  reverbMix: 0.3,
                  volume: 0.85,
                })
              }
              className="px-3.5 py-2 rounded-md border border-[#293142] bg-[#151923] hover:bg-[#1D2332] text-xs font-medium text-[#E2E6EF] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Audition SFX</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onUseTemplate(template);
                onClose();
              }}
              className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-[#090A0D] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Load into Studio</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TemplateLibraryView({
  savedTemplateIds,
  onToggleSaveTemplate,
  onUseTemplate,
}: TemplateLibraryViewProps) {
  const [category, setCategory] = useState<'All' | 'Saved' | TemplateCategory>('All');
  const [designStyle, setDesignStyle] = useState<'All' | TemplateDesignStyle>('All');
  const [aspectFilter, setAspectFilter] = useState<'All' | AspectRatioKey>('All');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [previewTemplate, setPreviewTemplate] = useState<VideoTemplate | null>(null);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      All: TEMPLATE_LIBRARY.length,
      Saved: savedTemplateIds.length,
    };
    for (const c of TEMPLATE_CATEGORIES) map[c] = 0;
    for (const t of TEMPLATE_LIBRARY) map[t.category] += 1;
    return map;
  }, [savedTemplateIds.length]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEMPLATE_LIBRARY.filter((t) => {
      if (category === 'Saved' && !savedTemplateIds.includes(t.id)) return false;
      if (category !== 'All' && category !== 'Saved' && t.category !== category) return false;
      if (designStyle !== 'All' && t.designStyle !== designStyle) return false;
      if (aspectFilter !== 'All' && t.aspectRatio !== aspectFilter) return false;
      if (q.length > 0) {
        const hay = `${t.title} ${t.category} ${t.designStyle} ${t.aspectRatio} ${t.headline} ${t.description} ${LUT_PRESETS[t.vfx.lut].name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [category, designStyle, aspectFilter, query, savedTemplateIds]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  useEffect(() => {
    setPage(1);
  }, [category, designStyle, aspectFilter, query]);

  const pageItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const plateMap = useMemo(() => {
    const m = new Map(FOOTAGE_PLATES.map((p) => [p.id, p]));
    return m;
  }, []);

  return (
    <div className="max-w-[1440px] mx-auto w-full px-5 lg:px-8 py-8 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-[#1C212C] pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-amber-400">Complete Project Blueprints</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6F8]">
            Template Library · 500 studio-ready video edits
          </h1>
          <p className="text-sm text-[#9BA3B4]">
            Browse 500 multi-track templates across 10 categories and 8 design aesthetics. Preview any edit live at 60fps or load its complete timeline, LUT color grade, motion graphics, captions, and SFX into Studio.
          </p>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#7D8699] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 500 templates, styles, LUTs..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#11141C] border border-[#232937] focus:border-amber-500 text-sm text-[#F5F6F8] placeholder:text-[#6E778B] outline-none"
          />
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="space-y-3">
        <div className="flex items-center gap-1 p-1 bg-[#11141C] border border-[#1E232E] rounded-lg overflow-x-auto">
          {(['All', ...TEMPLATE_CATEGORIES, 'Saved'] as const).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? 'bg-[#222836] text-[#F5F6F8]' : 'text-[#8C95A8] hover:text-[#E2E6EF]'
                }`}
              >
                {cat === 'All' ? `All Templates (${categoryCounts.All})` : `${cat} (${categoryCounts[cat] ?? 0})`}
              </button>
            );
          })}
        </div>

        {/* Design Style & Aspect Ratio Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-0.5">
            {(['All', ...TEMPLATE_DESIGN_STYLES] as const).map((style) => {
              const active = designStyle === style;
              return (
                <button
                  key={style}
                  type="button"
                  onClick={() => setDesignStyle(style)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                      : 'bg-[#0E1117] border-[#1F2430] text-[#8C95A8] hover:text-white'
                  }`}
                >
                  {style === 'All' ? 'All Design Styles' : style}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-0.5 p-0.5 bg-[#11141C] border border-[#1E232E] rounded-md">
              {ASPECT_OPTIONS.map((ar) => (
                <button
                  key={ar}
                  type="button"
                  onClick={() => setAspectFilter(ar)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono-tabular font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    aspectFilter === ar
                      ? 'bg-[#222836] text-amber-400'
                      : 'text-[#8C95A8] hover:text-white'
                  }`}
                >
                  {ar}
                </button>
              ))}
            </div>

            <span className="text-xs font-mono-tabular text-[#8C95A8] whitespace-nowrap">
              {filtered.length} matching
            </span>
          </div>
        </div>
      </div>

      {/* Templates Grid */}
      {pageItems.length === 0 ? (
        <div className="py-20 text-center border border-[#1C212C] rounded-xl bg-[#0D1016] space-y-3">
          <p className="text-sm font-medium text-[#E2E6EF]">No matching templates found</p>
          <p className="text-xs text-[#8C95A8]">
            Adjust your category, design style, aspect ratio, or search query to see templates.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setDesignStyle('All');
              setAspectFilter('All');
              setQuery('');
            }}
            className="px-4 py-2 rounded-md bg-[#1D222E] hover:bg-[#272E3E] text-xs font-medium text-white cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {pageItems.map((tpl) => {
              const plate = plateMap.get(tpl.plateId) ?? FOOTAGE_PLATES[0];
              const lut = LUT_PRESETS[tpl.vfx.lut];
              const isSaved = savedTemplateIds.includes(tpl.id);

              return (
                <article
                  key={tpl.id}
                  className="rounded-xl bg-[#0E1117] border border-[#1F2430] hover:border-[#364056] overflow-hidden flex flex-col justify-between transition-colors group"
                >
                  <div>
                    {/* Graded Visual Preview Frame */}
                    <div
                      className="h-44 relative overflow-hidden bg-[#06080C] border-b border-[#1A1F29]"
                      style={{ background: plate.fallbackGradient }}
                    >
                      <img
                        src={plate.src}
                        alt={tpl.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        style={{ filter: lut.cssFilter }}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />

                      {/* Measured contrast scrim */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/25" />

                      {/* Optional cinema letterbox preview */}
                      {tpl.vfx.letterbox >= 8 && (
                        <>
                          <div className="absolute top-0 inset-x-0 h-2.5 bg-black/95" />
                          <div className="absolute bottom-0 inset-x-0 h-2.5 bg-black/95" />
                        </>
                      )}

                      {/* Top index & aspect text (zero-pill) */}
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-mono-tabular text-white/85">
                        <span>#{String(tpl.index).padStart(3, '0')} · {tpl.aspectRatio}</span>
                        <button
                          type="button"
                          onClick={() => onToggleSaveTemplate(tpl.id)}
                          aria-label={isSaved ? 'Remove bookmark' : 'Bookmark template'}
                          className={`p-1 rounded transition-colors cursor-pointer ${
                            isSaved ? 'text-amber-400' : 'text-white/75 hover:text-white'
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                        </button>
                      </div>

                      {/* Styled Headline & Subheadline Specimen Overlay */}
                      <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 text-center pointer-events-none">
                        <div
                          style={{
                            fontFamily: tpl.fontFamily,
                            color: tpl.textColor,
                            textTransform: tpl.uppercase ? 'uppercase' : 'none',
                          }}
                          className="text-lg font-bold leading-tight drop-shadow-md truncate"
                        >
                          {tpl.headline}
                        </div>
                        <div
                          style={{ color: tpl.accentColor }}
                          className="text-[10px] font-mono-tabular mt-1 truncate"
                        >
                          {tpl.subheadline}
                        </div>
                      </div>

                      {/* Bottom Caption Hint */}
                      <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 text-[10px] text-white/80">
                        <span className="truncate">{tpl.captionLine}</span>
                      </div>
                    </div>

                    {/* Card Details */}
                    <div className="p-4 space-y-1.5">
                      <h2 className="text-sm font-semibold text-[#F5F6F8] leading-snug truncate">
                        {tpl.title}
                      </h2>
                      <div className="text-[11px] text-[#8C95A8] font-mono-tabular truncate">
                        {tpl.category} · {tpl.designStyle}
                      </div>
                      <p className="text-xs text-[#9BA3B4] leading-relaxed line-clamp-2">
                        {tpl.description}
                      </p>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="px-4 pb-4 pt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewTemplate(tpl)}
                      className="px-3 py-2 rounded-md bg-[#161B25] hover:bg-[#202736] text-xs font-medium text-[#E2E6EF] flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5 text-amber-400" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUseTemplate(tpl)}
                      className="flex-1 py-2 px-3 rounded-md bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-[#090A0D] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Use Template</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination Footer */}
          <div className="pt-4 border-t border-[#1A1F29] flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs font-mono-tabular text-[#8C95A8]">
              Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of{' '}
              {filtered.length} templates
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3 py-1.5 rounded-md border border-[#232937] bg-[#12161F] hover:bg-[#1B212E] disabled:opacity-40 text-xs font-medium text-[#E2E6EF] flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <span className="px-3 text-xs font-mono-tabular text-[#D5DAE5]">
                Page {safePage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => {
                  setPage((p) => Math.min(totalPages, p + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-3 py-1.5 rounded-md border border-[#232937] bg-[#12161F] hover:bg-[#1B212E] disabled:opacity-40 text-xs font-medium text-[#E2E6EF] flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </>
      )}

      {previewTemplate && (
        <TemplatePreviewModal
          template={previewTemplate}
          onClose={() => setPreviewTemplate(null)}
          onUseTemplate={onUseTemplate}
        />
      )}
    </div>
  );
}
