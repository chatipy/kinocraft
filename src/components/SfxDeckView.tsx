import { useMemo, useState } from 'react';
import { Download, Play, Plus, RotateCcw, Volume2 } from 'lucide-react';
import { SFX_CATALOG, SfxCatalogItem } from '../data/presets';
import { triggerBlobDownload } from '../engine/exportUtils';
import { sfxEngine } from '../engine/sfxEngine';
import { LibraryAsset } from '../types/studio';

interface SfxDeckViewProps {
  onAddSfxToStudio: (asset: LibraryAsset) => void;
}

type SfxCategory = 'All' | SfxCatalogItem['category'];

const CATEGORIES: SfxCategory[] = ['All', 'Transitions', 'Impacts & Risers', 'UI & Creator', 'Texture'];

export function SfxDeckView({ onAddSfxToStudio }: SfxDeckViewProps) {
  const [category, setCategory] = useState<SfxCategory>('All');
  const [selected, setSelected] = useState<SfxCatalogItem>(SFX_CATALOG[0]);

  const [pitch, setPitch] = useState(selected.defaultPitch);
  const [filter, setFilter] = useState(selected.defaultFilter);
  const [reverb, setReverb] = useState(selected.defaultReverb);
  const [duration, setDuration] = useState(selected.duration);
  const [volume, setVolume] = useState(selected.defaultVolume);

  const selectSound = (item: SfxCatalogItem) => {
    setSelected(item);
    setPitch(item.defaultPitch);
    setFilter(item.defaultFilter);
    setReverb(item.defaultReverb);
    setDuration(item.duration);
    setVolume(item.defaultVolume);
    sfxEngine.playSfx({
      kind: item.kind,
      duration: item.duration,
      pitch: item.defaultPitch,
      filterCutoff: item.defaultFilter,
      reverbMix: item.defaultReverb,
      volume: item.defaultVolume,
    });
  };

  const filtered = useMemo(() => {
    if (category === 'All') return SFX_CATALOG;
    return SFX_CATALOG.filter((s) => s.category === category);
  }, [category]);

  const peaks = useMemo(
    () =>
      sfxEngine.getWaveformPeaks(
        {
          kind: selected.kind,
          duration,
          pitch,
          filterCutoff: filter,
          reverbMix: reverb,
          volume,
        },
        72
      ),
    [selected.kind, duration, pitch, filter, reverb, volume]
  );

  const auditionCurrent = () => {
    sfxEngine.playSfx({
      kind: selected.kind,
      duration,
      pitch,
      filterCutoff: filter,
      reverbMix: reverb,
      volume,
    });
  };

  const downloadWav = () => {
    const wavBlob = sfxEngine.exportWavBlob({
      kind: selected.kind,
      duration,
      pitch,
      filterCutoff: filter,
      reverbMix: reverb,
      volume,
    });
    triggerBlobDownload(wavBlob, `kinocraft-${selected.kind}-${pitch.toFixed(2)}x.wav`);
  };

  const addCurrentToTimeline = () => {
    onAddSfxToStudio({
      id: `sfx-custom-${selected.kind}-${Date.now()}`,
      title: selected.name,
      category: 'sfx',
      subCategory: selected.category,
      duration,
      meta: `${duration.toFixed(2)}s · Synthesized WAV`,
      description: selected.description,
      sfxPreset: {
        kind: selected.kind,
        pitch,
        filter,
        reverb,
        volume,
      },
    });
  };

  return (
    <div className="max-w-[1440px] mx-auto w-full px-5 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#1C212C] pb-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-amber-400">Broadcast SFX Synthesizer</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F6F8]">
            Sculpt, audition, and export royalty-free studio sound effects
          </h1>
          <p className="text-sm text-[#9BA3B4]">
            Every sound is synthesized locally in stereo 44.1kHz PCM audio. Shape pitch, lowpass filter, and room tail before dropping onto your timeline or downloading a 16-bit WAV.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={downloadWav}
            className="px-4 py-2 rounded-md border border-[#2A3244] bg-[#131720] hover:bg-[#1C2230] text-xs font-semibold text-[#F5F6F8] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download 16-bit WAV</span>
          </button>
          <button
            type="button"
            onClick={addCurrentToTimeline}
            className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-[#090A0D] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add to Timeline</span>
          </button>
        </div>
      </div>

      {/* Active Synthesizer Console */}
      <section className="rounded-xl bg-[#0E1117] border border-[#1F2430] p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#F5F6F8]">{selected.name}</h2>
              <p className="text-xs text-[#8C95A8] mt-0.5 font-mono-tabular">
                {selected.category} · {duration.toFixed(2)}s · 44.1 kHz Stereo PCM
              </p>
            </div>
            <button
              type="button"
              onClick={auditionCurrent}
              className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-[#090A0D] text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Audition Sound</span>
            </button>
          </div>

          {/* Real-time Waveform Visualizer */}
          <div
            onClick={auditionCurrent}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') auditionCurrent();
            }}
            aria-label="Click waveform to audition sound effect"
            className="h-36 rounded-lg bg-[#080A0F] border border-[#1D222E] px-4 py-5 flex items-center gap-[3px] cursor-pointer hover:border-amber-500/40 transition-colors"
          >
            {peaks.map((peak, i) => (
              <span
                key={i}
                style={{ height: `${Math.max(8, peak * 100)}%` }}
                className="flex-1 bg-amber-500/85 rounded-full transition-all duration-150"
              />
            ))}
          </div>

          <p className="text-xs text-[#9BA3B4] leading-relaxed">{selected.description}</p>
        </div>

        {/* DSP Shaping Controls */}
        <div className="lg:col-span-5 space-y-4 lg:border-l lg:border-[#1B202C] lg:pl-7">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#D5DAE5]">Sound Shaping</span>
            <button
              type="button"
              onClick={() => {
                setPitch(selected.defaultPitch);
                setFilter(selected.defaultFilter);
                setReverb(selected.defaultReverb);
                setDuration(selected.duration);
                setVolume(selected.defaultVolume);
              }}
              className="text-xs text-[#8C95A8] hover:text-amber-400 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Patch</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#9BA3B4]">Pitch / Speed</span>
              <span className="font-mono-tabular text-[#E2E6EF]">{pitch.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.05}
              value={pitch}
              onChange={(e) => setPitch(parseFloat(e.target.value))}
              className="studio-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#9BA3B4]">Lowpass Filter Cutoff</span>
              <span className="font-mono-tabular text-[#E2E6EF]">{Math.round(filter)} Hz</span>
            </div>
            <input
              type="range"
              min={250}
              max={12000}
              step={100}
              value={filter}
              onChange={(e) => setFilter(parseFloat(e.target.value))}
              className="studio-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#9BA3B4]">Room Reverb Tail</span>
              <span className="font-mono-tabular text-[#E2E6EF]">{Math.round(reverb * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(reverb * 100)}
              onChange={(e) => setReverb(parseFloat(e.target.value) / 100)}
              className="studio-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#9BA3B4]">Duration</span>
              <span className="font-mono-tabular text-[#E2E6EF]">{duration.toFixed(2)}s</span>
            </div>
            <input
              type="range"
              min={0.12}
              max={3.5}
              step={0.04}
              value={duration}
              onChange={(e) => setDuration(parseFloat(e.target.value))}
              className="studio-slider"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#9BA3B4]">Output Level</span>
              <span className="font-mono-tabular text-[#E2E6EF]">{Math.round(volume * 100)}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(e) => setVolume(parseFloat(e.target.value) / 100)}
              className="studio-slider"
            />
          </div>
        </div>
      </section>

      {/* Sound Catalog Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#11141C] border border-[#1E232E] rounded-lg overflow-x-auto">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  category === c ? 'bg-[#222836] text-[#F5F6F8]' : 'text-[#8C95A8] hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <span className="text-xs font-mono-tabular text-[#8C95A8]">{filtered.length} sound patches</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filtered.map((item) => {
            const active = selected.kind === item.kind;
            return (
              <button
                key={item.kind}
                type="button"
                onClick={() => selectSound(item)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-2 ${
                  active
                    ? 'bg-[#171C27] border-amber-500/70'
                    : 'bg-[#0E1117] border-[#1F2430] hover:border-[#353F54]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F5F6F8] truncate">{item.name}</span>
                  <Volume2 className={`w-4 h-4 shrink-0 ${active ? 'text-amber-400' : 'text-[#6F788C]'}`} />
                </div>
                <div className="text-xs text-[#8C95A8] font-mono-tabular">
                  {item.category} · {item.duration.toFixed(2)}s
                </div>
                <p className="text-xs text-[#9BA3B4] line-clamp-2 leading-relaxed">{item.description}</p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
