import { LUT_PRESETS } from '../data/presets';
import { AfterEffectKind, FootagePlate, KeyframePreset, TimelineClip, VfxSettings } from '../types/studio';

export interface RenderFrameInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  time: number;
  totalDuration: number;
  clips: TimelineClip[];
  vfx: VfxSettings;
  footageImage: HTMLImageElement | null;
  footageVideo: HTMLVideoElement | null;
  plate: FootagePlate;
}

const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

const brollImageCache = new Map<string, HTMLImageElement>();

export function preloadBrollImage(src: string, onReady: () => void): void {
  const existing = brollImageCache.get(src);
  if (existing) {
    if (existing.complete && existing.naturalWidth > 0) {
      return;
    }
    existing.addEventListener('load', onReady, { once: true });
    return;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.addEventListener('load', onReady, { once: true });
  img.src = src;
  brollImageCache.set(src, img);
}

function getBrollImage(src: string): HTMLImageElement | null {
  const cached = brollImageCache.get(src);
  if (cached) {
    return cached.complete && cached.naturalWidth > 0 ? cached : null;
  }
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  brollImageCache.set(src, img);
  return img.complete && img.naturalWidth > 0 ? img : null;
}

function drawBrollCutaway(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  width: number,
  height: number,
  localTime: number,
  progress: number
): void {
  if (!clip.brollSrc) return;
  const img = getBrollImage(clip.brollSrc);
  if (!img) return;

  const fadeDur = Math.max(0.05, Math.min(clip.brollFadeDuration ?? 0.35, clip.duration * 0.45));
  const inFade = clamp01(localTime / fadeDur);
  const outFade = clamp01((clip.duration - localTime) / fadeDur);
  const alpha = Math.min(inFade, outFade) * (clip.opacity ?? 1);
  if (alpha <= 0.005) return;

  const style = clip.brollFrameStyle ?? 'full';
  const z0 = clip.brollZoomStart ?? 1.06;
  const z1 = clip.brollZoomEnd ?? 1.22;
  const x0 = clip.brollPanXStart ?? 0;
  const x1 = clip.brollPanXEnd ?? 0;
  const y0 = clip.brollPanYStart ?? 0;
  const y1 = clip.brollPanYEnd ?? 0;

  const zoom = z0 + (z1 - z0) * progress;
  const panX = x0 + (x1 - x0) * progress;
  const panY = y0 + (y1 - y0) * progress;

  // Determine cutaway viewport rect
  let rx = 0;
  let ry = 0;
  let rw = width;
  let rh = height;
  let cornerRadius = 0;

  if (style === 'split-left') {
    rw = width * 0.5;
  } else if (style === 'split-right') {
    rx = width * 0.5;
    rw = width * 0.5;
  } else if (style === 'pip-corner') {
    const scale = clip.scale ?? 1;
    rw = width * 0.38 * scale;
    rh = height * 0.38 * scale;
    const cx = ((clip.x ?? 77) / 100) * width;
    const cy = ((clip.y ?? 26) / 100) * height;
    rx = Math.max(16, Math.min(width - rw - 16, cx - rw / 2));
    ry = Math.max(16, Math.min(height - rh - 16, cy - rh / 2));
    cornerRadius = Math.max(8, Math.min(width, height) * 0.015);
  }

  ctx.save();
  ctx.globalAlpha = alpha;

  // Drop shadow for PiP cutaway
  if (style === 'pip-corner') {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#090A0D';
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, cornerRadius);
    ctx.fill();
    ctx.restore();
  }

  // Clip to cutaway bounds
  ctx.beginPath();
  if (cornerRadius > 0) {
    ctx.roundRect(rx, ry, rw, rh, cornerRadius);
  } else {
    ctx.rect(rx, ry, rw, rh);
  }
  ctx.clip();

  // Draw zoomed & panned B-roll image inside bounds
  const coverScale = Math.max(rw / img.naturalWidth, rh / img.naturalHeight);
  const drawW = img.naturalWidth * coverScale * zoom;
  const drawH = img.naturalHeight * coverScale * zoom;
  const centerX = rx + rw / 2 + panX * rw;
  const centerY = ry + rh / 2 + panY * rh;

  ctx.filter = clip.brollFilter && clip.brollFilter !== 'none' ? clip.brollFilter : 'none';
  ctx.drawImage(img, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);
  ctx.filter = 'none';

  // Optical tint grade overlay
  if (clip.brollTintColor && (clip.brollTintAlpha ?? 0) > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = hexToRgba(clip.brollTintColor, clip.brollTintAlpha ?? 0.06);
    ctx.fillRect(rx, ry, rw, rh);
    ctx.restore();
  }

  // Theatrical 2.39:1 bars for letterbox B-roll
  if (style === 'letterbox') {
    const barH = rh * 0.11;
    ctx.fillStyle = '#050608';
    ctx.fillRect(rx, ry, rw, barH);
    ctx.fillRect(rx, ry + rh - barH, rw, barH);
  }

  ctx.restore();

  // Crisp editorial border / hairline divider
  if (style === 'pip-corner') {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.8)';
    ctx.lineWidth = Math.max(2, width * 0.0022);
    ctx.beginPath();
    ctx.roundRect(rx, ry, rw, rh, cornerRadius);
    ctx.stroke();
    ctx.restore();
  } else if (style === 'split-left' || style === 'split-right') {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.lineWidth = Math.max(2, width * 0.0024);
    ctx.beginPath();
    ctx.moveTo(width * 0.5, 0);
    ctx.lineTo(width * 0.5, height);
    ctx.stroke();
    ctx.restore();
  }
}

export function evaluateCubicBezier(t: number, x1: number, y1: number, x2: number, y2: number): number {
  const u = clamp01(t);
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  // Newton-Raphson solver for x(s) = u
  let s = u;
  for (let i = 0; i < 6; i++) {
    const inv = 1 - s;
    const x = 3 * inv * inv * s * x1 + 3 * inv * s * s * x2 + s * s * s;
    const dx = 3 * inv * inv * x1 + 6 * inv * s * (x2 - x1) + 3 * s * s * (1 - x2);
    if (Math.abs(dx) < 1e-5) break;
    s = clamp01(s - (x - u) / dx);
  }
  const inv = 1 - s;
  return 3 * inv * inv * s * y1 + 3 * inv * s * s * y2 + s * s * s;
}

function applyKeyframeTransform(
  ctx: CanvasRenderingContext2D,
  kf: KeyframePreset,
  anchorX: number,
  anchorY: number,
  localTime: number,
  clipDuration: number,
  refScale: number
) {
  const dur = Math.max(0.15, Math.min(kf.duration, clipDuration * 0.85));
  let rawT = clamp01(localTime / dur);
  if (kf.steps && kf.steps > 1 && rawT < 1) {
    rawT = Math.floor(rawT * kf.steps) / kf.steps;
  }

  const [x1, y1, x2, y2] = kf.cubicBezier;
  const eased = evaluateCubicBezier(rawT, x1, y1, x2, y2);
  const inv = 1 - eased;

  let tx = (kf.startX ?? 0) * inv * refScale;
  let ty = (kf.startY ?? 0) * inv * refScale;
  const startS = kf.startScale ?? 1;
  const endS = kf.endScale ?? 1;
  let sc = startS + (endS - startS) * eased;
  let rotDeg = (kf.startRotate ?? 0) * inv;
  const blurPx = Math.max(0, (kf.startBlur ?? 0) * Math.max(0, inv));

  // Continuous loop modulation
  const intensity = kf.loopIntensity ?? 0;
  if (kf.loopMode && kf.loopMode !== 'none' && intensity > 0) {
    switch (kf.loopMode) {
      case 'float':
        ty += Math.sin(localTime * 2.6) * 14 * intensity * refScale;
        break;
      case 'pulse': {
        const beat = (localTime * 2.13) % 1;
        sc *= 1 + 0.14 * intensity * Math.exp(-7 * beat);
        break;
      }
      case 'breathe':
        sc *= 1 + Math.sin(localTime * 2.1) * 0.06 * intensity;
        break;
      case 'shake':
        tx += Math.sin(localTime * 34) * 9 * intensity * refScale;
        ty += Math.cos(localTime * 29) * 7 * intensity * refScale;
        break;
      case 'pan':
        tx += Math.sin(localTime * 1.1) * 28 * intensity * refScale;
        break;
      case 'orbit':
        tx += Math.cos(localTime * 2.2) * 10 * intensity * refScale;
        ty += Math.sin(localTime * 2.2) * 10 * intensity * refScale;
        rotDeg += Math.sin(localTime * 2.2) * 2.5 * intensity;
        break;
      case 'jitter':
        if (Math.sin(localTime * 42) > 0.65) {
          tx += (Math.cos(localTime * 97) * 12) * intensity * refScale;
        }
        break;
    }
  }

  ctx.translate(anchorX + tx, anchorY + ty);
  if (Math.abs(rotDeg) > 0.01) {
    ctx.rotate((rotDeg * Math.PI) / 180);
  }
  if (Math.abs(sc - 1) > 0.001) {
    ctx.scale(sc, sc);
  }
  ctx.translate(-anchorX, -anchorY);

  if (blurPx > 0.35) {
    ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(9,10,13,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function formatTimecode(seconds: number, fps = 30): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const frames = Math.floor((safe % 1) * fps);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

export function renderStudioFrame(input: RenderFrameInput): void {
  const { ctx, width, height, time, totalDuration, clips, vfx, footageImage, footageVideo, plate } = input;
  const lut = LUT_PRESETS[vfx.lut] ?? LUT_PRESETS.neutral;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // Dynamic camera shake & beat zoom pulse
  const shakeAmt = (vfx.cameraShake / 100) * 14;
  const shakeX = shakeAmt > 0 ? Math.sin(time * 27.3) * shakeAmt + Math.cos(time * 13.7) * shakeAmt * 0.5 : 0;
  const shakeY = shakeAmt > 0 ? Math.cos(time * 23.1) * shakeAmt + Math.sin(time * 11.4) * shakeAmt * 0.5 : 0;
  const beatPhase = (time * 2) % 1;
  const pulseZoom = vfx.zoomPulse > 0 ? 1 + (vfx.zoomPulse / 100) * 0.08 * Math.exp(-6 * beatPhase) : 1;

  // Build canvas filter string combining LUT & user color grade sliders
  const brightness = 1 + vfx.exposure / 100;
  const contrast = 1 + vfx.contrast / 100;
  const saturate = Math.max(0, 1 + vfx.saturation / 100);
  const hueRotate = vfx.temperature * -0.18;
  const baseLutFilter = lut.cssFilter === 'none' ? '' : `${lut.cssFilter} `;
  ctx.filter = `${baseLutFilter}brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)}) saturate(${saturate.toFixed(2)}) hue-rotate(${hueRotate.toFixed(1)}deg)`;

  // Draw base video or Ken Burns plate
  const drawMediaLayer = (offsetX = 0, offsetY = 0, extraAlpha = 1, composite: GlobalCompositeOperation = 'source-over') => {
    ctx.save();
    ctx.globalAlpha = extraAlpha;
    ctx.globalCompositeOperation = composite;
    ctx.translate(width / 2 + shakeX + offsetX, height / 2 + shakeY + offsetY);

    const hasVideo = footageVideo && footageVideo.readyState >= 2 && footageVideo.videoWidth > 0;
    const hasImg = !hasVideo && footageImage && footageImage.complete && footageImage.naturalWidth > 0;

    if (hasVideo || hasImg) {
      const srcW = hasVideo ? footageVideo!.videoWidth : footageImage!.naturalWidth;
      const srcH = hasVideo ? footageVideo!.videoHeight : footageImage!.naturalHeight;
      const coverScale = Math.max(width / srcW, height / srcH);
      const progress = totalDuration > 0 ? (time % totalDuration) / totalDuration : 0;

      let kbScale = 1.04;
      let panX = 0;
      if (!hasVideo) {
        if (plate.motionMode === 'zoom-in') {
          kbScale = 1.02 + progress * 0.12;
        } else if (plate.motionMode === 'zoom-out') {
          kbScale = 1.14 - progress * 0.1;
        } else if (plate.motionMode === 'pan-right') {
          kbScale = 1.12;
          panX = (progress - 0.5) * -width * 0.08;
        } else {
          kbScale = 1.12;
          panX = (progress - 0.5) * width * 0.08;
        }
      }

      const finalScale = coverScale * kbScale * pulseZoom;
      const drawW = srcW * finalScale;
      const drawH = srcH * finalScale;
      if (hasVideo) {
        ctx.drawImage(footageVideo!, -drawW / 2 + panX, -drawH / 2, drawW, drawH);
      } else {
        ctx.drawImage(footageImage!, -drawW / 2 + panX, -drawH / 2, drawW, drawH);
      }
    } else {
      // Resilient cinematic fallback gradient
      const grad = ctx.createLinearGradient(-width / 2, -height / 2, width / 2, height / 2);
      grad.addColorStop(0, '#0D111A');
      grad.addColorStop(0.55, '#192130');
      grad.addColorStop(1, '#3B1E08');
      ctx.fillStyle = grad;
      ctx.fillRect(-width / 2, -height / 2, width, height);
    }

    ctx.restore();
  };

  drawMediaLayer(0, 0, 1, 'source-over');

  // Chromatic Aberration (subtle RGB edge fringe)
  if (vfx.chromaticAberration > 2) {
    const shift = (vfx.chromaticAberration / 100) * 10;
    ctx.filter = `contrast(1.1) saturate(1.4) hue-rotate(-35deg)`;
    drawMediaLayer(-shift, 0, 0.24, 'screen');
    ctx.filter = `contrast(1.1) saturate(1.4) hue-rotate(155deg)`;
    drawMediaLayer(shift, 0, 0.2, 'screen');
  }

  // Halation optical highlight bloom
  if (vfx.halation > 2) {
    const hAlpha = (vfx.halation / 100) * 0.26;
    ctx.filter = `blur(${Math.round(6 + (vfx.halation / 100) * 14)}px) brightness(1.15) saturate(1.3)`;
    drawMediaLayer(0, 0, hAlpha, 'screen');
  }

  ctx.filter = 'none';

  // LUT color tint & shadow lift
  if (lut.tintAlpha > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = hexToRgba(lut.tintColor, lut.tintAlpha);
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  if (vfx.temperature !== 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.fillStyle =
      vfx.temperature > 0
        ? `rgba(245, 158, 11, ${(vfx.temperature / 100) * 0.28})`
        : `rgba(56, 189, 248, ${(Math.abs(vfx.temperature) / 100) * 0.28})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Render active B-Roll & Cutaways first (beneath motion graphics, titles, and captions)
  const activeBrollClips = clips.filter(
    (c) => c.enabled && c.track === 'broll' && c.brollSrc && time >= c.start && time <= c.start + c.duration
  );
  for (const bClip of activeBrollClips) {
    const localTime = time - bClip.start;
    const progress = clamp01(localTime / Math.max(0.05, bClip.duration));
    drawBrollCutaway(ctx, bClip, width, height, localTime, progress);
  }

  // Render active Motion Graphics, Text Titles, and Captions
  const activeVisualClips = clips.filter(
    (c) =>
      c.enabled &&
      c.track !== 'sfx' &&
      c.track !== 'music' &&
      c.track !== 'broll' &&
      time >= c.start &&
      time <= c.start + c.duration
  );

  // Order: motion graphics first, then text titles, then captions on top
  const order: Record<string, number> = { motion: 0, text: 1, caption: 2 };
  activeVisualClips.sort((a, b) => (order[a.track] ?? 0) - (order[b.track] ?? 0));

  for (const clip of activeVisualClips) {
    const localTime = time - clip.start;
    const progress = clamp01(localTime / Math.max(0.05, clip.duration));
    const inFactor = clamp01(localTime / Math.min(0.45, clip.duration * 0.35));
    const outFactor = clamp01((clip.duration - localTime) / Math.min(0.32, clip.duration * 0.25));
    const fadeEnv = Math.min(inFactor, outFactor);

    ctx.save();
    if (clip.keyframePreset) {
      const anchorX = ((clip.x ?? 50) / 100) * width;
      const anchorY = ((clip.y ?? 50) / 100) * height;
      const refScale = Math.min(width, height) / 720;
      applyKeyframeTransform(ctx, clip.keyframePreset, anchorX, anchorY, localTime, clip.duration, refScale);
    }

    if (clip.afterEffectKind) {
      drawAfterEffectLayer({
        ctx,
        kind: clip.afterEffectKind,
        width,
        height,
        localTime,
        progress,
        fadeEnv: fadeEnv * (clip.opacity ?? 1),
        intensity: clip.afterEffectIntensity ?? 75,
        speed: clip.afterEffectSpeed ?? 1,
        accentColor: clip.accentColor ?? clip.color ?? '#F59E0B',
        secondaryColor: clip.afterEffectSecondaryColor ?? '#38BDF8',
      });
    } else if (clip.track === 'motion') {
      drawMotionGraphic(ctx, clip, width, height, localTime, progress, inFactor, fadeEnv, time, totalDuration);
    } else if (clip.track === 'text') {
      drawTextTitle(ctx, clip, width, height, localTime, inFactor, fadeEnv);
    } else if (clip.track === 'caption') {
      drawAnimatedCaption(ctx, clip, width, height, localTime, progress, inFactor, fadeEnv);
    }
    ctx.restore();
  }

  // Film Grain overlay
  if (vfx.grain > 2) {
    drawFilmGrain(ctx, width, height, vfx.grain, time);
  }

  // CRT Analog Scanlines
  if (vfx.scanlines > 2) {
    ctx.save();
    ctx.fillStyle = `rgba(0, 0, 0, ${(vfx.scanlines / 100) * 0.34})`;
    for (let y = 0; y < height; y += 4) {
      ctx.fillRect(0, y, width, 1.5);
    }
    ctx.restore();
  }

  // Vignette
  if (vfx.vignette > 2) {
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      Math.min(width, height) * 0.28,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.72
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(0,0,0,${(vfx.vignette / 100) * 0.78})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // Cinema Letterbox Bars
  if (vfx.letterbox > 0) {
    const barH = (height * vfx.letterbox) / 100;
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, width, barH);
    ctx.fillRect(0, height - barH, width, barH);
  }

  ctx.restore();
}

function drawFilmGrain(ctx: CanvasRenderingContext2D, width: number, height: number, intensity: number, time: number) {
  ctx.save();
  const count = Math.floor((intensity / 100) * 1400);
  const frameSeed = Math.floor(time * 24) * 9973 + 17;
  let s = frameSeed;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const alpha = (intensity / 100) * 0.16;
  for (let i = 0; i < count; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const bright = rand() > 0.5;
    ctx.fillStyle = bright ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.15})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();
}

function drawMotionGraphic(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  width: number,
  height: number,
  localTime: number,
  progress: number,
  inFactor: number,
  fadeEnv: number,
  globalTime: number,
  totalDuration: number
) {
  const refScale = Math.min(width, height) / 720;
  const userScale = clip.scale ?? 1;
  const s = refScale * userScale;
  const ease = easeOutExpo(inFactor);
  const accent = clip.accentColor ?? '#F59E0B';
  const color = clip.color ?? '#F8FAFC';
  const bg = hexToRgba(clip.bgColor ?? '#090A0D', clip.bgOpacity ?? 0.8);
  const x = ((clip.x ?? 50) / 100) * width;
  const y = ((clip.y ?? 50) / 100) * height;
  const font = clip.fontFamily ?? "'Bricolage Grotesque', sans-serif";

  ctx.save();
  ctx.globalAlpha = (clip.opacity ?? 1) * fadeEnv;

  switch (clip.motionVariant) {
    case 'rec-frame': {
      const pad = 34 * refScale;
      const arm = 28 * refScale;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.lineWidth = 2 * refScale;

      // 4 crisp viewfinder corners
      const corners = [
        [pad, pad, 1, 1],
        [width - pad, pad, -1, 1],
        [pad, height - pad, 1, -1],
        [width - pad, height - pad, -1, -1],
      ];
      for (const [cx, cy, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(cx, cy + dy * arm);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + dx * arm, cy);
        ctx.stroke();
      }

      // Top-left REC + live timecode
      const blink = Math.floor(globalTime * 2) % 2 === 0;
      if (blink) {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(pad + 22 * refScale, pad + 20 * refScale, 5.5 * refScale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = color;
      ctx.font = `600 ${Math.round(15 * refScale)}px 'JetBrains Mono', monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`REC  ${formatTimecode(globalTime, 24)}`, pad + 36 * refScale, pad + 20 * refScale);

      // Top-right camera telemetry
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(248,250,252,0.85)';
      ctx.fillText(clip.text || 'RAW 4K · 24FPS', width - pad - 18 * refScale, pad + 20 * refScale);

      // Bottom-right exposure string
      if (clip.subtext) {
        ctx.fillStyle = 'rgba(248,250,252,0.72)';
        ctx.fillText(clip.subtext, width - pad - 18 * refScale, height - pad - 18 * refScale);
      }

      // Center subtle crosshair
      ctx.strokeStyle = 'rgba(248,250,252,0.35)';
      ctx.lineWidth = 1.5 * refScale;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 10 * refScale, height / 2);
      ctx.lineTo(width / 2 + 10 * refScale, height / 2);
      ctx.moveTo(width / 2, height / 2 - 10 * refScale);
      ctx.lineTo(width / 2, height / 2 + 10 * refScale);
      ctx.stroke();
      break;
    }

    case 'lower-third': {
      const titleText = clip.text || 'SPEAKER NAME';
      const subText = clip.subtext || 'Role · Organization';
      const titleSize = Math.round((clip.fontSize ?? 32) * s);
      const subSize = Math.round(titleSize * 0.54);

      ctx.font = `700 ${titleSize}px ${font}`;
      const titleW = ctx.measureText(titleText).width;
      ctx.font = `500 ${subSize}px 'Plus Jakarta Sans', sans-serif`;
      const subW = ctx.measureText(subText).width;

      const boxW = Math.max(titleW, subW) + 52 * s;
      const boxH = titleSize + subSize + 36 * s;

      // Masked clip reveal
      ctx.beginPath();
      ctx.rect(x, y - 4, boxW * ease + 10, boxH + 10);
      ctx.clip();

      ctx.fillStyle = bg;
      ctx.fillRect(x, y, boxW, boxH);

      // Accent sweep bar at top edge of lower third
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, boxW * ease, 3 * s);

      const slideOffset = (1 - ease) * -28 * s;
      ctx.fillStyle = color;
      ctx.font = `700 ${titleSize}px ${font}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(titleText, x + 22 * s + slideOffset, y + 14 * s);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.font = `500 ${subSize}px 'Plus Jakarta Sans', sans-serif`;
      ctx.fillText(subText, x + 22 * s + slideOffset * 1.2, y + 18 * s + titleSize);
      break;
    }

    case 'audio-bars': {
      const bars = 28;
      const totalW = 360 * s;
      const barGap = 4 * s;
      const barW = (totalW - barGap * (bars - 1)) / bars;
      const maxH = 54 * s;
      const startX = x - totalW / 2;
      const baseY = y + maxH / 2;

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(startX - 20 * s, y - maxH / 2 - 26 * s, totalW + 40 * s, maxH + 44 * s, 10 * s);
      ctx.fill();

      for (let i = 0; i < bars; i++) {
        const wave =
          0.32 +
          0.42 * Math.abs(Math.sin(localTime * 7.5 + i * 0.48)) +
          0.26 * Math.abs(Math.cos(localTime * 11.2 - i * 0.31));
        const h = Math.max(5 * s, wave * maxH * ease);
        ctx.fillStyle = i % 4 === 0 ? accent : color;
        ctx.fillRect(startX + i * (barW + barGap), baseY - h, barW, h);
      }

      if (clip.text) {
        ctx.fillStyle = 'rgba(248,250,252,0.85)';
        ctx.font = `600 ${Math.round(13 * s)}px 'JetBrains Mono', monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(clip.text, x, y - maxH / 2 - 18 * s);
      }
      break;
    }

    case 'chapter-card': {
      const panelW = width * 0.78 * ease;
      const panelH = 190 * s;
      ctx.fillStyle = bg;
      ctx.fillRect((width - panelW) / 2, y - panelH / 2, panelW, panelH);

      ctx.fillStyle = accent;
      ctx.fillRect((width - panelW) / 2, y - panelH / 2, panelW, 3 * s);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (clip.subtext) {
        ctx.fillStyle = accent;
        ctx.font = `600 ${Math.round(16 * s)}px 'JetBrains Mono', monospace`;
        ctx.fillText(clip.subtext, width / 2, y - 34 * s);
      }
      ctx.fillStyle = color;
      ctx.font = `800 ${Math.round((clip.fontSize ?? 48) * s)}px ${font}`;
      ctx.fillText(clip.text || 'CHAPTER TITLE', width / 2, y + 16 * s);
      break;
    }

    case 'callout-box': {
      const leaderLen = 78 * s * ease;
      const targetX = x - leaderLen;
      const targetY = y + 48 * s;

      // Target pulse ring
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.arc(targetX, targetY, (7 + Math.sin(localTime * 6) * 2) * s, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(targetX, targetY, 3.5 * s, 0, Math.PI * 2);
      ctx.fill();

      // Angled leader line
      ctx.beginPath();
      ctx.moveTo(targetX, targetY);
      ctx.lineTo(targetX + leaderLen * 0.45, y);
      ctx.lineTo(x, y);
      ctx.stroke();

      // Label plate
      const tSize = Math.round((clip.fontSize ?? 22) * s);
      ctx.font = `700 ${tSize}px ${font}`;
      const w = Math.max(ctx.measureText(clip.text || 'CALLOUT').width, 140 * s) + 32 * s;
      const h = tSize * 2.45;
      ctx.fillStyle = bg;
      ctx.fillRect(x, y - h / 2, w * ease, h);

      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(clip.text || 'CALLOUT', x + 14 * s, y - h / 2 + 10 * s);

      if (clip.subtext) {
        ctx.fillStyle = accent;
        ctx.font = `500 ${Math.round(tSize * 0.62)}px 'JetBrains Mono', monospace`;
        ctx.fillText(clip.subtext, x + 14 * s, y - h / 2 + 14 * s + tSize);
      }
      break;
    }

    case 'social-bar': {
      const pop = easeOutBack(inFactor);
      const tSize = Math.round((clip.fontSize ?? 24) * s);
      ctx.font = `700 ${tSize}px ${font}`;
      const label = clip.text || '@KINOCRAFT.STUDIO';
      const sub = clip.subtext || '';
      const w = Math.max(ctx.measureText(label).width, 220 * s) + 74 * s;
      const h = 62 * s;

      ctx.translate(x, y);
      ctx.scale(pop, pop);

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 10 * s);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1.5 * s;
      ctx.stroke();

      // Play icon square
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 12 * s, -18 * s, 36 * s, 36 * s, 6 * s);
      ctx.fill();

      ctx.fillStyle = '#090A0D';
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 25 * s, -8 * s);
      ctx.lineTo(-w / 2 + 38 * s, 0);
      ctx.lineTo(-w / 2 + 25 * s, 8 * s);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, -w / 2 + 60 * s, sub ? -8 * s : 0);

      if (sub) {
        ctx.fillStyle = 'rgba(203, 213, 225, 0.85)';
        ctx.font = `500 ${Math.round(tSize * 0.56)}px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillText(sub, -w / 2 + 60 * s, 14 * s);
      }
      break;
    }

    case 'stat-counter': {
      const targetNum = parseFloat((clip.text || '240').replace(/[^0-9.]/g, '')) || 240;
      const currentVal = Math.round(targetNum * easeOutExpo(Math.min(1, progress * 2.2)));
      const suffix = (clip.text || '').replace(/[0-9.]/g, '');
      const numSize = Math.round((clip.fontSize ?? 74) * s);

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x - 18 * s, y - 18 * s, 210 * s, numSize + 58 * s, 10 * s);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.font = `700 ${numSize}px ${font}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`${currentVal}${suffix}`, x, y - 4 * s);

      if (clip.subtext) {
        ctx.fillStyle = color;
        ctx.font = `600 ${Math.round(14 * s)}px 'JetBrains Mono', monospace`;
        ctx.fillText(clip.subtext, x, y + numSize + 8 * s);
      }
      break;
    }

    case 'progress-bar': {
      const barH = 6 * refScale;
      const ratio = totalDuration > 0 ? clamp01(globalTime / totalDuration) : progress;
      const barY = (clip.y ?? 97) < 50 ? 0 : height - barH;
      ctx.fillStyle = bg;
      ctx.fillRect(0, barY, width, barH);
      ctx.fillStyle = accent;
      ctx.fillRect(0, barY, width * ratio, barH);
      break;
    }

    case 'ring-gauge': {
      const targetPct = Math.max(1, Math.min(100, parseFloat((clip.text || '94').replace(/[^0-9.]/g, '')) || 94));
      const curPct = targetPct * easeOutExpo(Math.min(1, progress * 1.9));
      const radius = 56 * s;

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x - 95 * s, y - 92 * s, 190 * s, 210 * s, 12 * s);
      ctx.fill();

      // Track ring
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 8 * s;
      ctx.beginPath();
      ctx.arc(x, y - 10 * s, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Active arc
      ctx.strokeStyle = accent;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y - 10 * s, radius, -Math.PI / 2, -Math.PI / 2 + (curPct / 100) * Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = `700 ${Math.round((clip.fontSize ?? 40) * s)}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(curPct)}%`, x, y - 8 * s);

      if (clip.subtext) {
        ctx.fillStyle = 'rgba(226,232,240,0.82)';
        ctx.font = `600 ${Math.round(12 * s)}px 'JetBrains Mono', monospace`;
        ctx.fillText(clip.subtext, x, y + 74 * s);
      }
      break;
    }

    case 'marquee-ribbon': {
      const stripH = 42 * s;
      const stripY = y - stripH / 2;
      ctx.fillStyle = bg;
      ctx.fillRect(0, stripY, width, stripH);

      const phrase = (clip.text || 'KINOCRAFT MOTION STUDIO · ') + ' ';
      ctx.font = `700 ${Math.round((clip.fontSize ?? 16) * s)}px ${font}`;
      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      const singleW = Math.max(80, ctx.measureText(phrase).width);
      const scrollX = -((localTime * 110 * s) % singleW);
      for (let cursor = scrollX; cursor < width + singleW; cursor += singleW) {
        ctx.fillText(phrase, cursor, y);
      }
      break;
    }

    case 'countdown-timer': {
      const startSec = parseFloat((clip.text || '05').replace(/[^0-9.]/g, '')) || 5;
      const remain = Math.max(0, startSec * (1 - progress));
      const formatted = remain >= 10 ? remain.toFixed(1) : `0${remain.toFixed(1)}`;
      const tSize = Math.round((clip.fontSize ?? 58) * s);

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x - 120 * s, y - tSize * 0.85, 240 * s, tSize * 1.85, 10 * s);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.fillRect(x - 120 * s, y - tSize * 0.85, 240 * s * (1 - progress), 3 * s);

      ctx.fillStyle = color;
      ctx.font = `700 ${tSize}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatted, x, y - 6 * s);

      if (clip.subtext) {
        ctx.fillStyle = accent;
        ctx.font = `600 ${Math.round(13 * s)}px 'JetBrains Mono', monospace`;
        ctx.fillText(clip.subtext, x, y + tSize * 0.65);
      }
      break;
    }

    case 'quote-card': {
      const boxW = Math.min(width * 0.82, 680 * s);
      const boxH = 170 * s;
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(x - boxW / 2, y - boxH / 2, boxW, boxH, 10 * s);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1.5 * s;
      ctx.stroke();

      ctx.fillStyle = accent;
      ctx.fillRect(x - 36 * s, y - boxH / 2 + 22 * s, 72 * s * ease, 2.5 * s);

      ctx.fillStyle = color;
      ctx.font = `600 ${Math.round((clip.fontSize ?? 30) * s)}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`“${clip.text || ''}”`, x, y - 4 * s, boxW - 56 * s);

      if (clip.subtext) {
        ctx.fillStyle = accent;
        ctx.font = `600 ${Math.round(13 * s)}px 'JetBrains Mono', monospace`;
        ctx.fillText(clip.subtext, x, y + boxH / 2 - 28 * s);
      }
      break;
    }

    case 'hud-telemetry': {
      const pad = 28 * refScale;
      // Top compass ruler
      const rulerW = width * 0.42;
      const rulerX = (width - rulerW) / 2;
      ctx.strokeStyle = 'rgba(248,250,252,0.45)';
      ctx.lineWidth = 1.5 * refScale;
      ctx.beginPath();
      ctx.moveTo(rulerX, pad + 18 * refScale);
      ctx.lineTo(rulerX + rulerW, pad + 18 * refScale);
      ctx.stroke();

      const shift = (localTime * 36) % 24;
      for (let tx = rulerX; tx <= rulerX + rulerW; tx += 24 * refScale) {
        const tickX = tx - shift * refScale * 0.5;
        if (tickX < rulerX || tickX > rulerX + rulerW) continue;
        ctx.beginPath();
        ctx.moveTo(tickX, pad + 12 * refScale);
        ctx.lineTo(tickX, pad + 22 * refScale);
        ctx.stroke();
      }

      // Center indicator arrow
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(width / 2, pad + 24 * refScale);
      ctx.lineTo(width / 2 - 5 * refScale, pad + 32 * refScale);
      ctx.lineTo(width / 2 + 5 * refScale, pad + 32 * refScale);
      ctx.closePath();
      ctx.fill();

      // Side pitch ladder
      const midY = height / 2;
      ctx.strokeStyle = accent;
      ctx.beginPath();
      ctx.moveTo(width / 2 - 64 * refScale, midY);
      ctx.lineTo(width / 2 - 26 * refScale, midY);
      ctx.moveTo(width / 2 + 26 * refScale, midY);
      ctx.lineTo(width / 2 + 64 * refScale, midY);
      ctx.stroke();

      // Telemetry text plates
      ctx.fillStyle = bg;
      ctx.fillRect(pad, height - pad - 54 * refScale, 320 * refScale, 46 * refScale);
      ctx.fillStyle = color;
      ctx.font = `600 ${Math.round((clip.fontSize ?? 15) * refScale)}px 'JetBrains Mono', monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(clip.text || 'ALT 420M · HDG 284°', pad + 12 * refScale, height - pad - 46 * refScale);
      if (clip.subtext) {
        ctx.fillStyle = accent;
        ctx.font = `500 ${Math.round(12 * refScale)}px 'JetBrains Mono', monospace`;
        ctx.fillText(clip.subtext, pad + 12 * refScale, height - pad - 24 * refScale);
      }
      break;
    }

    case 'vu-meter': {
      const boxW = 360 * s;
      const boxH = 82 * s;
      const startX = x - boxW / 2;
      const startY = y - boxH / 2;
      const segments = 24;
      const segGap = 3 * s;
      const segW = (boxW - 44 * s - segGap * (segments - 1)) / segments;

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(startX, startY, boxW, boxH, 8 * s);
      ctx.fill();

      const levelL = 0.45 + 0.45 * Math.abs(Math.sin(localTime * 6.8)) * ease;
      const levelR = 0.4 + 0.48 * Math.abs(Math.cos(localTime * 7.4 + 0.6)) * ease;

      [
        { label: 'L', level: levelL, rowY: startY + 34 * s },
        { label: 'R', level: levelR, rowY: startY + 54 * s },
      ].forEach((ch) => {
        ctx.fillStyle = 'rgba(226,232,240,0.8)';
        ctx.font = `600 ${Math.round(11 * s)}px 'JetBrains Mono', monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch.label, startX + 12 * s, ch.rowY + 5 * s);

        const activeSegs = Math.round(ch.level * segments);
        for (let i = 0; i < segments; i++) {
          const sx = startX + 28 * s + i * (segW + segGap);
          const lit = i < activeSegs;
          ctx.fillStyle = lit
            ? i > segments * 0.82
              ? '#EF4444'
              : i > segments * 0.65
                ? '#F59E0B'
                : accent
            : 'rgba(255,255,255,0.1)';
          ctx.fillRect(sx, ch.rowY, segW, 10 * s);
        }
      });

      ctx.fillStyle = color;
      ctx.font = `600 ${Math.round(12 * s)}px 'JetBrains Mono', monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(clip.text || 'MASTER BUS', startX + 12 * s, startY + 10 * s);
      if (clip.subtext) {
        ctx.textAlign = 'right';
        ctx.fillStyle = accent;
        ctx.fillText(clip.subtext, startX + boxW - 12 * s, startY + 10 * s);
      }
      break;
    }

    case 'comparison-bar': {
      const boxW = 420 * s;
      const boxH = 112 * s;
      const leftX = x - boxW / 2;
      const topY = y - boxH / 2;
      const pctA = Math.min(100, parseFloat((clip.text || '84').replace(/[^0-9.]/g, '')) || 84);
      const pctB = Math.min(100, parseFloat((clip.subtext || '38').replace(/[^0-9.]/g, '')) || 38);
      const anim = easeOutExpo(Math.min(1, progress * 2));

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(leftX, topY, boxW, boxH, 10 * s);
      ctx.fill();

      const innerW = boxW - 36 * s;
      const drawRow = (label: string, pct: number, rowY: number, barColor: string) => {
        ctx.fillStyle = color;
        ctx.font = `600 ${Math.round(13 * s)}px ${font}`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(label, leftX + 18 * s, rowY);

        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(leftX + 18 * s, rowY + 20 * s, innerW, 10 * s);
        ctx.fillStyle = barColor;
        ctx.fillRect(leftX + 18 * s, rowY + 20 * s, innerW * (pct / 100) * anim, 10 * s);
      };

      drawRow(clip.text || '84% · OPTION A', pctA, topY + 16 * s, accent);
      drawRow(clip.subtext || '38% · OPTION B', pctB, topY + 62 * s, 'rgba(226,232,240,0.6)');
      break;
    }

    case 'kinetic-rings': {
      ctx.save();
      ctx.translate(x, y);
      for (let i = 0; i < 3; i++) {
        const r = (54 + i * 28) * s * (0.85 + 0.15 * ease);
        const angle = localTime * (i % 2 === 0 ? 1.2 : -0.9) + i;
        ctx.strokeStyle = i === 1 ? accent : 'rgba(248,250,252,0.45)';
        ctx.lineWidth = (i === 1 ? 3 : 1.5) * s;
        ctx.beginPath();
        ctx.arc(0, 0, r, angle, angle + Math.PI * 1.35);
        ctx.stroke();
      }
      ctx.fillStyle = color;
      ctx.font = `700 ${Math.round((clip.fontSize ?? 18) * s)}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(clip.text || 'PULSE', 0, -4 * s);
      if (clip.subtext) {
        ctx.fillStyle = accent;
        ctx.font = `600 ${Math.round(11 * s)}px 'JetBrains Mono', monospace`;
        ctx.fillText(clip.subtext, 0, 16 * s);
      }
      ctx.restore();
      break;
    }

    case 'film-frame': {
      const border = 26 * refScale;
      ctx.strokeStyle = bg;
      ctx.lineWidth = border * 2;
      ctx.strokeRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1 * refScale;
      ctx.strokeRect(border, border, width - border * 2, height - border * 2);

      // Edge film stock labels
      ctx.fillStyle = accent;
      ctx.font = `600 ${Math.round(12 * refScale)}px 'JetBrains Mono', monospace`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(clip.text || 'KODAK 500T', border + 10 * refScale, border / 2);

      if (clip.subtext) {
        ctx.textAlign = 'right';
        ctx.fillStyle = color;
        ctx.fillText(clip.subtext, width - border - 10 * refScale, height - border / 2);
      }
      break;
    }

    case 'split-wipe': {
      // Sweeps smoothly across screen from left to right and clears out
      const sweepIn = clamp01(progress * 2);
      const sweepOut = clamp01((progress - 0.5) * 2);
      const wipeX = sweepOut * width;
      const wipeW = Math.max(0, easeOutExpo(sweepIn) * width - wipeX);

      if (wipeW > 1) {
        ctx.fillStyle = bg;
        ctx.fillRect(wipeX, 0, wipeW, height);
        ctx.fillStyle = accent;
        ctx.fillRect(wipeX + wipeW - 8 * refScale, 0, 8 * refScale, height);

        if (clip.text && progress > 0.2 && progress < 0.78) {
          ctx.fillStyle = color;
          ctx.font = `800 ${Math.round((clip.fontSize ?? 44) * s)}px ${font}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(clip.text, width / 2, height / 2);
        }
      }
      break;
    }

    case 'kinetic-banner': {
      const bandH = 128 * s;
      const bandW = width * ease;
      ctx.fillStyle = bg;
      ctx.fillRect((width - bandW) / 2, y - bandH / 2, bandW, bandH);

      ctx.fillStyle = color;
      ctx.font = `800 ${Math.round((clip.fontSize ?? 48) * s)}px ${font}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(clip.text || 'SECTION', width / 2, y - 6 * s);

      if (clip.subtext) {
        ctx.globalAlpha *= 0.85;
        ctx.font = `600 ${Math.round(13 * s)}px 'JetBrains Mono', monospace`;
        ctx.fillText(clip.subtext, width / 2, y + 34 * s);
      }
      break;
    }

    case 'corner-badge':
    default: {
      const label = clip.text || clip.name;
      const sub = clip.subtext || '';
      const tSize = Math.round((clip.fontSize ?? 17) * s);
      ctx.font = `700 ${tSize}px ${font}`;
      const textW = Math.max(ctx.measureText(label).width, sub ? ctx.measureText(sub).width * 0.85 : 0);
      const boxW = textW + 36 * s;
      const boxH = sub ? tSize * 2.6 + 18 * s : tSize * 2 + 10 * s;
      const drawX = x - boxW / 2;
      const drawY = y - boxH / 2;

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(drawX, drawY, boxW * ease, boxH, 7 * s);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.fillRect(drawX, drawY, boxW * ease, 2.5 * s);

      ctx.fillStyle = color;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(label, drawX + 16 * s, drawY + 11 * s);
      if (sub) {
        ctx.fillStyle = 'rgba(203,213,225,0.85)';
        ctx.font = `500 ${Math.round(tSize * 0.72)}px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillText(sub, drawX + 16 * s, drawY + 15 * s + tSize);
      }
      break;
    }
  }

  ctx.restore();
}

function drawTextTitle(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  width: number,
  height: number,
  localTime: number,
  inFactor: number,
  fadeEnv: number
) {
  const refScale = Math.min(width, height) / 720;
  const s = refScale * (clip.scale ?? 1);
  const rawText = clip.text || '';
  const displayText = clip.uppercase ? rawText.toUpperCase() : rawText;
  const subText = clip.subtext ? (clip.uppercase ? clip.subtext.toUpperCase() : clip.subtext) : '';
  const x = ((clip.x ?? 50) / 100) * width;
  const y = ((clip.y ?? 50) / 100) * height;
  const fontSize = Math.round((clip.fontSize ?? 64) * s);
  const fontWeight = clip.fontWeight ?? 700;
  const fontFamily = clip.fontFamily ?? "'Syne', sans-serif";
  const ease = easeOutExpo(inFactor);

  ctx.save();
  ctx.globalAlpha = (clip.opacity ?? 1) * fadeEnv;

  let offsetY = 0;
  let offsetX = 0;
  let animScale = 1;
  let visibleText = displayText;

  switch (clip.animation) {
    case 'fade-up':
      offsetY = (1 - ease) * 32 * s;
      break;
    case 'pop-bounce':
      animScale = 0.65 + 0.35 * easeOutBack(inFactor);
      break;
    case 'kinetic-scale':
      animScale = 1.24 - 0.24 * ease;
      break;
    case 'slide-mask':
      offsetY = (1 - ease) * 44 * s;
      break;
    case 'typewriter': {
      const chars = Math.max(1, Math.floor(displayText.length * Math.min(1, localTime / Math.min(1.4, clip.duration * 0.65))));
      visibleText = displayText.slice(0, chars);
      break;
    }
    case 'blur-reveal':
      if (inFactor < 0.99) {
        ctx.filter = `blur(${Math.round((1 - ease) * 10)}px)`;
      }
      break;
    case 'glitch-in':
      if (inFactor < 0.95) {
        offsetX = Math.sin(localTime * 90) * (1 - inFactor) * 18 * s;
      }
      break;
  }

  ctx.translate(x + offsetX, y + offsetY);
  ctx.scale(animScale, animScale);

  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const metrics = ctx.measureText(visibleText);
  const textW = Math.min(width * 0.9, metrics.width);

  // Optional background box
  if ((clip.bgOpacity ?? 0) > 0.02) {
    const padX = 26 * s;
    const padY = 16 * s;
    ctx.fillStyle = hexToRgba(clip.bgColor ?? '#090A0D', clip.bgOpacity ?? 0.7);
    ctx.beginPath();
    ctx.roundRect(-textW / 2 - padX, -fontSize / 2 - padY, textW + padX * 2, fontSize + padY * 2 + (subText ? 26 * s : 0), 8 * s);
    ctx.fill();
  }

  // Glitch RGB split channels
  if (clip.animation === 'glitch-in' && (inFactor < 0.95 || Math.sin(localTime * 11) > 0.92)) {
    const jitter = 4 * s;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.75)';
    ctx.fillText(visibleText, -jitter, 0, width * 0.9);
    ctx.fillStyle = 'rgba(244, 63, 94, 0.75)';
    ctx.fillText(visibleText, jitter, 0, width * 0.9);
  }

  if ((clip.shadowBlur ?? 0) > 0) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
    ctx.shadowBlur = (clip.shadowBlur ?? 18) * s;
    ctx.shadowOffsetY = 4 * s;
  }

  if ((clip.strokeWidth ?? 0) > 0) {
    ctx.lineWidth = (clip.strokeWidth ?? 0) * s;
    ctx.strokeStyle = clip.strokeColor ?? '#090A0D';
    ctx.lineJoin = 'round';
    ctx.strokeText(visibleText, 0, 0, width * 0.9);
  }

  ctx.fillStyle = clip.color ?? '#FFFFFF';
  ctx.fillText(visibleText, 0, 0, width * 0.9);

  if (subText) {
    ctx.shadowBlur = 8 * s;
    const subSize = Math.max(13, Math.round(fontSize * 0.27));
    ctx.font = `600 ${subSize}px 'JetBrains Mono', monospace`;
    ctx.fillStyle = clip.accentColor ?? '#F59E0B';
    ctx.fillText(subText, 0, fontSize * 0.68, width * 0.85);
  }

  ctx.restore();
}

function drawAnimatedCaption(
  ctx: CanvasRenderingContext2D,
  clip: TimelineClip,
  width: number,
  height: number,
  localTime: number,
  progress: number,
  inFactor: number,
  fadeEnv: number
) {
  const refScale = Math.min(width, height) / 720;
  const s = refScale * (clip.scale ?? 1);
  const raw = clip.text || '';
  const words = (clip.uppercase ? raw.toUpperCase() : raw).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return;

  const fontSize = Math.round((clip.fontSize ?? 44) * s);
  const fontWeight = clip.fontWeight ?? 700;
  const fontFamily = clip.fontFamily ?? "'Anton', sans-serif";
  const x = ((clip.x ?? 50) / 100) * width;
  const y = ((clip.y ?? 80) / 100) * height;
  const activeIdx = Math.min(words.length - 1, Math.floor(progress * words.length));

  ctx.save();
  ctx.globalAlpha = (clip.opacity ?? 1) * fadeEnv;
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  // Wrap into at most 2 crisp lines within 84% of canvas width
  const maxLineW = width * 0.84;
  const spaceW = ctx.measureText(' ').width * 1.15;
  const lines: { word: string; idx: number; w: number }[][] = [[]];
  let currentW = 0;

  words.forEach((word, idx) => {
    const w = ctx.measureText(word).width;
    if (lines[lines.length - 1].length > 0 && currentW + spaceW + w > maxLineW) {
      lines.push([]);
      currentW = 0;
    }
    lines[lines.length - 1].push({ word, idx, w });
    currentW += (lines[lines.length - 1].length > 1 ? spaceW : 0) + w;
  });

  const lineHeight = fontSize * 1.28;
  const totalH = lines.length * lineHeight;

  // Optional caption strip background
  if ((clip.bgOpacity ?? 0) > 0.02) {
    const widest = Math.max(
      ...lines.map((line) => line.reduce((sum, item, i) => sum + item.w + (i > 0 ? spaceW : 0), 0))
    );
    const padX = 24 * s;
    const padY = 12 * s;
    ctx.fillStyle = hexToRgba(clip.bgColor ?? '#090A0D', clip.bgOpacity ?? 0.78);
    ctx.beginPath();
    ctx.roundRect(x - widest / 2 - padX, y - totalH / 2 - padY, widest + padX * 2, totalH + padY * 2, 10 * s);
    ctx.fill();
  }

  const baseEnterOffset = clip.animation === 'fade-up' ? (1 - easeOutExpo(inFactor)) * 18 * s : 0;

  lines.forEach((line, lineIndex) => {
    const lineW = line.reduce((sum, item, i) => sum + item.w + (i > 0 ? spaceW : 0), 0);
    let cursorX = x - lineW / 2;
    const lineY = y - totalH / 2 + lineIndex * lineHeight + lineHeight / 2 + baseEnterOffset;

    for (const item of line) {
      const isActive = clip.highlightWord && item.idx === activeIdx;
      const isPast = clip.highlightWord && item.idx < activeIdx;

      ctx.save();
      const wordCenterX = cursorX + item.w / 2;
      ctx.translate(wordCenterX, lineY);

      if (isActive && (clip.animation === 'pop-bounce' || clip.animation === 'karaoke-word')) {
        const wordSlot = clip.duration / words.length;
        const wordElapsed = localTime - item.idx * wordSlot;
        const pop = 1 + 0.14 * Math.exp(-9 * Math.max(0, wordElapsed));
        ctx.scale(pop, pop);
      }

      // Karaoke highlight plate behind active word
      if (isActive && clip.animation === 'karaoke-word') {
        ctx.fillStyle = clip.accentColor ?? '#F59E0B';
        ctx.beginPath();
        ctx.roundRect(-item.w / 2 - 8 * s, -fontSize * 0.56, item.w + 16 * s, fontSize * 1.12, 6 * s);
        ctx.fill();
      }

      ctx.textAlign = 'center';
      if ((clip.shadowBlur ?? 0) > 0) {
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = (clip.shadowBlur ?? 12) * s;
        ctx.shadowOffsetY = 3 * s;
      }

      if ((clip.strokeWidth ?? 0) > 0 && !(isActive && clip.animation === 'karaoke-word')) {
        ctx.lineWidth = (clip.strokeWidth ?? 4) * s;
        ctx.strokeStyle = clip.strokeColor ?? '#090A0D';
        ctx.lineJoin = 'round';
        ctx.strokeText(item.word, 0, 0);
      }

      if (isActive && clip.animation === 'karaoke-word') {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#090A0D';
      } else if (isActive) {
        ctx.fillStyle = clip.accentColor ?? '#F59E0B';
      } else if (isPast && clip.highlightWord) {
        ctx.fillStyle = clip.color ?? '#FFFFFF';
      } else {
        ctx.fillStyle = clip.color ?? '#FFFFFF';
      }

      ctx.fillText(item.word, 0, 0);
      ctx.restore();

      cursorX += item.w + spaceW;
    }
  });

  ctx.restore();
}

export interface AfterEffectRenderInput {
  ctx: CanvasRenderingContext2D;
  kind: AfterEffectKind;
  width: number;
  height: number;
  localTime: number;
  progress: number;
  fadeEnv: number;
  intensity: number;
  speed: number;
  accentColor: string;
  secondaryColor: string;
}

export function drawAfterEffectLayer(input: AfterEffectRenderInput): void {
  const { ctx, kind, width, height, localTime, progress, fadeEnv, intensity, speed, accentColor, secondaryColor } = input;
  const strength = clamp01(intensity / 100) * clamp01(fadeEnv);
  if (strength <= 0.005) return;

  const t = localTime * Math.max(0.2, speed);
  const ref = Math.min(width, height) / 720;

  ctx.save();

  switch (kind) {
    case 'cc-light-sweep': {
      const cycle = ((t * 0.45) % 1.35) - 0.175;
      const sweepX = width * (cycle * 1.4 - 0.2);
      const bandW = width * 0.24;
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = strength * 0.85;
      ctx.translate(sweepX, height * 0.5);
      ctx.rotate(-0.42);
      const grad = ctx.createLinearGradient(-bandW, 0, bandW, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.35, hexToRgba(secondaryColor, 0.35));
      grad.addColorStop(0.5, hexToRgba(accentColor, 0.92));
      grad.addColorStop(0.65, hexToRgba(secondaryColor, 0.35));
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-bandW, -height * 1.2, bandW * 2, height * 2.4);
      break;
    }

    case 'anamorphic-flare': {
      const cx = width * (0.28 + 0.44 * (0.5 + 0.5 * Math.sin(t * 0.85)));
      const cy = height * (0.34 + 0.16 * Math.cos(t * 0.6));
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = strength * 0.92;

      // Wide horizontal anamorphic streak
      const streak = ctx.createLinearGradient(0, cy, width, cy);
      streak.addColorStop(0, 'rgba(0,0,0,0)');
      streak.addColorStop(Math.max(0.05, cx / width - 0.32), hexToRgba(accentColor, 0.18));
      streak.addColorStop(clamp01(cx / width), hexToRgba('#FFFFFF', 0.95));
      streak.addColorStop(Math.min(0.95, cx / width + 0.32), hexToRgba(accentColor, 0.18));
      streak.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = streak;
      ctx.fillRect(0, cy - 5 * ref, width, 10 * ref);

      // Soft core halo
      const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 160 * ref);
      core.addColorStop(0, hexToRgba('#FFFFFF', 0.88));
      core.addColorStop(0.25, hexToRgba(accentColor, 0.55));
      core.addColorStop(0.65, hexToRgba(secondaryColor, 0.14));
      core.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, width, height);

      // Secondary opposite ghost rings
      for (let i = 1; i <= 3; i++) {
        const gx = width - cx + (cx - width * 0.5) * (0.35 * i);
        const gy = height - cy + (cy - height * 0.5) * (0.35 * i);
        const r = (18 + i * 16) * ref;
        ctx.strokeStyle = hexToRgba(i === 2 ? secondaryColor : accentColor, 0.28);
        ctx.lineWidth = 2 * ref;
        ctx.beginPath();
        ctx.arc(gx, gy, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      break;
    }

    case 'deep-glow': {
      ctx.globalCompositeOperation = 'screen';
      const pulse = 0.82 + 0.18 * Math.sin(t * 2.1);
      ctx.globalAlpha = strength * 0.65 * pulse;
      const gx = width * (0.5 + 0.12 * Math.sin(t * 0.7));
      const gy = height * (0.48 + 0.08 * Math.cos(t * 0.5));
      const outer = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(width, height) * 0.62);
      outer.addColorStop(0, hexToRgba(accentColor, 0.72));
      outer.addColorStop(0.45, hexToRgba(secondaryColor, 0.28));
      outer.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = outer;
      ctx.fillRect(0, 0, width, height);
      break;
    }

    case 'saber-energy': {
      const pad = 20 * ref;
      const rx = pad;
      const ry = pad;
      const rw = width - pad * 2;
      const rh = height - pad * 2;
      const perim = 2 * (rw + rh);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = strength;

      // Outer luminous aura
      ctx.shadowColor = accentColor;
      ctx.shadowBlur = 26 * ref;
      ctx.strokeStyle = hexToRgba(accentColor, 0.85);
      ctx.lineWidth = 6 * ref;
      ctx.setLineDash([perim * 0.34, perim * 0.16]);
      ctx.lineDashOffset = -(t * perim * 0.28);
      ctx.strokeRect(rx, ry, rw, rh);

      // Opposite secondary energy stream
      ctx.shadowColor = secondaryColor;
      ctx.strokeStyle = hexToRgba(secondaryColor, 0.75);
      ctx.lineWidth = 4 * ref;
      ctx.lineDashOffset = -(t * perim * 0.28) + perim * 0.5;
      ctx.strokeRect(rx, ry, rw, rh);

      // Hot white plasma core
      ctx.shadowBlur = 8 * ref;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 1.8 * ref;
      ctx.lineDashOffset = -(t * perim * 0.28);
      ctx.strokeRect(rx, ry, rw, rh);
      break;
    }

    case 'rgb-prism-split': {
      const offset = (6 + 10 * Math.abs(Math.sin(t * 3.8))) * ref * strength;
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = strength * 0.42;

      // Left crimson edge refraction & right cyan edge refraction
      const leftGrad = ctx.createLinearGradient(0, 0, width * 0.32, 0);
      leftGrad.addColorStop(0, hexToRgba(accentColor, 0.78));
      leftGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = leftGrad;
      ctx.fillRect(0, 0, width * 0.32, height);

      const rightGrad = ctx.createLinearGradient(width, 0, width * 0.68, 0);
      rightGrad.addColorStop(0, hexToRgba(secondaryColor, 0.78));
      rightGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rightGrad;
      ctx.fillRect(width * 0.68, 0, width * 0.32, height);

      // Kinetic RGB split scan bars
      for (let i = 0; i < 4; i++) {
        const y = ((Math.sin(t * 2.9 + i * 2.1) * 0.5 + 0.5) * height) % height;
        const h = (4 + (i % 3) * 4) * ref;
        ctx.fillStyle = hexToRgba(accentColor, 0.45);
        ctx.fillRect(-offset, y, width, h);
        ctx.fillStyle = hexToRgba(secondaryColor, 0.45);
        ctx.fillRect(offset, y + 2 * ref, width, h);
      }
      break;
    }

    case 'radial-zoom-blur': {
      ctx.globalCompositeOperation = 'screen';
      const cx = width * 0.5;
      const cy = height * 0.5;
      const rays = 36;
      const maxR = Math.hypot(width, height) * 0.6;
      const innerR = Math.min(width, height) * 0.18;
      ctx.translate(cx, cy);
      for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * Math.PI * 2 + Math.sin(t * 1.4 + i) * 0.03;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 4.2 + i * 1.7));
        const r0 = innerR + (pulse * 40 * ref);
        ctx.strokeStyle = hexToRgba(i % 3 === 0 ? accentColor : secondaryColor, strength * 0.38 * pulse);
        ctx.lineWidth = (1.5 + (i % 3)) * ref;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * r0, Math.sin(angle) * r0);
        ctx.lineTo(Math.cos(angle) * maxR, Math.sin(angle) * maxR);
        ctx.stroke();
      }
      break;
    }

    case 'vhs-tracking-glitch': {
      ctx.globalAlpha = strength * 0.78;
      const barY = ((t * 0.32) % 1.2 - 0.1) * height;
      const barH = 34 * ref;
      // Rolling VHS tracking static band
      const bandGrad = ctx.createLinearGradient(0, barY, 0, barY + barH);
      bandGrad.addColorStop(0, 'rgba(255,255,255,0)');
      bandGrad.addColorStop(0.35, hexToRgba(secondaryColor, 0.38));
      bandGrad.addColorStop(0.5, 'rgba(255,255,255,0.65)');
      bandGrad.addColorStop(0.65, hexToRgba(accentColor, 0.38));
      bandGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(0, barY, width, barH);

      // Horizontal tracking noise ticks
      for (let i = 0; i < 24; i++) {
        const nx = ((Math.sin(t * 23 + i * 11.7) * 0.5 + 0.5) * width);
        const ny = barY + ((i * 19) % Math.max(8, Math.round(barH)));
        const nw = (18 + (i % 5) * 26) * ref;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.7)' : hexToRgba(accentColor, 0.55);
        ctx.fillRect(nx, ny, nw, 2 * ref);
      }

      // Bottom tape head-switch static edge
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(0, height - 10 * ref, width, 10 * ref);
      break;
    }

    case 'film-burn-leak': {
      ctx.globalCompositeOperation = 'screen';
      const swell = Math.sin(Math.min(1, progress) * Math.PI);
      const alpha = strength * (0.35 + 0.65 * swell);
      ctx.globalAlpha = alpha;

      const x1 = width * (0.12 + 0.25 * Math.sin(t * 1.1));
      const y1 = height * (0.25 + 0.2 * Math.cos(t * 0.9));
      const g1 = ctx.createRadialGradient(x1, y1, 0, x1, y1, width * 0.58);
      g1.addColorStop(0, hexToRgba('#FFFBEB', 0.9));
      g1.addColorStop(0.28, hexToRgba(accentColor, 0.72));
      g1.addColorStop(0.65, hexToRgba(secondaryColor, 0.34));
      g1.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      const x2 = width * (0.88 - 0.18 * Math.cos(t * 1.3));
      const y2 = height * 0.78;
      const g2 = ctx.createRadialGradient(x2, y2, 0, x2, y2, width * 0.45);
      g2.addColorStop(0, hexToRgba(accentColor, 0.68));
      g2.addColorStop(0.55, hexToRgba(secondaryColor, 0.24));
      g2.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);
      break;
    }

    case 'cinema-dust-particles': {
      ctx.globalCompositeOperation = 'screen';
      const count = 42;
      for (let i = 0; i < count; i++) {
        const seed = i * 137.508;
        const px = ((Math.sin(seed) * 0.5 + 0.5) * width + t * (12 + (i % 5) * 6)) % (width + 40) - 20;
        const py = ((Math.cos(seed * 1.3) * 0.5 + 0.5) * height + Math.sin(t * 0.9 + i) * 24 * ref) % height;
        const r = (2 + (i % 7) * 2.4) * ref;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + seed));
        const g = ctx.createRadialGradient(px, py, 0, px, py, r * 2.2);
        g.addColorStop(0, hexToRgba(i % 3 === 0 ? accentColor : secondaryColor, strength * 0.72 * twinkle));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'cc-snowfall': {
      ctx.globalCompositeOperation = 'screen';
      const count = 64;
      for (let i = 0; i < count; i++) {
        const depth = 0.4 + (i % 4) * 0.25;
        const baseX = ((i * 73.13) % 100) / 100 * width;
        const baseY = ((i * 41.79) % 100) / 100 * height;
        const x = (baseX + Math.sin(t * 1.4 * depth + i) * 26 * ref + t * 18 * depth) % (width + 20);
        const y = (baseY + t * 95 * depth * ref) % (height + 20);
        const r = (1.8 + depth * 3.4) * ref;
        ctx.fillStyle = hexToRgba(i % 3 === 0 ? secondaryColor : accentColor, strength * (0.35 + depth * 0.45));
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'cc-rainfall': {
      ctx.globalCompositeOperation = 'screen';
      const count = 78;
      ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const depth = 0.5 + (i % 4) * 0.22;
        const x = (((i * 61.7) % 100) / 100 * width + t * 90 * depth * ref) % (width + 40) - 20;
        const y = (((i * 29.3) % 100) / 100 * height + t * 540 * depth * ref) % (height + 80) - 40;
        const len = (18 + depth * 28) * ref;
        ctx.strokeStyle = hexToRgba(i % 4 === 0 ? secondaryColor : accentColor, strength * 0.48 * depth);
        ctx.lineWidth = (0.9 + depth * 0.7) * ref;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + len * 0.18, y + len);
        ctx.stroke();
      }
      break;
    }

    case 'halftone-dots': {
      ctx.globalCompositeOperation = 'overlay';
      const step = Math.max(10, Math.round(16 * ref));
      const pulse = 0.72 + 0.28 * Math.sin(t * 2.4);
      ctx.fillStyle = hexToRgba(accentColor, strength * 0.48);
      for (let y = step * 0.5; y < height; y += step) {
        const rowShift = ((Math.round(y / step) % 2) * step) * 0.5;
        for (let x = rowShift; x < width; x += step) {
          const dist = Math.hypot((x - width * 0.5) / width, (y - height * 0.5) / height);
          const r = Math.max(1, (step * 0.28) * (0.45 + dist * 0.9) * pulse);
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'crt-phosphor-grid': {
      ctx.globalAlpha = strength * 0.55;
      // Fine horizontal scanlines
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      const pitch = Math.max(3, Math.round(4 * ref));
      for (let y = 0; y < height; y += pitch) {
        ctx.fillRect(0, y, width, Math.max(1, pitch * 0.4));
      }
      // Subtle vertical RGB phosphor columns
      ctx.globalCompositeOperation = 'screen';
      const colW = Math.max(4, Math.round(8 * ref));
      ctx.fillStyle = hexToRgba(accentColor, 0.14);
      for (let x = 0; x < width; x += colW * 2) {
        ctx.fillRect(x, 0, 1.5, height);
      }
      // Rolling CRT refresh hum bar
      const humY = ((t * 0.55) % 1.2 - 0.1) * height;
      const hum = ctx.createLinearGradient(0, humY, 0, humY + 64 * ref);
      hum.addColorStop(0, 'rgba(255,255,255,0)');
      hum.addColorStop(0.5, hexToRgba(secondaryColor, 0.24));
      hum.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = hum;
      ctx.fillRect(0, humY, width, 64 * ref);
      break;
    }

    case 'vegas-stroke-chase': {
      const pad = 26 * ref;
      const rw = width - pad * 2;
      const rh = height - pad * 2;
      const perim = 2 * (rw + rh);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = strength;
      ctx.lineCap = 'round';
      ctx.shadowColor = accentColor;
      ctx.shadowBlur = 18 * ref;
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 4.5 * ref;
      ctx.setLineDash([perim * 0.14, perim * 0.36]);
      ctx.lineDashOffset = -(t * perim * 0.42);
      ctx.strokeRect(pad, pad, rw, rh);

      ctx.shadowColor = secondaryColor;
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 2.5 * ref;
      ctx.lineDashOffset = -(t * perim * 0.42) + perim * 0.25;
      ctx.strokeRect(pad, pad, rw, rh);
      break;
    }

    case 'strobe-shutter': {
      const freq = 6.5;
      const strobe = Math.sin(t * freq * Math.PI) > 0.55 ? 1 : 0;
      if (strobe) {
        ctx.globalCompositeOperation = 'screen';
        ctx.globalAlpha = strength * 0.52;
        const g = ctx.createRadialGradient(width * 0.5, height * 0.5, 0, width * 0.5, height * 0.5, width * 0.72);
        g.addColorStop(0, accentColor);
        g.addColorStop(1, hexToRgba(secondaryColor, 0.25));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }
      break;
    }

    case 'digital-glitch-blocks': {
      const stepTime = Math.floor(t * 10);
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = strength * 0.78;
      for (let i = 0; i < 14; i++) {
        const hSeed = Math.sin(stepTime * 19.3 + i * 7.13);
        if (hSeed < -0.15) continue;
        const bx = ((Math.sin(stepTime * 3.7 + i * 29.1) * 0.5 + 0.5) * width * 0.85);
        const by = ((Math.cos(stepTime * 5.1 + i * 17.7) * 0.5 + 0.5) * height * 0.9);
        const bw = (36 + (i % 5) * 44) * ref;
        const bh = (6 + (i % 4) * 9) * ref;
        ctx.fillStyle = i % 2 === 0 ? hexToRgba(accentColor, 0.52) : hexToRgba(secondaryColor, 0.52);
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(bx + 4 * ref, by, bw * 0.35, 2 * ref);
      }
      break;
    }

    case 'lens-iris-vignette': {
      const openFactor = 0.55 + 0.25 * Math.sin(t * 1.1);
      const innerR = Math.min(width, height) * (0.28 + openFactor * 0.24);
      const outerR = Math.hypot(width, height) * 0.58;
      const grad = ctx.createRadialGradient(width * 0.5, height * 0.5, innerR, width * 0.5, height * 0.5, outerR);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.75, hexToRgba(secondaryColor, strength * 0.78));
      grad.addColorStop(1, hexToRgba(secondaryColor, strength * 0.96));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Subtle optical aperture ring highlight
      ctx.strokeStyle = hexToRgba(accentColor, strength * 0.32);
      ctx.lineWidth = 1.5 * ref;
      ctx.beginPath();
      ctx.arc(width * 0.5, height * 0.5, innerR * 1.04, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'prism-light-refraction': {
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = strength * 0.65;
      const shift = Math.sin(t * 0.9) * width * 0.08;
      const bands = [
        { x: width * 0.14 + shift, color: '#38BDF8' },
        { x: width * 0.19 + shift, color: '#A855F7' },
        { x: width * 0.82 - shift, color: '#F59E0B' },
        { x: width * 0.87 - shift, color: '#F43F5E' },
      ];
      for (const b of bands) {
        ctx.save();
        ctx.translate(b.x, height * 0.5);
        ctx.rotate(0.28);
        const g = ctx.createLinearGradient(-48 * ref, 0, 48 * ref, 0);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, hexToRgba(b.color, 0.62));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(-48 * ref, -height, 96 * ref, height * 2);
        ctx.restore();
      }
      break;
    }

    case 'cinema-flash-transition': {
      ctx.globalCompositeOperation = 'screen';
      const peak = Math.pow(Math.sin(Math.min(1, progress) * Math.PI), 1.6);
      const flash = strength * (0.2 + 0.8 * peak);
      const g = ctx.createRadialGradient(width * 0.5, height * 0.5, 0, width * 0.5, height * 0.5, Math.max(width, height) * 0.7);
      g.addColorStop(0, hexToRgba(accentColor, flash));
      g.addColorStop(0.6, hexToRgba(secondaryColor, flash * 0.65));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      break;
    }

    case 'echo-trail-rings': {
      ctx.globalCompositeOperation = 'screen';
      const cx = width * 0.5;
      const cy = height * 0.5;
      for (let i = 0; i < 6; i++) {
        const phase = ((t * 0.55) + i / 6) % 1;
        const rw = width * (0.22 + phase * 0.76);
        const rh = height * (0.22 + phase * 0.76);
        const alpha = (1 - phase) * strength * 0.68;
        ctx.strokeStyle = hexToRgba(i % 2 === 0 ? accentColor : secondaryColor, alpha);
        ctx.lineWidth = (2.8 - phase * 1.8) * ref;
        ctx.strokeRect(cx - rw * 0.5, cy - rh * 0.5, rw, rh);
      }
      break;
    }
  }

  ctx.restore();
}

