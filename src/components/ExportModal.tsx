import { useState } from 'react';
import { Check, Download, FileCode, Film, Image as ImageIcon, Subtitles, X } from 'lucide-react';
import { ASPECT_RATIOS } from '../data/presets';
import {
  exportCanvasPng,
  exportProjectJson,
  generateSrtContent,
  renderTimelineToWebM,
  triggerBlobDownload,
} from '../engine/exportUtils';
import { AspectRatioKey, FootagePlate, StyleKit, TimelineClip, VfxSettings } from '../types/studio';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  aspectRatio: AspectRatioKey;
  totalDuration: number;
  currentTime: number;
  clips: TimelineClip[];
  vfx: VfxSettings;
  footageImage: HTMLImageElement | null;
  footageVideo: HTMLVideoElement | null;
  plate: FootagePlate;
  customStyles: StyleKit[];
}

export function ExportModal({
  open,
  onClose,
  aspectRatio,
  totalDuration,
  currentTime,
  clips,
  vfx,
  footageImage,
  footageVideo,
  plate,
  customStyles,
}: ExportModalProps) {
  const [projectName, setProjectName] = useState('Midnight Tokyo Edit');
  const [includeAudio, setIncludeAudio] = useState(true);
  const [isRendering, setIsRendering] = useState(false);
  const [renderProgress, setRenderProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [completedLabel, setCompletedLabel] = useState<string | null>(null);

  if (!open) return null;

  const dims = ASPECT_RATIOS[aspectRatio];

  const handleRenderWebm = async () => {
    setErrorMsg(null);
    setCompletedLabel(null);
    setIsRendering(true);
    setRenderProgress(0);

    try {
      const blob = await renderTimelineToWebM({
        aspectRatio,
        duration: totalDuration,
        clips,
        vfx,
        footageImage,
        footageVideo,
        plate,
        includeAudio,
        onProgress: (r) => setRenderProgress(r),
      });
      const safeName = (projectName.trim() || 'kinocraft-edit').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      triggerBlobDownload(blob, `${safeName}.webm`);
      setCompletedLabel('WebM video downloaded');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to encode WebM video in this browser.');
    } finally {
      setIsRendering(false);
    }
  };

  const handleExportSrt = () => {
    const srt = generateSrtContent(clips);
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const safeName = (projectName.trim() || 'kinocraft-captions').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    triggerBlobDownload(blob, `${safeName}.srt`);
    setCompletedLabel('SRT captions downloaded');
  };

  const handleExportPng = () => {
    exportCanvasPng(aspectRatio, currentTime, totalDuration, clips, vfx, footageImage, footageVideo, plate);
    setCompletedLabel('PNG frame snapshot downloaded');
  };

  const handleExportJson = () => {
    exportProjectJson({
      name: projectName.trim() || 'KinoCraft Project',
      aspectRatio,
      duration: totalDuration,
      vfx,
      clips,
      customStyles,
    });
    setCompletedLabel('Project JSON downloaded');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isRendering) onClose();
      }}
    >
      <div className="w-full max-w-xl rounded-xl bg-[#0F1218] border border-[#232937] shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#1D222E] flex items-center justify-between gap-4">
          <div>
            <h2 id="export-modal-title" className="font-display text-lg font-bold text-[#F5F6F8]">
              Export Production Master
            </h2>
            <p className="text-xs text-[#8C95A8] mt-0.5 font-mono-tabular">
              {dims.width}×{dims.height} ({aspectRatio}) · {totalDuration.toFixed(1)}s · 30 FPS
            </p>
          </div>
          <button
            type="button"
            disabled={isRendering}
            onClick={onClose}
            aria-label="Close export modal"
            className="w-8 h-8 rounded-md text-[#8C95A8] hover:text-white hover:bg-[#1C212D] flex items-center justify-center cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#9BA3B4]">Output Filename</label>
            <input
              type="text"
              value={projectName}
              disabled={isRendering}
              onChange={(e) => setProjectName(e.target.value)}
              className="w-full bg-[#151923] border border-[#262D3D] focus:border-amber-500 rounded-md px-3.5 py-2 text-sm text-[#F5F6F8] outline-none"
            />
          </div>

          {/* Primary Video Render Section */}
          <div className="p-4 rounded-lg bg-[#131720] border border-[#222836] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#F5F6F8]">
                  <Film className="w-4 h-4 text-amber-400" />
                  <span>Render Composite Video (.webm)</span>
                </div>
                <p className="text-xs text-[#9BA3B4]">
                  Encodes your footage, color LUT, film grain, motion graphics, kinetic titles, captions, and synthesized SFX audio directly in-browser.
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-xs text-[#CBD2E0] cursor-pointer">
              <input
                type="checkbox"
                checked={includeAudio}
                disabled={isRendering}
                onChange={(e) => setIncludeAudio(e.target.checked)}
                className="accent-amber-500 w-4 h-4 rounded"
              />
              <span>Include synthesized SFX audio track in video render</span>
            </label>

            {isRendering && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono-tabular">
                  <span className="text-amber-400">Encoding frames in real time...</span>
                  <span className="text-[#F5F6F8]">{Math.round(renderProgress * 100)}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#1F2533] overflow-hidden">
                  <div
                    style={{ width: `${Math.round(renderProgress * 100)}%` }}
                    className="h-full bg-amber-500 transition-all duration-150"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={isRendering}
              onClick={handleRenderWebm}
              className="w-full py-2.5 px-4 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-amber-500/40 text-[#090A0D] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isRendering ? 'Rendering Video...' : 'Render & Download Video (.webm)'}</span>
            </button>
          </div>

          {/* Secondary Utility Exports */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              disabled={isRendering}
              onClick={handleExportPng}
              className="p-3 rounded-lg bg-[#141821] hover:bg-[#1B202D] border border-[#222836] text-left space-y-1 transition-colors cursor-pointer disabled:opacity-40"
            >
              <ImageIcon className="w-4 h-4 text-[#9BA3B4]" />
              <div className="text-xs font-semibold text-[#F5F6F8]">Still Frame (.png)</div>
              <div className="text-[11px] text-[#8C95A8]">Current playhead</div>
            </button>

            <button
              type="button"
              disabled={isRendering}
              onClick={handleExportSrt}
              className="p-3 rounded-lg bg-[#141821] hover:bg-[#1B202D] border border-[#222836] text-left space-y-1 transition-colors cursor-pointer disabled:opacity-40"
            >
              <Subtitles className="w-4 h-4 text-[#9BA3B4]" />
              <div className="text-xs font-semibold text-[#F5F6F8]">Captions (.srt)</div>
              <div className="text-[11px] text-[#8C95A8]">Premiere / Resolve</div>
            </button>

            <button
              type="button"
              disabled={isRendering}
              onClick={handleExportJson}
              className="p-3 rounded-lg bg-[#141821] hover:bg-[#1B202D] border border-[#222836] text-left space-y-1 transition-colors cursor-pointer disabled:opacity-40"
            >
              <FileCode className="w-4 h-4 text-[#9BA3B4]" />
              <div className="text-xs font-semibold text-[#F5F6F8]">Project Kit (.json)</div>
              <div className="text-[11px] text-[#8C95A8]">Layers & VFX DNA</div>
            </button>
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-md px-3 py-2">
              {errorMsg}
            </p>
          )}
          {completedLabel && (
            <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-md px-3 py-2 flex items-center gap-2">
              <Check className="w-3.5 h-3.5" />
              <span>{completedLabel}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
