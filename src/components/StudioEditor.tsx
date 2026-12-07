import React, { useEffect, useRef, useState } from 'react';
import {
  Film,
  Grid,
  Layers,
  Pause,
  Play,
  Plus,
  Repeat,
  SkipBack,
  Sparkles,
  Subtitles,
  Type,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BACKGROUND_MUSIC_ASSETS } from '../data/backgroundMusicCatalog';
import { ASPECT_RATIOS, FOOTAGE_PLATES, LIBRARY_ASSETS, SFX_CATALOG } from '../data/presets';
import { formatTimecode, preloadBrollImage, renderStudioFrame } from '../engine/canvasRenderer';
import { ActiveMusicHandle, musicEngine } from '../engine/musicEngine';
import { sfxEngine } from '../engine/sfxEngine';
import {
  AspectRatioKey,
  ClipTrackType,
  FootagePlate,
  LibraryAsset,
  StyleKit,
  TimelineClip,
  VfxSettings,
} from '../types/studio';
import { InspectorPanel } from './InspectorPanel';
import { TimelinePanel } from './TimelinePanel';

type DrawerTab = 'motion' | 'text' | 'caption' | 'vfx' | 'sfx' | 'media';

interface StudioEditorProps {
  clips: TimelineClip[];
  selectedClipId: string | null;
  vfx: VfxSettings;
  aspectRatio: AspectRatioKey;
  totalDuration: number;
  activePlate: FootagePlate;
  customVideoUrl: string | null;
  customImageUrl: string | null;
  activeStyleName: string;
  customStyles: StyleKit[];
  onSelectClip: (id: string | null) => void;
  onUpdateClip: (id: string, patch: Partial<TimelineClip>) => void;
  onDuplicateClip: (id: string) => void;
  onDeleteClip: (id: string) => void;
  onAddLibraryAsset: (asset: LibraryAsset, atTime: number) => void;
  onQuickAddTrack: (track: ClipTrackType, atTime: number) => void;
  onUpdateVfx: (patch: Partial<VfxSettings>) => void;
  onResetVfx: () => void;
  onChangeAspectRatio: (ratio: AspectRatioKey) => void;
  onSelectPlate: (plate: FootagePlate) => void;
  onUploadMedia: (file: File) => void;
  onApplyStyleKit: (kit: StyleKit) => void;
  footageImgRef: React.RefObject<HTMLImageElement | null>;
  footageVideoRef: React.RefObject<HTMLVideoElement | null>;
  currentTime: number;
  onChangeTime: (t: number) => void;
}

const DRAWER_TABS: { id: DrawerTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'motion', label: 'Motion', icon: Layers },
  { id: 'text', label: 'Titles', icon: Type },
  { id: 'caption', label: 'Captions', icon: Subtitles },
  { id: 'vfx', label: 'VFX', icon: Sparkles },
  { id: 'sfx', label: 'Audio', icon: Volume2 },
  { id: 'media', label: 'Media', icon: Film },
];

export function StudioEditor({
  clips,
  selectedClipId,
  vfx,
  aspectRatio,
  totalDuration,
  activePlate,
  customVideoUrl,
  customImageUrl,
  activeStyleName,
  customStyles,
  onSelectClip,
  onUpdateClip,
  onDuplicateClip,
  onDeleteClip,
  onAddLibraryAsset,
  onQuickAddTrack,
  onUpdateVfx,
  onResetVfx,
  onChangeAspectRatio,
  onSelectPlate,
  onUploadMedia,
  onApplyStyleKit,
  footageImgRef,
  footageVideoRef,
  currentTime,
  onChangeTime,
}: StudioEditorProps) {
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('motion');
  const [audioDrawerSub, setAudioDrawerSub] = useState<'sfx' | 'music'>('music');
  const [drawerQuery, setDrawerQuery] = useState('');
  const [inspectorMode, setInspectorMode] = useState<'layer' | 'vfx'>('layer');
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(true);
  const [muted, setMuted] = useState(false);
  const [showGuides, setShowGuides] = useState(false);
  const [imgVersion, setImgVersion] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastFrameRef = useRef<number>(0);
  const timeRef = useRef<number>(currentTime);
  const triggeredSfxRef = useRef<Set<string>>(new Set());
  const activeMusicRef = useRef<Map<string, ActiveMusicHandle>>(new Map());

  const stopAllTimelineMusic = () => {
    activeMusicRef.current.forEach((handle) => handle.stop());
    activeMusicRef.current.clear();
  };

  useEffect(() => {
    return () => {
      stopAllTimelineMusic();
      musicEngine.stopPreview();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || muted) {
      stopAllTimelineMusic();
    }
  }, [isPlaying, muted]);

  useEffect(() => {
    timeRef.current = currentTime;
  }, [currentTime]);

  // Switch inspector automatically when user selects a clip
  useEffect(() => {
    if (selectedClipId) {
      setInspectorMode('layer');
    }
  }, [selectedClipId]);

  // Load plate or custom uploaded image into shared HTMLImageElement
  useEffect(() => {
    if (customVideoUrl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      footageImgRef.current = img;
      setImgVersion((v) => v + 1);
    };
    img.onerror = () => {
      footageImgRef.current = null;
      setImgVersion((v) => v + 1);
    };
    img.src = customImageUrl ?? activePlate.src;
  }, [activePlate.src, customImageUrl, customVideoUrl, footageImgRef]);

  // Preload any B-roll cutaway clip images so paused canvas refreshes immediately on load
  useEffect(() => {
    for (const clip of clips) {
      if (clip.track === 'broll' && clip.brollSrc) {
        preloadBrollImage(clip.brollSrc, () => setImgVersion((v) => v + 1));
      }
    }
  }, [clips]);

  // Sync HTMLVideoElement playback if user uploaded a video file
  useEffect(() => {
    const vid = footageVideoRef.current;
    if (!vid || !customVideoUrl) return;
    vid.muted = muted;
    if (isPlaying) {
      void vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, muted, customVideoUrl, footageVideoRef]);

  // Keyboard shortcut: Spacebar plays/pauses when not typing in an input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Main 60fps render & playback loop
  useEffect(() => {
    let rafId = 0;
    const dims = ASPECT_RATIOS[aspectRatio];

    const draw = (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      if (canvas.width !== dims.width || canvas.height !== dims.height) {
        canvas.width = dims.width;
        canvas.height = dims.height;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      renderStudioFrame({
        ctx,
        width: dims.width,
        height: dims.height,
        time: t,
        totalDuration,
        clips,
        vfx,
        footageImage: customVideoUrl ? null : footageImgRef.current,
        footageVideo: customVideoUrl ? footageVideoRef.current : null,
        plate: activePlate,
      });

      if (showGuides) {
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
        ctx.lineWidth = 1;
        ctx.setLineDash([6, 6]);
        // Rule of thirds + title safe box
        ctx.strokeRect(dims.width * 0.08, dims.height * 0.08, dims.width * 0.84, dims.height * 0.84);
        ctx.beginPath();
        ctx.moveTo(dims.width / 3, 0);
        ctx.lineTo(dims.width / 3, dims.height);
        ctx.moveTo((dims.width * 2) / 3, 0);
        ctx.lineTo((dims.width * 2) / 3, dims.height);
        ctx.moveTo(0, dims.height / 3);
        ctx.lineTo(dims.width, dims.height / 3);
        ctx.moveTo(0, (dims.height * 2) / 3);
        ctx.lineTo(dims.width, (dims.height * 2) / 3);
        ctx.stroke();
        ctx.restore();
      }
    };

    if (!isPlaying) {
      draw(timeRef.current);
      return;
    }

    lastFrameRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      const prevT = timeRef.current;
      let nextT = prevT + dt;

      if (nextT >= totalDuration) {
        if (loop) {
          nextT = 0;
          triggeredSfxRef.current.clear();
          stopAllTimelineMusic();
          if (footageVideoRef.current && customVideoUrl) {
            footageVideoRef.current.currentTime = 0;
          }
        } else {
          nextT = totalDuration;
          stopAllTimelineMusic();
          setIsPlaying(false);
        }
      }

      // Trigger SFX & synchronized Background Music clips
      if (!muted) {
        for (const clip of clips) {
          if (
            clip.track === 'sfx' &&
            clip.enabled &&
            clip.sfxKind &&
            !triggeredSfxRef.current.has(clip.id) &&
            nextT >= clip.start &&
            prevT <= clip.start + 0.12
          ) {
            triggeredSfxRef.current.add(clip.id);
            sfxEngine.playSfx({
              kind: clip.sfxKind,
              duration: clip.duration,
              pitch: clip.sfxPitch ?? 1,
              filterCutoff: clip.sfxFilter ?? 3500,
              reverbMix: clip.sfxReverb ?? 0.25,
              volume: clip.sfxVolume ?? 0.85,
            });
          }

          if (clip.track === 'music' && clip.musicTrackId) {
            const inside = clip.enabled && nextT >= clip.start && nextT < clip.start + clip.duration;
            const existing = activeMusicRef.current.get(clip.id);
            if (inside && !existing) {
              const offset = Math.max(0, nextT - clip.start);
              const remaining = Math.max(0.05, clip.start + clip.duration - nextT);
              const handle = musicEngine.startTimelineMusic({
                trackId: clip.musicTrackId,
                offsetSec: offset,
                durationSec: remaining,
                volume: clip.musicVolume ?? 0.65,
                fadeIn: clip.musicFadeIn ?? 0.4,
                fadeOut: clip.musicFadeOut ?? 0.8,
              });
              activeMusicRef.current.set(clip.id, handle);
            } else if (!inside && existing) {
              existing.stop();
              activeMusicRef.current.delete(clip.id);
            }
          }
        }
      }

      timeRef.current = nextT;
      onChangeTime(nextT);
      draw(nextT);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      stopAllTimelineMusic();
    };
  }, [
    isPlaying,
    loop,
    muted,
    aspectRatio,
    totalDuration,
    clips,
    vfx,
    activePlate,
    customVideoUrl,
    showGuides,
    imgVersion,
    footageImgRef,
    footageVideoRef,
    onChangeTime,
  ]);

  const handleSeek = (t: number) => {
    timeRef.current = t;
    triggeredSfxRef.current.clear();
    stopAllTimelineMusic();
    if (footageVideoRef.current && customVideoUrl && footageVideoRef.current.duration) {
      footageVideoRef.current.currentTime = Math.min(t, footageVideoRef.current.duration - 0.05);
    }
    onChangeTime(t);
  };

  const togglePlay = () => {
    musicEngine.stopPreview();
    if (!isPlaying && timeRef.current >= totalDuration - 0.05) {
      handleSeek(0);
    }
    triggeredSfxRef.current.clear();
    stopAllTimelineMusic();
    setIsPlaying((p) => !p);
  };

  const selectedClip = clips.find((c) => c.id === selectedClipId) ?? null;
  const drawerItems = LIBRARY_ASSETS.filter((a) => {
    if (a.category !== drawerTab) return false;
    if (drawerTab === 'motion' && drawerQuery.trim().length > 0) {
      const q = drawerQuery.toLowerCase();
      return `${a.title} ${a.subCategory} ${a.description}`.toLowerCase().includes(q);
    }
    return true;
  });
  const ratioMeta = ASPECT_RATIOS[aspectRatio];

  return (
    <div className="flex-1 flex flex-col min-h-[calc(100vh-3.5rem)]">
      {/* Hidden video element for local video upload playback */}
      {customVideoUrl && (
        <video
          ref={footageVideoRef}
          src={customVideoUrl}
          playsInline
          loop
          crossOrigin="anonymous"
          className="hidden"
        />
      )}

      {/* Main 3-column Workstation Row */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left Asset Insertion Rail */}
        <aside
          aria-label="Quick asset browser"
          className="w-full lg:w-[272px] xl:w-[292px] shrink-0 bg-[#0D0F14] border-b lg:border-b-0 lg:border-r border-[#1E232E] flex flex-col min-h-0"
        >
          {/* Category Tabs */}
          <div className="grid grid-cols-3 gap-1 p-2.5 border-b border-[#1A1F29]">
            {DRAWER_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = drawerTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDrawerTab(tab.id)}
                  className={`py-2 px-2 rounded-md text-xs font-medium flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1D222E] text-amber-400'
                      : 'text-[#8C95A8] hover:text-[#E2E6EF] hover:bg-[#141821]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Search filter for 100 Motion Graphics inside Studio drawer */}
          {drawerTab === 'motion' && (
            <div className="px-3 pt-2.5 pb-1">
              <input
                type="search"
                value={drawerQuery}
                onChange={(e) => setDrawerQuery(e.target.value)}
                placeholder={`Filter ${drawerItems.length} motion graphics...`}
                className="w-full bg-[#131720] border border-[#222836] focus:border-amber-500 rounded-md px-2.5 py-1.5 text-xs text-[#F5F6F8] placeholder:text-[#6E778B] outline-none"
              />
            </div>
          )}

          {/* Drawer List */}
          <div className="flex-1 overflow-y-auto studio-scroll p-3 space-y-2 max-h-64 lg:max-h-[calc(100vh-19rem)]">
            {drawerTab === 'media' ? (
              <div className="space-y-4">
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*,image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) onUploadMedia(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-2.5 px-3 rounded-md border border-dashed border-[#343C4F] hover:border-amber-500/70 bg-[#12161F] hover:bg-[#171C28] text-xs font-medium text-[#E2E6EF] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-amber-400" />
                    <span>Import Video or Image</span>
                  </button>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#8C95A8]">Cinema Stock Plates</p>
                  {FOOTAGE_PLATES.map((plate) => {
                    const selected = !customVideoUrl && !customImageUrl && activePlate.id === plate.id;
                    return (
                      <button
                        key={plate.id}
                        type="button"
                        onClick={() => onSelectPlate(plate)}
                        className={`w-full text-left rounded-md overflow-hidden border transition-colors cursor-pointer ${
                          selected
                            ? 'border-amber-500 bg-[#171B24]'
                            : 'border-[#202634] bg-[#12151D] hover:border-[#353E52]'
                        }`}
                      >
                        <div
                          className="h-20 w-full relative overflow-hidden"
                          style={{ background: plate.fallbackGradient }}
                        >
                          <img
                            src={plate.src}
                            alt={plate.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="px-2.5 py-2">
                          <div className="text-xs font-medium text-[#F5F6F8] truncate">{plate.name}</div>
                          <div className="text-[11px] text-[#8C95A8] mt-0.5">
                            {plate.category} · {plate.durationLabel}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {customStyles.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#1A1F29]">
                    <p className="text-xs font-medium text-[#8C95A8]">Your Saved Style Kits</p>
                    {customStyles.map((kit) => (
                      <button
                        key={kit.id}
                        type="button"
                        onClick={() => onApplyStyleKit(kit)}
                        className="w-full text-left p-2.5 rounded-md border border-[#202634] hover:border-amber-500/60 bg-[#12151D] transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[#F5F6F8]">{kit.name}</div>
                        <div className="text-[11px] text-[#8C95A8] mt-0.5">{kit.category} · Apply Kit</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : drawerTab === 'sfx' ? (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#141720] rounded-md">
                  <button
                    type="button"
                    onClick={() => setAudioDrawerSub('music')}
                    className={`py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      audioDrawerSub === 'music' ? 'bg-[#222836] text-amber-400' : 'text-[#8C95A8] hover:text-white'
                    }`}
                  >
                    Music ({BACKGROUND_MUSIC_ASSETS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudioDrawerSub('sfx')}
                    className={`py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                      audioDrawerSub === 'sfx' ? 'bg-[#222836] text-amber-400' : 'text-[#8C95A8] hover:text-white'
                    }`}
                  >
                    SFX ({SFX_CATALOG.length})
                  </button>
                </div>

                {audioDrawerSub === 'music' ? (
                  BACKGROUND_MUSIC_ASSETS.map((asset) => {
                    const track = asset.musicPreset!;
                    return (
                      <div
                        key={asset.id}
                        className="p-2.5 rounded-md bg-[#12151D] border border-[#1E2431] hover:border-[#323A4E] transition-colors space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#F5F6F8] truncate">{track.title}</div>
                            <div className="text-[11px] text-[#8C95A8] font-mono-tabular">
                              {track.bpm} BPM · {track.genre}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => void musicEngine.playPreview(track.id)}
                              aria-label={`Audition ${track.title}`}
                              className="w-7 h-7 rounded bg-[#1B202C] hover:bg-[#252C3D] text-[#D5DAE5] flex items-center justify-center cursor-pointer"
                            >
                              <Play className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                musicEngine.stopPreview();
                                onAddLibraryAsset(asset, 0);
                              }}
                              aria-label={`Add ${track.title} to timeline`}
                              className="w-7 h-7 rounded bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-[#090A0D] flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  SFX_CATALOG.map((sfx) => (
                    <div
                      key={sfx.kind}
                      className="p-2.5 rounded-md bg-[#12151D] border border-[#1E2431] hover:border-[#323A4E] transition-colors space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[#F5F6F8] truncate">{sfx.name}</div>
                          <div className="text-[11px] text-[#8C95A8]">
                            {sfx.category} · {sfx.duration.toFixed(2)}s
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              sfxEngine.playSfx({
                                kind: sfx.kind,
                                duration: sfx.duration,
                                pitch: sfx.defaultPitch,
                                filterCutoff: sfx.defaultFilter,
                                reverbMix: sfx.defaultReverb,
                                volume: sfx.defaultVolume,
                              })
                            }
                            aria-label={`Audition ${sfx.name}`}
                            className="w-7 h-7 rounded bg-[#1B202C] hover:bg-[#252C3D] text-[#D5DAE5] flex items-center justify-center cursor-pointer"
                          >
                            <Play className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onAddLibraryAsset(
                                {
                                  id: `sfx-${sfx.kind}`,
                                  title: sfx.name,
                                  category: 'sfx',
                                  subCategory: sfx.category,
                                  duration: sfx.duration,
                                  meta: `${sfx.duration}s`,
                                  description: sfx.description,
                                  sfxPreset: {
                                    kind: sfx.kind,
                                    pitch: sfx.defaultPitch,
                                    filter: sfx.defaultFilter,
                                    reverb: sfx.defaultReverb,
                                    volume: sfx.defaultVolume,
                                  },
                                },
                                currentTime
                              )
                            }
                            aria-label={`Add ${sfx.name} to timeline`}
                            className="w-7 h-7 rounded bg-amber-500/15 hover:bg-amber-500 text-amber-400 hover:text-[#090A0D] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {drawerItems.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      onAddLibraryAsset(asset, currentTime);
                      if (asset.category === 'vfx') setInspectorMode('vfx');
                    }}
                    className="w-full text-left p-3 rounded-md bg-[#12151D] border border-[#1E2431] hover:border-amber-500/60 hover:bg-[#161B26] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold text-[#F5F6F8] group-hover:text-amber-300 transition-colors">
                        {asset.title}
                      </div>
                      <Plus className="w-3.5 h-3.5 text-[#7F889C] group-hover:text-amber-400 shrink-0 mt-0.5" />
                    </div>
                    <p className="text-[11px] text-[#8C95A8] mt-1 line-clamp-2 leading-relaxed">
                      {asset.description}
                    </p>
                    <div className="text-[11px] text-[#6E778B] mt-2 font-mono-tabular">{asset.meta}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Center Live Compositor Viewport */}
        <main className="flex-1 min-w-0 bg-[#08090C] flex flex-col justify-between p-4 lg:p-5 gap-3">
          {/* Canvas Top Utility Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#9BA3B4]">
              <span className="font-medium text-[#E2E6EF]">
                {customVideoUrl ? 'Uploaded Video' : customImageUrl ? 'Uploaded Image' : activePlate.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeStyleName}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {ratioMeta.width}×{ratioMeta.height}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 p-0.5 bg-[#12151D] border border-[#1F2430] rounded-md">
                {(Object.keys(ASPECT_RATIOS) as AspectRatioKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeAspectRatio(key)}
                    className={`px-2.5 py-1 text-[11px] font-mono-tabular font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      aspectRatio === key
                        ? 'bg-[#232938] text-amber-400'
                        : 'text-[#8C95A8] hover:text-[#E2E6EF]'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowGuides((g) => !g)}
                title="Toggle safe-area & rule-of-thirds guides"
                aria-label="Toggle composition guides"
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  showGuides
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-400'
                    : 'bg-[#12151D] border-[#1F2430] text-[#8C95A8] hover:text-white'
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stage Frame */}
          <div className="flex-1 flex items-center justify-center min-h-[260px] lg:min-h-[340px]">
            <div
              className="relative max-w-full max-h-[54vh] flex items-center justify-center rounded-lg overflow-hidden border border-[#222836] bg-[#050608] shadow-2xl"
              style={{
                aspectRatio: `${ratioMeta.width} / ${ratioMeta.height}`,
                height: aspectRatio === '9:16' || aspectRatio === '4:5' ? '52vh' : 'auto',
                width: aspectRatio === '16:9' ? 'min(100%, 860px)' : 'auto',
              }}
            >
              <canvas ref={canvasRef} className="w-full h-full block object-contain" />
            </div>
          </div>

          {/* Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1 border-t border-[#161A23]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSeek(0)}
                aria-label="Jump to start"
                className="w-9 h-9 rounded-md bg-[#131720] hover:bg-[#1B202D] text-[#D5DAE5] flex items-center justify-center transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause playback' : 'Play sequence'}
                className="px-4 h-9 rounded-md bg-amber-500 hover:bg-amber-400 text-[#090A0D] text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isPlaying ? 'Pause' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => setLoop((l) => !l)}
                aria-label="Toggle loop playback"
                className={`w-9 h-9 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                  loop
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-400'
                    : 'bg-[#131720] border-[#202634] text-[#8C95A8] hover:text-white'
                }`}
              >
                <Repeat className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                className="w-9 h-9 rounded-md bg-[#131720] hover:bg-[#1B202D] text-[#D5DAE5] flex items-center justify-center transition-colors cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            <div className="font-mono-tabular text-sm text-[#F5F6F8] tracking-tight">
              <span>{formatTimecode(currentTime)}</span>
              <span className="text-[#5F687B] mx-1.5">/</span>
              <span className="text-[#8C95A8]">{formatTimecode(totalDuration)}</span>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#8C95A8]">
              <span>Space to play</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setInspectorMode('vfx')}
                className="text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
              >
                Color Grade
              </button>
            </div>
          </div>
        </main>

        {/* Right Context-Aware Inspector */}
        <InspectorPanel
          selectedClip={selectedClip}
          inspectorMode={inspectorMode}
          onChangeMode={setInspectorMode}
          vfx={vfx}
          totalDuration={totalDuration}
          onUpdateClip={onUpdateClip}
          onUpdateVfx={onUpdateVfx}
          onResetVfx={onResetVfx}
        />
      </div>

      {/* Multi-Track Bottom Timeline */}
      <TimelinePanel
        clips={clips}
        selectedClipId={selectedClipId}
        currentTime={currentTime}
        totalDuration={totalDuration}
        onSelectClip={onSelectClip}
        onSeek={handleSeek}
        onUpdateClip={onUpdateClip}
        onDuplicateClip={onDuplicateClip}
        onDeleteClip={onDeleteClip}
        onQuickAdd={(track) => onQuickAddTrack(track, currentTime)}
      />
    </div>
  );
}
