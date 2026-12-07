import React, { useMemo, useRef, useState } from 'react';
import { Copy, Eye, EyeOff, Film, Music, Plus, Trash2, Volume2 } from 'lucide-react';
import { formatTimecode } from '../engine/canvasRenderer';
import { musicEngine } from '../engine/musicEngine';
import { sfxEngine } from '../engine/sfxEngine';
import { ClipTrackType, TimelineClip } from '../types/studio';

interface TimelinePanelProps {
  clips: TimelineClip[];
  selectedClipId: string | null;
  currentTime: number;
  totalDuration: number;
  onSelectClip: (id: string | null) => void;
  onSeek: (time: number) => void;
  onUpdateClip: (id: string, patch: Partial<TimelineClip>) => void;
  onDuplicateClip: (id: string) => void;
  onDeleteClip: (id: string) => void;
  onQuickAdd: (track: ClipTrackType) => void;
}

const TRACK_META: { type: ClipTrackType; label: string; clipBg: string; clipBorder: string }[] = [
  { type: 'text', label: 'Titles', clipBg: 'bg-amber-500/20', clipBorder: 'border-amber-500/50' },
  { type: 'motion', label: 'Motion', clipBg: 'bg-sky-500/18', clipBorder: 'border-sky-500/45' },
  { type: 'caption', label: 'Captions', clipBg: 'bg-emerald-500/18', clipBorder: 'border-emerald-500/45' },
  { type: 'broll', label: 'B-Roll Cut', clipBg: 'bg-cyan-500/18', clipBorder: 'border-cyan-500/45' },
  { type: 'sfx', label: 'SFX Audio', clipBg: 'bg-rose-500/18', clipBorder: 'border-rose-500/45' },
  { type: 'music', label: 'Music Bed', clipBg: 'bg-violet-500/18', clipBorder: 'border-violet-500/45' },
];

export function TimelinePanel({
  clips,
  selectedClipId,
  currentTime,
  totalDuration,
  onSelectClip,
  onSeek,
  onUpdateClip,
  onDuplicateClip,
  onDeleteClip,
  onQuickAdd,
}: TimelinePanelProps) {
  const lanesRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState<{
    clipId: string;
    mode: 'move' | 'resize-end';
    originX: number;
    originStart: number;
    originDuration: number;
  } | null>(null);

  const rulerTicks = useMemo(() => {
    const count = Math.ceil(totalDuration) + 1;
    return Array.from({ length: count }, (_, i) => i);
  }, [totalDuration]);

  const seekFromClientX = (clientX: number) => {
    const rect = lanesRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(Number((ratio * totalDuration).toFixed(2)));
  };

  const handleRulerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    seekFromClientX(e.clientX);
  };

  const handleRulerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1) return;
    seekFromClientX(e.clientX);
  };

  const handleClipPointerDown = (
    e: React.PointerEvent,
    clip: TimelineClip,
    mode: 'move' | 'resize-end'
  ) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging({
      clipId: clip.id,
      mode,
      originX: e.clientX,
      originStart: clip.start,
      originDuration: clip.duration,
    });
  };

  const handleClipPointerMove = (e: React.PointerEvent) => {
    if (!dragging || !lanesRef.current) return;
    const width = lanesRef.current.getBoundingClientRect().width;
    if (width <= 0) return;
    const deltaSec = ((e.clientX - dragging.originX) / width) * totalDuration;

    if (dragging.mode === 'move') {
      const nextStart = Math.max(
        0,
        Math.min(totalDuration - dragging.originDuration, dragging.originStart + deltaSec)
      );
      onUpdateClip(dragging.clipId, { start: Number(nextStart.toFixed(2)) });
    } else {
      const maxDur = totalDuration - dragging.originStart;
      const nextDur = Math.max(0.2, Math.min(maxDur, dragging.originDuration + deltaSec));
      onUpdateClip(dragging.clipId, { duration: Number(nextDur.toFixed(2)) });
    }
  };

  const handleClipPointerUp = () => {
    setDragging(null);
  };

  const selectedClip = clips.find((c) => c.id === selectedClipId) ?? null;
  const playheadPct = totalDuration > 0 ? (currentTime / totalDuration) * 100 : 0;

  return (
    <section
      aria-label="Multi-track timeline"
      className="bg-[#0D0F14] border-t border-[#1E232E] flex flex-col select-none shrink-0"
    >
      {/* Timeline toolbar */}
      <div className="h-10 px-4 border-b border-[#1A1F29] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs text-[#9BA3B4]">
          <span className="font-semibold text-[#E2E6EF]">Timeline</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular text-[#D5DAE5]">
            {formatTimecode(currentTime)} / {formatTimecode(totalDuration)}
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">{clips.length} layers</span>
        </div>

        <div className="flex items-center gap-2">
          {selectedClip && (
            <>
              <button
                type="button"
                onClick={() => onUpdateClip(selectedClip.id, { enabled: !selectedClip.enabled })}
                className="px-2.5 py-1 text-xs font-medium text-[#CBD2E0] hover:text-white bg-[#171B24] hover:bg-[#1F2532] rounded transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                title="Toggle layer visibility"
              >
                {selectedClip.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{selectedClip.enabled ? 'Visible' : 'Hidden'}</span>
              </button>
              <button
                type="button"
                onClick={() => onDuplicateClip(selectedClip.id)}
                className="px-2.5 py-1 text-xs font-medium text-[#CBD2E0] hover:text-white bg-[#171B24] hover:bg-[#1F2532] rounded transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteClip(selectedClip.id)}
                className="px-2.5 py-1 text-xs font-medium text-rose-300 hover:text-rose-100 bg-rose-500/12 hover:bg-rose-500/22 rounded transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Ruler + Tracks */}
      <div className="flex">
        {/* Track Header Column */}
        <div className="w-28 sm:w-36 shrink-0 border-r border-[#1A1F29] bg-[#0B0D12]">
          <div className="h-7 border-b border-[#1A1F29] px-3 flex items-center text-[11px] font-mono-tabular text-[#6F788C]">
            30 FPS
          </div>
          {TRACK_META.map((track) => (
            <div
              key={track.type}
              className="h-11 px-3 border-b border-[#151922] flex items-center justify-between gap-2"
            >
              <span className="text-xs font-medium text-[#C5CCD9] truncate">{track.label}</span>
              <button
                type="button"
                onClick={() => onQuickAdd(track.type)}
                className="w-6 h-6 rounded flex items-center justify-center text-[#7E879A] hover:text-amber-400 hover:bg-[#181C26] transition-colors cursor-pointer shrink-0"
                title={`Add ${track.label} layer at playhead`}
                aria-label={`Add ${track.label} layer`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {/* Interactive Lanes */}
        <div ref={lanesRef} className="relative flex-1 min-w-0 overflow-hidden bg-[#0A0C10]">
          {/* Time Ruler */}
          <div
            onPointerDown={handleRulerPointerDown}
            onPointerMove={handleRulerPointerMove}
            className="h-7 border-b border-[#1A1F29] relative cursor-ew-resize bg-[#0E1117]"
          >
            {rulerTicks.map((sec) => {
              const leftPct = (sec / totalDuration) * 100;
              if (leftPct > 100) return null;
              return (
                <div
                  key={sec}
                  style={{ left: `${leftPct}%` }}
                  className="absolute top-0 bottom-0 flex flex-col justify-end pointer-events-none"
                >
                  <span className="text-[10px] font-mono-tabular text-[#6F788C] pl-1 leading-none mb-1">
                    {sec}s
                  </span>
                  <span className="w-px h-2 bg-[#2A3140]" />
                </div>
              );
            })}
          </div>

          {/* Track Rows */}
          {TRACK_META.map((track) => {
            const trackClips = clips.filter((c) => c.track === track.type);
            return (
              <div
                key={track.type}
                onPointerDown={(e) => {
                  if (e.target === e.currentTarget) {
                    seekFromClientX(e.clientX);
                  }
                }}
                className="h-11 border-b border-[#151922] relative"
              >
                {trackClips.map((clip) => {
                  const leftPct = (clip.start / totalDuration) * 100;
                  const widthPct = Math.max(2.5, (clip.duration / totalDuration) * 100);
                  const isSelected = clip.id === selectedClipId;
                  const peaks =
                    clip.track === 'sfx' && clip.sfxKind
                      ? sfxEngine.getWaveformPeaks(
                          {
                            kind: clip.sfxKind,
                            duration: clip.duration,
                            pitch: clip.sfxPitch,
                            filterCutoff: clip.sfxFilter,
                            reverbMix: clip.sfxReverb,
                          },
                          24
                        )
                      : clip.track === 'music' && clip.musicTrackId
                        ? musicEngine.getWaveformPeaks(clip.musicTrackId, 48)
                        : null;

                  return (
                    <div
                      key={clip.id}
                      onPointerDown={(e) => handleClipPointerDown(e, clip, 'move')}
                      onPointerMove={handleClipPointerMove}
                      onPointerUp={handleClipPointerUp}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                      className={`absolute top-1.5 bottom-1.5 rounded border px-2 flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing overflow-hidden transition-colors ${
                        track.clipBg
                      } ${
                        isSelected
                          ? 'border-amber-400 ring-1 ring-amber-400/50 text-white z-10'
                          : `${track.clipBorder} text-[#E2E6EF] hover:border-white/40`
                      } ${!clip.enabled ? 'opacity-40' : ''}`}
                    >
                      <div className="min-w-0 flex items-center gap-1.5 z-10">
                        {clip.track === 'broll' && <Film className="w-3 h-3 text-cyan-300 shrink-0" />}
                        {clip.track === 'sfx' && <Volume2 className="w-3 h-3 text-rose-300 shrink-0" />}
                        {clip.track === 'music' && <Music className="w-3 h-3 text-violet-300 shrink-0" />}
                        <span className="text-[11px] font-medium truncate">
                          {clip.track === 'caption' || clip.track === 'text'
                            ? clip.text || clip.name
                            : clip.name}
                        </span>
                      </div>

                      {peaks && (
                        <div
                          aria-hidden="true"
                          className="absolute inset-x-1 bottom-1 h-4 flex items-end gap-[2px] opacity-35 pointer-events-none"
                        >
                          {peaks.map((p, idx) => (
                            <span
                              key={idx}
                              style={{ height: `${Math.max(15, p * 100)}%` }}
                              className={`flex-1 rounded-t-[1px] ${
                                clip.track === 'music' ? 'bg-violet-300' : 'bg-rose-300'
                              }`}
                            />
                          ))}
                        </div>
                      )}

                      {/* Right edge duration resize handle */}
                      <div
                        onPointerDown={(e) => handleClipPointerDown(e, clip, 'resize-end')}
                        onPointerMove={handleClipPointerMove}
                        onPointerUp={handleClipPointerUp}
                        title="Drag to resize duration"
                        className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-amber-400/50 z-20"
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}

          {/* Playhead Needle */}
          <div
            style={{ left: `${playheadPct}%` }}
            className="absolute top-0 bottom-0 w-px bg-amber-500 pointer-events-none z-30"
          >
            <div className="w-2.5 h-2.5 -ml-[4.5px] bg-amber-500 rotate-45 -mt-1" />
          </div>
        </div>
      </div>
    </section>
  );
}
