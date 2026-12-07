import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetLibraryView } from './components/AssetLibraryView';
import { ExportModal } from './components/ExportModal';
import { LandingPageView } from './components/LandingPageView';
import { SfxDeckView } from './components/SfxDeckView';
import { StudioEditor } from './components/StudioEditor';
import { StyleBuilderView } from './components/StyleBuilderView';
import { TemplateLibraryView } from './components/TemplateLibraryView';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_VFX,
  FOOTAGE_PLATES,
  INITIAL_TIMELINE_CLIPS,
  LIBRARY_ASSETS,
} from './data/presets';
import {
  AspectRatioKey,
  BrollPreset,
  ClipTrackType,
  FootagePlate,
  LibraryAsset,
  StudioTab,
  StyleKit,
  TimelineClip,
  VfxSettings,
  VideoTemplate,
} from './types/studio';

const STORAGE_STYLES_KEY = 'kinocraft.customStyles.v1';
const STORAGE_FAVS_KEY = 'kinocraft.favorites.v1';
const STORAGE_SAVED_TPL_KEY = 'kinocraft.savedTemplates.v1';
const SEQUENCE_DURATION = 10.0;

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('home');
  const [aspectRatio, setAspectRatio] = useState<AspectRatioKey>('16:9');
  const [activePlate, setActivePlate] = useState<FootagePlate>(FOOTAGE_PLATES[0]);
  const [customVideoUrl, setCustomVideoUrl] = useState<string | null>(null);
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
  const [clips, setClips] = useState<TimelineClip[]>(INITIAL_TIMELINE_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(INITIAL_TIMELINE_CLIPS[0].id);
  const [vfx, setVfx] = useState<VfxSettings>(DEFAULT_VFX);
  const [activeStyleName, setActiveStyleName] = useState<string>('Kodak 2383 Cinema');
  const [currentTime, setCurrentTime] = useState<number>(1.8);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);

  const [customStyles, setCustomStyles] = useState<StyleKit[]>(() =>
    loadStoredJson<StyleKit[]>(STORAGE_STYLES_KEY, [])
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadStoredJson<string[]>(STORAGE_FAVS_KEY, ['mg-lower-third', 'cap-creator-pop', 'vfx-kodak-2383'])
  );
  const [savedTemplates, setSavedTemplates] = useState<string[]>(() =>
    loadStoredJson<string[]>(STORAGE_SAVED_TPL_KEY, ['tpl-001', 'tpl-051', 'tpl-101'])
  );

  const footageImgRef = useRef<HTMLImageElement | null>(null);
  const footageVideoRef = useRef<HTMLVideoElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_STYLES_KEY, JSON.stringify(customStyles));
    } catch {
      // Ignore storage quota errors
    }
  }, [customStyles]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_FAVS_KEY, JSON.stringify(favorites));
    } catch {
      // Ignore storage quota errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_SAVED_TPL_KEY, JSON.stringify(savedTemplates));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedTemplates]);

  const handleUpdateClip = useCallback((id: string, patch: Partial<TimelineClip>) => {
    setClips((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const handleDuplicateClip = useCallback(
    (id: string) => {
      setClips((prev) => {
        const target = prev.find((c) => c.id === id);
        if (!target) return prev;
        const copyId = `clip-${Date.now()}`;
        const nextStart = Math.min(
          Math.max(0, SEQUENCE_DURATION - target.duration),
          Number((target.start + 0.5).toFixed(2))
        );
        const cloned: TimelineClip = {
          ...target,
          id: copyId,
          name: `${target.name} Copy`,
          start: nextStart,
        };
        setSelectedClipId(copyId);
        return [...prev, cloned];
      });
      showToast('Layer duplicated on timeline');
    },
    [showToast]
  );

  const handleDeleteClip = useCallback(
    (id: string) => {
      setClips((prev) => prev.filter((c) => c.id !== id));
      setSelectedClipId((curr) => (curr === id ? null : curr));
      showToast('Layer removed from timeline');
    },
    [showToast]
  );

  const handleAddLibraryAsset = useCallback(
    (asset: LibraryAsset, atTime: number) => {
      if (asset.category === 'vfx' && asset.vfxPreset) {
        setVfx((prev) => ({ ...prev, ...asset.vfxPreset }));
        setActiveStyleName(asset.title);
        showToast(`Applied ${asset.title}`);
        return;
      }

      if (asset.category === 'animation' && asset.keyframePreset) {
        const kf = asset.keyframePreset;
        const targetClip =
          clips.find(
            (c) => c.id === selectedClipId && c.track !== 'sfx' && c.track !== 'music' && c.track !== 'broll'
          ) ?? clips.find((c) => c.track !== 'sfx' && c.track !== 'music' && c.track !== 'broll');

        if (targetClip) {
          setClips((prev) =>
            prev.map((c) =>
              c.id === targetClip.id
                ? { ...c, animation: kf.animationStyle, keyframePreset: kf }
                : c
            )
          );
          setSelectedClipId(targetClip.id);
          setCurrentTime(targetClip.start);
          showToast(`Applied "${kf.name}" keyframes to ${targetClip.name}`);
        } else {
          const id = `clip-${Date.now()}`;
          const start = Math.min(Math.max(0, SEQUENCE_DURATION - 3.6), Number(atTime.toFixed(2)));
          const newClip: TimelineClip = {
            id,
            track: 'text',
            name: kf.name,
            start,
            duration: 3.6,
            enabled: true,
            text: kf.name.toUpperCase(),
            subtext: `${kf.easingLabel.toUpperCase()} · ${kf.propertyTrack.toUpperCase()}`,
            fontFamily: "'Syne', sans-serif",
            fontSize: 64,
            fontWeight: 800,
            uppercase: true,
            color: '#FFFFFF',
            accentColor: '#F59E0B',
            bgColor: '#090A0D',
            bgOpacity: 0,
            shadowBlur: 20,
            animation: kf.animationStyle,
            keyframePreset: kf,
            x: 50,
            y: 48,
            scale: 1,
            opacity: 1,
          };
          setClips((prev) => [...prev, newClip]);
          setSelectedClipId(id);
          setCurrentTime(start);
          showToast(`Added animated layer with "${kf.name}" keyframes`);
        }
        return;
      }

      if (asset.category === 'sfx' && asset.sfxPreset) {
        const id = `sfx-${Date.now()}`;
        const start = Math.min(Math.max(0, SEQUENCE_DURATION - asset.duration), Number(atTime.toFixed(2)));
        const nextClip: TimelineClip = {
          id,
          track: 'sfx',
          name: asset.title,
          start,
          duration: Math.min(asset.duration, SEQUENCE_DURATION - start),
          enabled: true,
          sfxKind: asset.sfxPreset.kind,
          sfxPitch: asset.sfxPreset.pitch,
          sfxFilter: asset.sfxPreset.filter,
          sfxReverb: asset.sfxPreset.reverb,
          sfxVolume: asset.sfxPreset.volume,
        };
        setClips((prev) => [...prev, nextClip]);
        setSelectedClipId(id);
        showToast(`Added ${asset.title} to SFX track`);
        return;
      }

      if (asset.category === 'music' && asset.musicPreset) {
        const id = `music-${Date.now()}`;
        const nextClip: TimelineClip = {
          id,
          track: 'music',
          name: asset.title,
          start: 0,
          duration: SEQUENCE_DURATION,
          enabled: true,
          musicTrackId: asset.musicPreset.id,
          musicVolume: 0.65,
          musicFadeIn: 0.4,
          musicFadeOut: 0.8,
        };
        setClips((prev) => [...prev.filter((c) => c.track !== 'music'), nextClip]);
        setSelectedClipId(id);
        showToast(`Added "${asset.title}" to Music Bed track`);
        return;
      }

      if (asset.category === 'broll' && asset.brollPreset) {
        const b = asset.brollPreset;
        const id = `broll-${Date.now()}`;
        const dur = Math.min(b.duration, SEQUENCE_DURATION);
        const start = Math.min(Math.max(0, SEQUENCE_DURATION - dur), Number(atTime.toFixed(2)));
        const nextClip: TimelineClip = {
          id,
          track: 'broll',
          name: b.title,
          start,
          duration: dur,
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
        };
        setClips((prev) => [...prev, nextClip]);
        setSelectedClipId(id);
        setCurrentTime(start + Math.min(0.6, dur * 0.3));
        showToast(`Added B-roll cutaway "${b.title}" to timeline`);
        return;
      }

      if (asset.category === 'after-effects' && asset.clipTemplate) {
        const id = `ae-${Date.now()}`;
        const dur = Math.min(asset.clipTemplate.duration, SEQUENCE_DURATION);
        const start = Math.min(Math.max(0, SEQUENCE_DURATION - dur), Number(atTime.toFixed(2)));
        const nextClip: TimelineClip = {
          ...asset.clipTemplate,
          id,
          start,
          duration: dur,
          enabled: true,
        };
        setClips((prev) => [...prev, nextClip]);
        setSelectedClipId(id);
        setCurrentTime(start + Math.min(1.0, dur * 0.35));
        showToast(`Added After Effects layer "${asset.title}" to timeline`);
        return;
      }

      if (asset.clipTemplate) {
        const id = `clip-${Date.now()}`;
        const dur = Math.min(asset.clipTemplate.duration, SEQUENCE_DURATION);
        const start = Math.min(Math.max(0, SEQUENCE_DURATION - dur), Number(atTime.toFixed(2)));
        const nextClip: TimelineClip = {
          ...asset.clipTemplate,
          id,
          start,
          duration: dur,
          enabled: true,
        };
        setClips((prev) => [...prev, nextClip]);
        setSelectedClipId(id);
        showToast(`Added ${asset.title} to timeline`);
      }
    },
    [clips, selectedClipId, showToast]
  );

  const handleQuickAddTrack = useCallback(
    (track: ClipTrackType, atTime: number) => {
      const defaults: Record<ClipTrackType, string> = {
        motion: 'mg-lower-third',
        text: 'txt-kinetic-opener',
        caption: 'cap-creator-pop',
        sfx: 'sfx-lib-whoosh',
        music: 'bgm-tokyo-lofi',
        broll: 'broll-001',
      };
      const found = LIBRARY_ASSETS.find((a) => a.id === defaults[track]);
      if (found) {
        handleAddLibraryAsset(found, atTime);
      }
    },
    [handleAddLibraryAsset]
  );

  const handleApplyStyleKit = useCallback(
    (kit: StyleKit) => {
      setVfx({ ...kit.vfx });
      setActiveStyleName(kit.name);
      setClips((prev) =>
        prev.map((clip) => {
          if (clip.track === 'text' || clip.track === 'caption') {
            return {
              ...clip,
              fontFamily: kit.fontFamily,
              fontWeight: kit.fontWeight,
              uppercase: kit.uppercase,
              letterSpacing: kit.letterSpacing,
              color: kit.textColor,
              accentColor: kit.accentColor,
              bgColor: kit.bgColor,
              bgOpacity: clip.track === 'caption' ? kit.bgOpacity : 0,
              strokeWidth: kit.strokeWidth,
              animation: kit.animation,
              highlightWord: clip.track === 'caption' ? kit.highlightWord : clip.highlightWord,
            };
          }
          if (clip.track === 'motion') {
            return {
              ...clip,
              accentColor: kit.accentColor,
            };
          }
          return clip;
        })
      );
      setActiveTab('studio');
      showToast(`Applied "${kit.name}" style kit across timeline`);
    },
    [showToast]
  );

  const handleUploadMedia = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);
      if (file.type.startsWith('video/')) {
        if (customVideoUrl) URL.revokeObjectURL(customVideoUrl);
        if (customImageUrl) URL.revokeObjectURL(customImageUrl);
        setCustomImageUrl(null);
        setCustomVideoUrl(url);
        showToast(`Loaded video: ${file.name}`);
      } else if (file.type.startsWith('image/')) {
        if (customVideoUrl) URL.revokeObjectURL(customVideoUrl);
        if (customImageUrl) URL.revokeObjectURL(customImageUrl);
        setCustomVideoUrl(null);
        setCustomImageUrl(url);
        showToast(`Loaded image: ${file.name}`);
      }
    },
    [customImageUrl, customVideoUrl, showToast]
  );

  const handleSelectPlate = useCallback(
    (plate: FootagePlate) => {
      if (customVideoUrl) URL.revokeObjectURL(customVideoUrl);
      if (customImageUrl) URL.revokeObjectURL(customImageUrl);
      setCustomVideoUrl(null);
      setCustomImageUrl(null);
      setActivePlate(plate);
      showToast(`Switched footage to ${plate.name}`);
    },
    [customImageUrl, customVideoUrl, showToast]
  );

  const handleToggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const handleSaveCustomStyle = useCallback(
    (kit: StyleKit) => {
      setCustomStyles((prev) => [kit, ...prev]);
      showToast(`Saved "${kit.name}" to your Style Kits`);
    },
    [showToast]
  );

  const handleDeleteCustomStyle = useCallback(
    (id: string) => {
      setCustomStyles((prev) => prev.filter((k) => k.id !== id));
      showToast('Deleted custom style kit');
    },
    [showToast]
  );

  const handleToggleSaveTemplate = useCallback((id: string) => {
    setSavedTemplates((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const handleUseTemplate = useCallback(
    (tpl: VideoTemplate) => {
      const targetPlate = FOOTAGE_PLATES.find((p) => p.id === tpl.plateId) ?? FOOTAGE_PLATES[0];
      if (customVideoUrl) URL.revokeObjectURL(customVideoUrl);
      if (customImageUrl) URL.revokeObjectURL(customImageUrl);
      setCustomVideoUrl(null);
      setCustomImageUrl(null);
      setActivePlate(targetPlate);
      setAspectRatio(tpl.aspectRatio);
      setVfx({ ...tpl.vfx });
      setActiveStyleName(`${tpl.title} · ${tpl.designStyle}`);

      const freshClips = tpl.clips.map((c, idx) => ({
        ...c,
        id: `${tpl.id}-${Date.now()}-${idx}`,
      }));
      setClips(freshClips);
      setSelectedClipId(freshClips[0]?.id ?? null);
      setCurrentTime(1.5);
      setActiveTab('studio');
      showToast(`Loaded template "${tpl.title}" into Studio`);
    },
    [customImageUrl, customVideoUrl, showToast]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#090A0D] text-[#F5F6F8]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'home') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onOpenExport={() => setExportOpen(true)}
      />

      {activeTab === 'home' && (
        <LandingPageView
          onNavigate={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0 });
          }}
          onSelectTemplate={handleUseTemplate}
        />
      )}

      {activeTab === 'studio' && (
        <StudioEditor
          clips={clips}
          selectedClipId={selectedClipId}
          vfx={vfx}
          aspectRatio={aspectRatio}
          totalDuration={SEQUENCE_DURATION}
          activePlate={activePlate}
          customVideoUrl={customVideoUrl}
          customImageUrl={customImageUrl}
          activeStyleName={activeStyleName}
          customStyles={customStyles}
          onSelectClip={setSelectedClipId}
          onUpdateClip={handleUpdateClip}
          onDuplicateClip={handleDuplicateClip}
          onDeleteClip={handleDeleteClip}
          onAddLibraryAsset={handleAddLibraryAsset}
          onQuickAddTrack={handleQuickAddTrack}
          onUpdateVfx={(patch) => setVfx((prev) => ({ ...prev, ...patch }))}
          onResetVfx={() => {
            setVfx(DEFAULT_VFX);
            setActiveStyleName('Kodak 2383 Cinema');
          }}
          onChangeAspectRatio={setAspectRatio}
          onSelectPlate={handleSelectPlate}
          onUploadMedia={handleUploadMedia}
          onApplyStyleKit={handleApplyStyleKit}
          footageImgRef={footageImgRef}
          footageVideoRef={footageVideoRef}
          currentTime={currentTime}
          onChangeTime={setCurrentTime}
        />
      )}

      {activeTab === 'templates' && (
        <TemplateLibraryView
          savedTemplateIds={savedTemplates}
          onToggleSaveTemplate={handleToggleSaveTemplate}
          onUseTemplate={handleUseTemplate}
        />
      )}

      {activeTab === 'style-builder' && (
        <StyleBuilderView
          customStyles={customStyles}
          onSaveCustomStyle={handleSaveCustomStyle}
          onDeleteCustomStyle={handleDeleteCustomStyle}
          onApplyStyleKit={handleApplyStyleKit}
        />
      )}

      {activeTab === 'library' && (
        <AssetLibraryView
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          onAddToStudio={(asset) => {
            handleAddLibraryAsset(asset, currentTime);
            setActiveTab('studio');
          }}
          onUseBrollAsBase={(broll: BrollPreset) => {
            const motionMode: FootagePlate['motionMode'] =
              broll.zoomEnd < broll.zoomStart
                ? 'zoom-out'
                : broll.panXEnd > broll.panXStart
                  ? 'pan-right'
                  : broll.panXEnd < broll.panXStart
                    ? 'pan-left'
                    : 'zoom-in';
            handleSelectPlate({
              id: broll.id,
              name: broll.title,
              category: broll.subCategory,
              src: broll.src,
              fallbackGradient: 'linear-gradient(135deg, #090A0D 0%, #1E2430 60%, #451A03 100%)',
              motionMode,
              durationLabel: `${broll.duration.toFixed(1)}s · ${broll.fps}`,
            });
            setActiveTab('studio');
          }}
        />
      )}

      {activeTab === 'sfx' && (
        <SfxDeckView
          onAddSfxToStudio={(asset) => {
            handleAddLibraryAsset(asset, currentTime);
            setActiveTab('studio');
          }}
        />
      )}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        aspectRatio={aspectRatio}
        totalDuration={SEQUENCE_DURATION}
        currentTime={currentTime}
        clips={clips}
        vfx={vfx}
        footageImage={customVideoUrl ? null : footageImgRef.current}
        footageVideo={customVideoUrl ? footageVideoRef.current : null}
        plate={activePlate}
        customStyles={customStyles}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#161B25] border border-[#2C3548] text-xs font-medium text-[#F5F6F8] shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
