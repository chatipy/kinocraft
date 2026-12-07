import { useEffect, useState } from 'react';
import { Download, Music, Pause, Play, RotateCcw, Sliders, Volume2 } from 'lucide-react';
import { BACKGROUND_MUSIC_TRACKS } from '../data/backgroundMusicCatalog';
import { DEFAULT_VFX, FONT_OPTIONS, LUT_PRESETS } from '../data/presets';
import { triggerBlobDownload } from '../engine/exportUtils';
import { musicEngine } from '../engine/musicEngine';
import { sfxEngine } from '../engine/sfxEngine';
import { AnimationStyle, BrollFrameStyle, LutPresetId, TimelineClip, VfxSettings } from '../types/studio';

interface InspectorPanelProps {
  selectedClip: TimelineClip | null;
  inspectorMode: 'layer' | 'vfx';
  onChangeMode: (mode: 'layer' | 'vfx') => void;
  vfx: VfxSettings;
  totalDuration: number;
  onUpdateClip: (id: string, patch: Partial<TimelineClip>) => void;
  onUpdateVfx: (patch: Partial<VfxSettings>) => void;
  onResetVfx: () => void;
}

const ANIMATION_OPTIONS: { value: AnimationStyle; label: string }[] = [
  { value: 'slide-mask', label: 'Slide Mask' },
  { value: 'pop-bounce', label: 'Pop Bounce' },
  { value: 'karaoke-word', label: 'Karaoke Word Box' },
  { value: 'fade-up', label: 'Clean Fade Up' },
  { value: 'glitch-in', label: 'RGB Glitch Slam' },
  { value: 'blur-reveal', label: 'Optical Blur Reveal' },
  { value: 'kinetic-scale', label: 'Kinetic Zoom' },
  { value: 'typewriter', label: 'Typewriter Mono' },
];

const ACCENT_SWATCHES = ['#F59E0B', '#FFFFFF', '#38BDF8', '#F43F5E', '#10B981', '#FDE047'];

function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (next: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#9BA3B4]">{label}</span>
        <span className="font-mono-tabular text-[#E2E6EF]">
          {step < 1 ? value.toFixed(2) : Math.round(value)}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider"
      />
    </div>
  );
}

export function InspectorPanel({
  selectedClip,
  inspectorMode,
  onChangeMode,
  vfx,
  totalDuration,
  onUpdateClip,
  onUpdateVfx,
  onResetVfx,
}: InspectorPanelProps) {
  const [auditioningMusic, setAuditioningMusic] = useState(false);

  useEffect(() => {
    setAuditioningMusic(false);
    musicEngine.stopPreview();
    return () => {
      musicEngine.stopPreview();
    };
  }, [selectedClip?.id]);

  const showVfx = inspectorMode === 'vfx' || !selectedClip;
  const activeMusicPreset =
    selectedClip?.track === 'music' && selectedClip.musicTrackId
      ? BACKGROUND_MUSIC_TRACKS.find((t) => t.id === selectedClip.musicTrackId) ?? null
      : null;

  return (
    <aside
      aria-label="Properties inspector"
      className="w-full lg:w-[310px] xl:w-[332px] shrink-0 bg-[#0D0F14] border-l border-[#1E232E] flex flex-col min-h-0"
    >
      {/* Inspector Mode Switch */}
      <div className="p-3 border-b border-[#1A1F29]">
        <div className="grid grid-cols-2 gap-1 p-1 bg-[#141720] rounded-lg">
          <button
            type="button"
            onClick={() => onChangeMode('layer')}
            className={`py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              !showVfx ? 'bg-[#222836] text-[#F5F6F8]' : 'text-[#8C95A8] hover:text-[#E2E6EF]'
            }`}
          >
            Layer Inspector
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('vfx')}
            className={`py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              showVfx ? 'bg-[#222836] text-[#F5F6F8]' : 'text-[#8C95A8] hover:text-[#E2E6EF]'
            }`}
          >
            VFX & Grade
          </button>
        </div>
      </div>

      {/* Scrollable Inspector Controls */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-6">
        {!showVfx && selectedClip ? (
          <>
            {/* Clip Header */}
            <div className="space-y-1">
              <p className="text-xs text-[#8C95A8]">
                {selectedClip.afterEffectKind
                  ? 'After Effects Adjustment Layer'
                  : selectedClip.track === 'text'
                    ? 'Text Title Layer'
                    : selectedClip.track === 'caption'
                      ? 'Animated Caption Layer'
                      : selectedClip.track === 'motion'
                        ? 'Motion Graphic Layer'
                        : selectedClip.track === 'broll'
                          ? 'Copyright-Free B-Roll Cutaway'
                          : selectedClip.track === 'music'
                            ? 'Copyright-Free Background Music'
                            : 'Synthesized SFX Clip'}
              </p>
              <input
                type="text"
                value={selectedClip.name}
                onChange={(e) => onUpdateClip(selectedClip.id, { name: e.target.value })}
                aria-label="Layer name"
                className="w-full bg-[#141821] border border-[#242A37] focus:border-amber-500 rounded-md px-3 py-1.5 text-sm font-medium text-[#F5F6F8] outline-none"
              />
            </div>

            {selectedClip.afterEffectKind ? (
              <div className="space-y-5">
                <div className="rounded-lg border border-[#222836] bg-[#121620] p-3 text-xs text-[#9BA3B4] font-mono-tabular">
                  Effect Engine · {selectedClip.afterEffectKind}
                </div>

                <div className="space-y-4">
                  <SliderField
                    label="Effect Intensity"
                    value={selectedClip.afterEffectIntensity ?? 75}
                    min={10}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { afterEffectIntensity: v })}
                  />
                  <SliderField
                    label="Animation Speed"
                    value={selectedClip.afterEffectSpeed ?? 1}
                    min={0.25}
                    max={3}
                    step={0.05}
                    unit="x"
                    onChange={(v) => onUpdateClip(selectedClip.id, { afterEffectSpeed: v })}
                  />
                  <SliderField
                    label="Layer Opacity"
                    value={Math.round((selectedClip.opacity ?? 1) * 100)}
                    min={10}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { opacity: v / 100 })}
                  />
                </div>

                <div className="space-y-2 pt-2 border-t border-[#1A1F29]">
                  <span className="block text-xs text-[#9BA3B4]">Primary Effect Color</span>
                  <div className="flex items-center gap-2">
                    {ACCENT_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        aria-label={`Set effect color ${swatch}`}
                        onClick={() => onUpdateClip(selectedClip.id, { accentColor: swatch, color: swatch })}
                        style={{ backgroundColor: swatch }}
                        className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                          (selectedClip.accentColor ?? '#F59E0B') === swatch
                            ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0D0F14] scale-110'
                            : 'hover:scale-105'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-4 pt-2 border-t border-[#1A1F29]">
                  <SliderField
                    label="Start Time"
                    value={selectedClip.start}
                    min={0}
                    max={Math.max(0, totalDuration - 0.5)}
                    step={0.1}
                    unit="s"
                    onChange={(v) => onUpdateClip(selectedClip.id, { start: v })}
                  />
                  <SliderField
                    label="Duration"
                    value={selectedClip.duration}
                    min={0.5}
                    max={Math.max(0.5, totalDuration - selectedClip.start)}
                    step={0.1}
                    unit="s"
                    onChange={(v) => onUpdateClip(selectedClip.id, { duration: v })}
                  />
                </div>
              </div>
            ) : selectedClip.track === 'broll' ? (
              <div className="space-y-5">
                {selectedClip.brollSrc && (
                  <div className="h-28 rounded-md overflow-hidden border border-[#242A37] bg-[#080A0F] relative">
                    <img
                      src={selectedClip.brollSrc}
                      alt={selectedClip.name}
                      referrerPolicy="no-referrer"
                      style={{ filter: selectedClip.brollFilter ?? 'none' }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2.5 text-[10px] font-mono-tabular text-white/90 bg-black/65 px-2 py-0.5 rounded">
                      {selectedClip.brollCameraMove ?? 'Cinema Cutaway'} · CC0 Free
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="block text-xs text-[#9BA3B4]">Cutaway Frame Layout</label>
                  <select
                    value={selectedClip.brollFrameStyle ?? 'full'}
                    onChange={(e) =>
                      onUpdateClip(selectedClip.id, { brollFrameStyle: e.target.value as BrollFrameStyle })
                    }
                    className="w-full bg-[#141821] border border-[#242A37] focus:border-amber-500 rounded-md px-2.5 py-2 text-xs text-[#F5F6F8] outline-none cursor-pointer"
                  >
                    <option value="full">Full-Frame Cutaway</option>
                    <option value="letterbox">2.39:1 Cinema Scope</option>
                    <option value="pip-corner">Picture-in-Picture Overlay</option>
                    <option value="split-left">Split-Screen Left (50%)</option>
                    <option value="split-right">Split-Screen Right (50%)</option>
                  </select>
                </div>

                <div className="space-y-4 pt-2 border-t border-[#1A1F29]">
                  <SliderField
                    label="Cutaway Opacity"
                    value={Math.round((selectedClip.opacity ?? 1) * 100)}
                    min={15}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { opacity: v / 100 })}
                  />
                  <SliderField
                    label="Cross-Dissolve Fade"
                    value={selectedClip.brollFadeDuration ?? 0.35}
                    min={0}
                    max={1.5}
                    step={0.05}
                    unit="s"
                    onChange={(v) => onUpdateClip(selectedClip.id, { brollFadeDuration: v })}
                  />
                  <SliderField
                    label="Camera Zoom Start"
                    value={Math.round((selectedClip.brollZoomStart ?? 1.08) * 100)}
                    min={100}
                    max={180}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { brollZoomStart: v / 100 })}
                  />
                  <SliderField
                    label="Camera Zoom End"
                    value={Math.round((selectedClip.brollZoomEnd ?? 1.24) * 100)}
                    min={100}
                    max={180}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { brollZoomEnd: v / 100 })}
                  />
                  {selectedClip.brollFrameStyle === 'pip-corner' && (
                    <>
                      <SliderField
                        label="PiP Horizontal X"
                        value={selectedClip.x ?? 77}
                        min={15}
                        max={85}
                        unit="%"
                        onChange={(v) => onUpdateClip(selectedClip.id, { x: v })}
                      />
                      <SliderField
                        label="PiP Vertical Y"
                        value={selectedClip.y ?? 26}
                        min={15}
                        max={85}
                        unit="%"
                        onChange={(v) => onUpdateClip(selectedClip.id, { y: v })}
                      />
                      <SliderField
                        label="PiP Scale"
                        value={Math.round((selectedClip.scale ?? 1) * 100)}
                        min={60}
                        max={140}
                        unit="%"
                        onChange={(v) => onUpdateClip(selectedClip.id, { scale: v / 100 })}
                      />
                    </>
                  )}
                </div>
              </div>
            ) : selectedClip.track === 'music' && selectedClip.musicTrackId ? (
              <div className="space-y-5">
                {activeMusicPreset && (
                  <div className="p-3 rounded-md bg-[#131720] border border-[#222836] space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5F6F8]">
                      <Music className="w-3.5 h-3.5 text-violet-400" />
                      <span>{activeMusicPreset.genre}</span>
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[#8C95A8]">
                      {activeMusicPreset.bpm} BPM · {activeMusicPreset.musicalKey} · {activeMusicPreset.mood}
                    </div>
                    <div className="text-[11px] text-emerald-400/90 pt-0.5">{activeMusicPreset.license}</div>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (auditioningMusic) {
                        musicEngine.stopPreview();
                        setAuditioningMusic(false);
                      } else if (selectedClip.musicTrackId) {
                        setAuditioningMusic(true);
                        void musicEngine.playPreview(selectedClip.musicTrackId, () => {
                          setAuditioningMusic(false);
                        });
                      }
                    }}
                    className="flex-1 py-2 px-3 rounded-md bg-amber-500 hover:bg-amber-400 text-[#090A0D] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {auditioningMusic ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{auditioningMusic ? 'Stop Preview' : 'Audition Track'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!selectedClip.musicTrackId) return;
                      void musicEngine.exportWavBlob(selectedClip.musicTrackId).then((blob) => {
                        const slug = selectedClip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
                        triggerBlobDownload(blob, `${slug}-copyright-free.wav`);
                      });
                    }}
                    title="Export 16-bit Stereo WAV"
                    aria-label="Download WAV"
                    className="h-9 px-3 rounded-md bg-[#171C27] hover:bg-[#232A3B] text-[#E2E6EF] flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>WAV</span>
                  </button>
                </div>

                <div className="space-y-4 pt-2 border-t border-[#1A1F29]">
                  <SliderField
                    label="Music Bed Volume"
                    value={Math.round((selectedClip.musicVolume ?? 0.65) * 100)}
                    min={5}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { musicVolume: v / 100 })}
                  />
                  <SliderField
                    label="Fade In"
                    value={selectedClip.musicFadeIn ?? 0.4}
                    min={0}
                    max={3}
                    step={0.1}
                    unit="s"
                    onChange={(v) => onUpdateClip(selectedClip.id, { musicFadeIn: v })}
                  />
                  <SliderField
                    label="Fade Out"
                    value={selectedClip.musicFadeOut ?? 0.8}
                    min={0}
                    max={3}
                    step={0.1}
                    unit="s"
                    onChange={(v) => onUpdateClip(selectedClip.id, { musicFadeOut: v })}
                  />
                </div>
              </div>
            ) : selectedClip.track === 'sfx' ? (
              <div className="space-y-5">
                <button
                  type="button"
                  onClick={() => {
                    if (selectedClip.sfxKind) {
                      sfxEngine.playSfx({
                        kind: selectedClip.sfxKind,
                        duration: selectedClip.duration,
                        pitch: selectedClip.sfxPitch ?? 1,
                        filterCutoff: selectedClip.sfxFilter ?? 3500,
                        reverbMix: selectedClip.sfxReverb ?? 0.25,
                        volume: selectedClip.sfxVolume ?? 0.85,
                      });
                    }
                  }}
                  className="w-full py-2 px-4 rounded-md bg-amber-500 hover:bg-amber-400 text-[#090A0D] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Audition Sound Effect</span>
                </button>

                <div className="space-y-4 pt-2 border-t border-[#1A1F29]">
                  <SliderField
                    label="Pitch Multiplier"
                    value={selectedClip.sfxPitch ?? 1}
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    unit="x"
                    onChange={(v) => onUpdateClip(selectedClip.id, { sfxPitch: v })}
                  />
                  <SliderField
                    label="Lowpass Filter"
                    value={selectedClip.sfxFilter ?? 3500}
                    min={250}
                    max={12000}
                    step={100}
                    unit=" Hz"
                    onChange={(v) => onUpdateClip(selectedClip.id, { sfxFilter: v })}
                  />
                  <SliderField
                    label="Room Reverb"
                    value={Math.round((selectedClip.sfxReverb ?? 0.25) * 100)}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { sfxReverb: v / 100 })}
                  />
                  <SliderField
                    label="Output Gain"
                    value={Math.round((selectedClip.sfxVolume ?? 0.85) * 100)}
                    min={10}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { sfxVolume: v / 100 })}
                  />
                </div>
              </div>
            ) : (
              <>
                {/* Content Inputs */}
                <div className="space-y-3 pt-1">
                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#9BA3B4]">Primary Text</label>
                    <textarea
                      rows={2}
                      value={selectedClip.text ?? ''}
                      onChange={(e) => onUpdateClip(selectedClip.id, { text: e.target.value })}
                      className="w-full bg-[#141821] border border-[#242A37] focus:border-amber-500 rounded-md px-3 py-2 text-sm text-[#F5F6F8] outline-none resize-none"
                    />
                  </div>
                  {(selectedClip.track === 'text' || selectedClip.track === 'motion') && (
                    <div className="space-y-1.5">
                      <label className="block text-xs text-[#9BA3B4]">Subtitle / Meta Line</label>
                      <input
                        type="text"
                        value={selectedClip.subtext ?? ''}
                        onChange={(e) => onUpdateClip(selectedClip.id, { subtext: e.target.value })}
                        placeholder="Optional secondary line"
                        className="w-full bg-[#141821] border border-[#242A37] focus:border-amber-500 rounded-md px-3 py-1.5 text-xs text-[#F5F6F8] outline-none"
                      />
                    </div>
                  )}
                </div>

                {/* Typography & Animation */}
                <div className="space-y-3.5 pt-4 border-t border-[#1A1F29]">
                  <p className="text-xs font-semibold text-[#D5DAE5]">Typography & Motion</p>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#9BA3B4]">Typeface</label>
                    <select
                      value={selectedClip.fontFamily ?? FONT_OPTIONS[0].value}
                      onChange={(e) => onUpdateClip(selectedClip.id, { fontFamily: e.target.value })}
                      className="w-full bg-[#141821] border border-[#242A37] focus:border-amber-500 rounded-md px-2.5 py-2 text-xs text-[#F5F6F8] outline-none cursor-pointer"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-[#9BA3B4]">Entrance Animation</label>
                    <select
                      value={selectedClip.animation ?? 'slide-mask'}
                      onChange={(e) =>
                        onUpdateClip(selectedClip.id, { animation: e.target.value as AnimationStyle })
                      }
                      className="w-full bg-[#141821] border border-[#242A37] focus:border-amber-500 rounded-md px-2.5 py-2 text-xs text-[#F5F6F8] outline-none cursor-pointer"
                    >
                      {ANIMATION_OPTIONS.map((a) => (
                        <option key={a.value} value={a.value}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedClip.keyframePreset && (
                    <div className="p-2.5 rounded-md bg-[#131720] border border-amber-500/35 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-amber-300 truncate">
                          {selectedClip.keyframePreset.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateClip(selectedClip.id, { keyframePreset: undefined })}
                          className="text-[11px] text-[#8C95A8] hover:text-white cursor-pointer shrink-0"
                        >
                          Clear
                        </button>
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#8C95A8]">
                        {selectedClip.keyframePreset.easingLabel} · cubic-bezier(
                        {selectedClip.keyframePreset.cubicBezier.join(', ')})
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onUpdateClip(selectedClip.id, { uppercase: !selectedClip.uppercase })}
                      className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                        selectedClip.uppercase
                          ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                          : 'bg-[#141821] border-[#242A37] text-[#9BA3B4] hover:text-white'
                      }`}
                    >
                      All Caps
                    </button>
                    {selectedClip.track === 'caption' && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateClip(selectedClip.id, { highlightWord: !selectedClip.highlightWord })
                        }
                        className={`flex-1 py-1.5 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                          selectedClip.highlightWord
                            ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                            : 'bg-[#141821] border-[#242A37] text-[#9BA3B4] hover:text-white'
                        }`}
                      >
                        Word Sync
                      </button>
                    )}
                  </div>

                  <SliderField
                    label="Font Size"
                    value={selectedClip.fontSize ?? 48}
                    min={14}
                    max={120}
                    unit="px"
                    onChange={(v) => onUpdateClip(selectedClip.id, { fontSize: v })}
                  />

                  <SliderField
                    label="Outline Stroke"
                    value={selectedClip.strokeWidth ?? 0}
                    min={0}
                    max={12}
                    unit="px"
                    onChange={(v) => onUpdateClip(selectedClip.id, { strokeWidth: v })}
                  />

                  <SliderField
                    label="Backdrop Opacity"
                    value={Math.round((selectedClip.bgOpacity ?? 0) * 100)}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { bgOpacity: v / 100 })}
                  />
                </div>

                {/* Color Palette */}
                <div className="space-y-3 pt-4 border-t border-[#1A1F29]">
                  <p className="text-xs font-semibold text-[#D5DAE5]">Color Palette</p>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center justify-between gap-2 bg-[#141821] border border-[#242A37] rounded-md px-2.5 py-1.5 text-xs text-[#9BA3B4] cursor-pointer">
                      <span>Ink</span>
                      <input
                        type="color"
                        value={selectedClip.color ?? '#FFFFFF'}
                        onChange={(e) => onUpdateClip(selectedClip.id, { color: e.target.value })}
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 bg-[#141821] border border-[#242A37] rounded-md px-2.5 py-1.5 text-xs text-[#9BA3B4] cursor-pointer">
                      <span>Accent</span>
                      <input
                        type="color"
                        value={selectedClip.accentColor ?? '#F59E0B'}
                        onChange={(e) => onUpdateClip(selectedClip.id, { accentColor: e.target.value })}
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateClip(selectedClip.id, { accentColor: hex })}
                        style={{ backgroundColor: hex }}
                        aria-label={`Set accent color ${hex}`}
                        className={`w-6 h-6 rounded-full cursor-pointer border-2 transition-transform hover:scale-110 ${
                          selectedClip.accentColor === hex ? 'border-white' : 'border-transparent'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Layout & Transform */}
                <div className="space-y-3.5 pt-4 border-t border-[#1A1F29]">
                  <p className="text-xs font-semibold text-[#D5DAE5]">Position & Transform</p>
                  <SliderField
                    label="Horizontal X"
                    value={selectedClip.x ?? 50}
                    min={0}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { x: v })}
                  />
                  <SliderField
                    label="Vertical Y"
                    value={selectedClip.y ?? 50}
                    min={5}
                    max={95}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { y: v })}
                  />
                  <SliderField
                    label="Scale"
                    value={Math.round((selectedClip.scale ?? 1) * 100)}
                    min={50}
                    max={180}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { scale: v / 100 })}
                  />
                  <SliderField
                    label="Opacity"
                    value={Math.round((selectedClip.opacity ?? 1) * 100)}
                    min={10}
                    max={100}
                    unit="%"
                    onChange={(v) => onUpdateClip(selectedClip.id, { opacity: v / 100 })}
                  />
                </div>
              </>
            )}

            {/* Shared Clip Timing */}
            <div className="space-y-3.5 pt-4 border-t border-[#1A1F29]">
              <p className="text-xs font-semibold text-[#D5DAE5]">Timeline Timing</p>
              <SliderField
                label="Start Time"
                value={selectedClip.start}
                min={0}
                max={Math.max(0.1, totalDuration - 0.2)}
                step={0.1}
                unit="s"
                onChange={(v) =>
                  onUpdateClip(selectedClip.id, {
                    start: Math.min(v, Math.max(0, totalDuration - selectedClip.duration)),
                  })
                }
              />
              <SliderField
                label="Duration"
                value={selectedClip.duration}
                min={0.2}
                max={Math.max(0.2, totalDuration - selectedClip.start)}
                step={0.1}
                unit="s"
                onChange={(v) => onUpdateClip(selectedClip.id, { duration: v })}
              />
            </div>
          </>
        ) : (
          /* Global VFX & Color Grade Controls */
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-semibold text-[#F5F6F8]">Color & Optical VFX</h2>
              </div>
              <button
                type="button"
                onClick={onResetVfx}
                className="text-xs text-[#9BA3B4] hover:text-amber-400 flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            {/* LUT Grid */}
            <div className="space-y-2">
              <p className="text-xs text-[#9BA3B4]">Film LUT Profile</p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(LUT_PRESETS) as LutPresetId[]).map((lutKey) => {
                  const preset = LUT_PRESETS[lutKey];
                  const active = vfx.lut === lutKey;
                  return (
                    <button
                      key={lutKey}
                      type="button"
                      onClick={() => onUpdateVfx({ ...DEFAULT_VFX, ...preset.defaults, lut: lutKey })}
                      className={`text-left px-2.5 py-2 rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500/15 border-amber-500/60 text-white'
                          : 'bg-[#131720] border-[#212734] text-[#B8C0D0] hover:border-[#374054]'
                      }`}
                    >
                      <div className="text-xs font-medium truncate">{preset.name}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Grading Sliders */}
            <div className="space-y-3.5 pt-4 border-t border-[#1A1F29]">
              <p className="text-xs font-semibold text-[#D5DAE5]">Primary Color Balance</p>
              <SliderField
                label="Exposure"
                value={vfx.exposure}
                min={-40}
                max={40}
                onChange={(v) => onUpdateVfx({ exposure: v })}
              />
              <SliderField
                label="Contrast"
                value={vfx.contrast}
                min={-40}
                max={60}
                onChange={(v) => onUpdateVfx({ contrast: v })}
              />
              <SliderField
                label="Saturation"
                value={vfx.saturation}
                min={-100}
                max={80}
                onChange={(v) => onUpdateVfx({ saturation: v })}
              />
              <SliderField
                label="Color Temperature"
                value={vfx.temperature}
                min={-50}
                max={50}
                onChange={(v) => onUpdateVfx({ temperature: v })}
              />
            </div>

            {/* Optical VFX Sliders */}
            <div className="space-y-3.5 pt-4 border-t border-[#1A1F29]">
              <p className="text-xs font-semibold text-[#D5DAE5]">Optical & Lens VFX</p>
              <SliderField
                label="35mm Film Grain"
                value={vfx.grain}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateVfx({ grain: v })}
              />
              <SliderField
                label="Halation Bloom"
                value={vfx.halation}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateVfx({ halation: v })}
              />
              <SliderField
                label="Chromatic Aberration"
                value={vfx.chromaticAberration}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateVfx({ chromaticAberration: v })}
              />
              <SliderField
                label="Analog Scanlines"
                value={vfx.scanlines}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateVfx({ scanlines: v })}
              />
              <SliderField
                label="Lens Vignette"
                value={vfx.vignette}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateVfx({ vignette: v })}
              />
              <SliderField
                label="Cinema Letterbox"
                value={vfx.letterbox}
                min={0}
                max={20}
                unit="%"
                onChange={(v) => onUpdateVfx({ letterbox: v })}
              />
              <SliderField
                label="Handheld Shake"
                value={vfx.cameraShake}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateVfx({ cameraShake: v })}
              />
              <SliderField
                label="Beat Zoom Pulse"
                value={vfx.zoomPulse}
                min={0}
                max={100}
                unit="%"
                onChange={(v) => onUpdateVfx({ zoomPulse: v })}
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
