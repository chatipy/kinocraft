import { ASPECT_RATIOS } from '../data/presets';
import { AspectRatioKey, FootagePlate, StyleKit, TimelineClip, VfxSettings } from '../types/studio';
import { renderStudioFrame } from './canvasRenderer';
import { ActiveMusicHandle, musicEngine } from './musicEngine';
import { sfxEngine } from './sfxEngine';

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatSrtTimestamp(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe % 1) * 1000);
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function generateSrtContent(clips: TimelineClip[]): string {
  const captions = clips
    .filter((c) => (c.track === 'caption' || c.track === 'text') && c.enabled && (c.text || '').trim().length > 0)
    .sort((a, b) => a.start - b.start);

  if (captions.length === 0) {
    return '1\n00:00:00,000 --> 00:00:03,000\nNo active captions on timeline.\n';
  }

  return captions
    .map((clip, index) => {
      const start = formatSrtTimestamp(clip.start);
      const end = formatSrtTimestamp(clip.start + clip.duration);
      const body = clip.subtext ? `${clip.text}\n${clip.subtext}` : clip.text || '';
      return `${index + 1}\n${start} --> ${end}\n${body}\n`;
    })
    .join('\n');
}

export function exportProjectJson(payload: {
  name: string;
  aspectRatio: AspectRatioKey;
  duration: number;
  vfx: VfxSettings;
  clips: TimelineClip[];
  customStyles: StyleKit[];
}): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerBlobDownload(blob, `${payload.name.toLowerCase().replace(/\s+/g, '-')}-kinocraft.json`);
}

export function exportCanvasPng(
  aspectRatio: AspectRatioKey,
  time: number,
  totalDuration: number,
  clips: TimelineClip[],
  vfx: VfxSettings,
  footageImage: HTMLImageElement | null,
  footageVideo: HTMLVideoElement | null,
  plate: FootagePlate
): void {
  const dims = ASPECT_RATIOS[aspectRatio];
  const offscreen = document.createElement('canvas');
  offscreen.width = dims.width;
  offscreen.height = dims.height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return;

  renderStudioFrame({
    ctx,
    width: dims.width,
    height: dims.height,
    time,
    totalDuration,
    clips,
    vfx,
    footageImage,
    footageVideo,
    plate,
  });

  offscreen.toBlob((blob) => {
    if (blob) {
      triggerBlobDownload(blob, `kinocraft-frame-${time.toFixed(1)}s.png`);
    }
  }, 'image/png');
}

export async function renderTimelineToWebM(options: {
  aspectRatio: AspectRatioKey;
  duration: number;
  clips: TimelineClip[];
  vfx: VfxSettings;
  footageImage: HTMLImageElement | null;
  footageVideo: HTMLVideoElement | null;
  plate: FootagePlate;
  includeAudio: boolean;
  onProgress: (ratio: number) => void;
}): Promise<Blob> {
  const { aspectRatio, duration, clips, vfx, footageImage, footageVideo, plate, includeAudio, onProgress } = options;
  const dims = ASPECT_RATIOS[aspectRatio];
  const canvas = document.createElement('canvas');
  canvas.width = dims.width;
  canvas.height = dims.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for video export.');
  }

  const videoStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  let audioDest: MediaStreamAudioDestinationNode | null = null;
  if (includeAudio) {
    try {
      const audioCtx = sfxEngine.getContext();
      audioDest = audioCtx.createMediaStreamDestination();
      tracks.push(...audioDest.stream.getAudioTracks());
    } catch {
      audioDest = null;
    }
  }

  const combinedStream = new MediaStream(tracks);
  const mimeCandidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const supportedMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType: supportedMime,
    videoBitsPerSecond: 6_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const recordingDone = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: supportedMime }));
    };
    recorder.onerror = () => reject(new Error('MediaRecorder failed during video encoding.'));
  });

  if (footageVideo) {
    try {
      footageVideo.currentTime = 0;
      await footageVideo.play();
    } catch {
      // Continue silently if browser restricts video autoplay
    }
  }

  const musicClips = clips.filter((c) => c.track === 'music' && c.enabled && c.musicTrackId);
  if (includeAudio && audioDest && musicClips.length > 0) {
    await Promise.all(musicClips.map((mc) => musicEngine.renderTrack(mc.musicTrackId!)));
  }

  recorder.start(250);

  const triggeredSfx = new Set<string>();
  const triggeredMusic = new Set<string>();
  const activeMusicHandles: ActiveMusicHandle[] = [];
  const sfxClips = clips.filter((c) => c.track === 'sfx' && c.enabled && c.sfxKind);
  const startWall = performance.now();

  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = (performance.now() - startWall) / 1000;
      const clamped = Math.min(duration, elapsed);

      renderStudioFrame({
        ctx,
        width: dims.width,
        height: dims.height,
        time: clamped,
        totalDuration: duration,
        clips,
        vfx,
        footageImage,
        footageVideo,
        plate,
      });

      if (includeAudio && audioDest) {
        for (const sClip of sfxClips) {
          if (!triggeredSfx.has(sClip.id) && clamped >= sClip.start) {
            triggeredSfx.add(sClip.id);
            sfxEngine.playSfx(
              {
                kind: sClip.sfxKind!,
                duration: sClip.duration,
                pitch: sClip.sfxPitch ?? 1,
                filterCutoff: sClip.sfxFilter ?? 3500,
                reverbMix: sClip.sfxReverb ?? 0.25,
                volume: sClip.sfxVolume ?? 0.85,
              },
              audioDest
            );
          }
        }

        for (const mClip of musicClips) {
          if (!triggeredMusic.has(mClip.id) && clamped >= mClip.start) {
            triggeredMusic.add(mClip.id);
            const handle = musicEngine.startTimelineMusic({
              trackId: mClip.musicTrackId!,
              offsetSec: Math.max(0, clamped - mClip.start),
              durationSec: Math.max(0.1, Math.min(mClip.duration, duration - clamped)),
              volume: mClip.musicVolume ?? 0.65,
              fadeIn: mClip.musicFadeIn ?? 0.4,
              fadeOut: mClip.musicFadeOut ?? 0.8,
              destination: audioDest,
            });
            activeMusicHandles.push(handle);
          }
        }
      }

      onProgress(Math.min(1, clamped / Math.max(0.1, duration)));

      if (elapsed < duration) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    };
    requestAnimationFrame(step);
  });

  activeMusicHandles.forEach((h) => h.stop());

  if (footageVideo) {
    footageVideo.pause();
  }

  recorder.stop();
  return recordingDone;
}
