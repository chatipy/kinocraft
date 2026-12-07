import { SfxKind } from '../types/studio';

export interface SfxRenderParams {
  kind: SfxKind;
  duration?: number;
  pitch?: number;
  filterCutoff?: number;
  reverbMix?: number;
  volume?: number;
}

class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private bufferCache = new Map<string, AudioBuffer>();

  public getContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public synthesizeBuffer(params: SfxRenderParams): AudioBuffer {
    const pitch = params.pitch ?? 1.0;
    const cutoff = params.filterCutoff ?? 3500;
    const reverb = params.reverbMix ?? 0.25;
    const volume = params.volume ?? 0.85;
    const duration = Math.max(0.1, params.duration ?? this.defaultDuration(params.kind));

    const cacheKey = `${params.kind}|${duration.toFixed(2)}|${pitch.toFixed(2)}|${Math.round(cutoff)}|${reverb.toFixed(2)}|${volume.toFixed(2)}`;
    const cached = this.bufferCache.get(cacheKey);
    if (cached) return cached;

    const sampleRate = 44100;
    const totalLength = Math.floor(sampleRate * (duration + reverb * 0.6));
    const ctx = this.getContext();
    const buffer = ctx.createBuffer(2, totalLength, sampleRate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    // Deterministic seeded noise so waveforms remain repeatable
    let seed = params.kind.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 1337);
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return ((seed - 1) / 2147483646) * 2 - 1;
    };

    // Simple 1-pole lowpass state for filter shaping
    const rc = 1 / (2 * Math.PI * Math.max(120, Math.min(14000, cutoff)));
    const dt = 1 / sampleRate;
    const alpha = dt / (rc + dt);
    let lpL = 0;
    let lpR = 0;

    const coreSamples = Math.floor(sampleRate * duration);

    for (let i = 0; i < totalLength; i++) {
      const t = i / sampleRate;
      const u = Math.min(1, i / Math.max(1, coreSamples));
      let sL = 0;
      let sR = 0;

      if (i < coreSamples) {
        switch (params.kind) {
          case 'whoosh': {
            const env = Math.sin(Math.PI * u) ** 1.6;
            const sweepFreq = (140 + 680 * Math.sin(Math.PI * u)) * pitch;
            const noise = nextRand();
            const tone = Math.sin(2 * Math.PI * sweepFreq * t) * 0.16;
            sL = (noise * 0.82 + tone) * env;
            sR = (nextRand() * 0.82 + Math.sin(2 * Math.PI * sweepFreq * 1.01 * t) * 0.16) * env;
            break;
          }
          case 'whip-pan': {
            const env = Math.pow(Math.sin(Math.PI * u), 1.2) * (1 - u * 0.25);
            const freq = (240 + 1800 * Math.pow(u, 0.7)) * pitch;
            const n = nextRand() * 0.75 + Math.sin(2 * Math.PI * freq * t) * 0.35;
            sL = n * env;
            sR = (nextRand() * 0.72 + Math.sin(2 * Math.PI * freq * 1.03 * t) * 0.35) * env;
            break;
          }
          case 'sub-boom': {
            const env = Math.exp(-3.4 * u) * Math.min(1, t / 0.008);
            const freq = (118 * Math.exp(-4.2 * u) + 34) * pitch;
            const body = Math.sin(2 * Math.PI * freq * t);
            const punch = Math.sin(2 * Math.PI * 190 * pitch * t) * Math.exp(-26 * u) * 0.6;
            const rumble = nextRand() * 0.2 * Math.exp(-6 * u);
            sL = Math.tanh((body + punch + rumble) * 1.35) * env;
            sR = sL;
            break;
          }
          case 'braaam': {
            const env = Math.min(1, u / 0.08) * Math.pow(1 - u, 1.35);
            const base = 55 * pitch;
            const saw1 = ((t * base) % 1) * 2 - 1;
            const saw2 = ((t * base * 1.008) % 1) * 2 - 1;
            const saw3 = ((t * base * 2.003) % 1) * 2 - 1;
            const sub = Math.sin(2 * Math.PI * base * t);
            sL = Math.tanh((saw1 * 0.45 + saw2 * 0.4 + saw3 * 0.25 + sub * 0.6) * 1.2) * env;
            sR = Math.tanh((saw2 * 0.45 + saw1 * 0.4 + saw3 * 0.25 + sub * 0.6) * 1.2) * env;
            break;
          }
          case 'glitch-zap': {
            const step = Math.floor(u * 14);
            const freq = (280 + ((step * 317) % 1400)) * pitch;
            const gate = step % 3 === 1 ? 0.2 : 1;
            const env = (1 - u) * gate;
            const sq = Math.sign(Math.sin(2 * Math.PI * freq * t));
            sL = (sq * 0.55 + nextRand() * 0.45) * env;
            sR = (Math.sign(Math.sin(2 * Math.PI * freq * 1.06 * t)) * 0.55 + nextRand() * 0.45) * env;
            break;
          }
          case 'tape-rewind': {
            const env = Math.sin(Math.PI * u) ** 0.7;
            const freq = (360 + 2100 * u * u) * pitch;
            const flutter = 1 + 0.22 * Math.sin(2 * Math.PI * 28 * t);
            sL = (Math.sin(2 * Math.PI * freq * flutter * t) * 0.5 + nextRand() * 0.35) * env;
            sR = (Math.sin(2 * Math.PI * freq * 1.02 * flutter * t) * 0.5 + nextRand() * 0.35) * env;
            break;
          }
          case 'riser': {
            const env = Math.pow(u, 2.2) * (1 - Math.max(0, (u - 0.94) / 0.06));
            const freq = (110 + 980 * Math.pow(u, 2.1)) * pitch;
            const tone1 = Math.sin(2 * Math.PI * freq * t);
            const tone2 = Math.sin(2 * Math.PI * freq * 1.5 * t) * 0.5;
            const air = nextRand() * 0.45 * u;
            sL = (tone1 * 0.55 + tone2 * 0.35 + air) * env;
            sR = (Math.sin(2 * Math.PI * freq * 1.012 * t) * 0.55 + tone2 * 0.35 + nextRand() * 0.45 * u) * env;
            break;
          }
          case 'ui-pop': {
            const env = Math.exp(-14 * u) * Math.min(1, t / 0.003);
            const freq = (420 + 520 * Math.exp(-16 * u)) * pitch;
            sL = Math.sin(2 * Math.PI * freq * t) * env;
            sR = sL;
            break;
          }
          case 'shutter': {
            const click1 = u < 0.14 ? Math.exp(-38 * u) : 0;
            const click2 = u > 0.42 && u < 0.65 ? Math.exp(-42 * (u - 0.42)) * 0.72 : 0;
            const mech = Math.sin(2 * Math.PI * 1850 * pitch * t) * 0.35 + nextRand() * 0.85;
            sL = mech * (click1 + click2);
            sR = (Math.sin(2 * Math.PI * 1920 * pitch * t) * 0.35 + nextRand() * 0.85) * (click1 + click2);
            break;
          }
          case 'chime': {
            const env = Math.exp(-4.2 * u) * Math.min(1, t / 0.005);
            const f = 880 * pitch;
            const h1 = Math.sin(2 * Math.PI * f * t);
            const h2 = Math.sin(2 * Math.PI * f * 2.0 * t) * 0.38 * Math.exp(-2 * u);
            const h3 = Math.sin(2 * Math.PI * f * 3.01 * t) * 0.18 * Math.exp(-4 * u);
            sL = (h1 + h2 + h3) * 0.65 * env;
            sR = (Math.sin(2 * Math.PI * f * 1.003 * t) + h2 + h3) * 0.65 * env;
            break;
          }
          case 'keystroke': {
            const env = Math.exp(-26 * u);
            const transient = nextRand() * 0.9 + Math.sin(2 * Math.PI * 2400 * pitch * t) * 0.45;
            sL = transient * env;
            sR = transient * env;
            break;
          }
          case 'metal-slam': {
            const env = Math.exp(-4.5 * u) * Math.min(1, t / 0.004);
            const f = 190 * pitch;
            const clang =
              Math.sin(2 * Math.PI * f * t) +
              Math.sin(2 * Math.PI * f * 2.76 * t) * 0.6 +
              Math.sin(2 * Math.PI * f * 5.41 * t) * 0.4;
            const impact = nextRand() * Math.exp(-20 * u) * 0.9;
            sL = Math.tanh((clang * 0.45 + impact) * 1.2) * env;
            sR = Math.tanh((clang * 0.45 + nextRand() * Math.exp(-20 * u) * 0.9) * 1.2) * env;
            break;
          }
          case 'reverse-swell': {
            const env = Math.pow(u, 3.2) * (u > 0.96 ? (1 - u) / 0.04 : 1);
            const shimmer =
              Math.sin(2 * Math.PI * 620 * pitch * t) * 0.25 +
              Math.sin(2 * Math.PI * 930 * pitch * t) * 0.2 +
              nextRand() * 0.72;
            sL = shimmer * env;
            sR = (shimmer * 0.6 + nextRand() * 0.4) * env;
            break;
          }
          case 'vinyl-crackle': {
            const fade = Math.min(1, u / 0.08) * Math.min(1, (1 - u) / 0.1);
            const popChance = Math.abs(nextRand());
            const crackle = popChance > 0.996 ? nextRand() * 0.9 : nextRand() * 0.08;
            const hum = Math.sin(2 * Math.PI * 60 * t) * 0.04;
            sL = (crackle + hum) * fade;
            sR = (nextRand() * 0.08 + (popChance > 0.997 ? nextRand() * 0.8 : 0) + hum) * fade;
            break;
          }
        }
      }

      // Low-pass filter pass
      lpL = lpL + alpha * (sL - lpL);
      lpR = lpR + alpha * (sR - lpR);

      // Subtle multi-tap stereo reverb tail
      let revL = 0;
      let revR = 0;
      if (reverb > 0.01) {
        const tap1 = i - Math.floor(sampleRate * 0.047);
        const tap2 = i - Math.floor(sampleRate * 0.089);
        const tap3 = i - Math.floor(sampleRate * 0.141);
        if (tap1 >= 0) {
          revL += left[tap1] * 0.42;
          revR += right[tap1] * 0.38;
        }
        if (tap2 >= 0) {
          revL += right[tap2] * 0.28;
          revR += left[tap2] * 0.32;
        }
        if (tap3 >= 0) {
          revL += left[tap3] * 0.18;
          revR += right[tap3] * 0.18;
        }
      }

      left[i] = Math.max(-1, Math.min(1, (lpL + revL * reverb * 0.65) * volume));
      right[i] = Math.max(-1, Math.min(1, (lpR + revR * reverb * 0.65) * volume));
    }

    if (this.bufferCache.size > 60) {
      const oldestKey = this.bufferCache.keys().next().value;
      if (oldestKey) this.bufferCache.delete(oldestKey);
    }
    this.bufferCache.set(cacheKey, buffer);
    return buffer;
  }

  public playSfx(params: SfxRenderParams, destination?: AudioNode): void {
    try {
      const ctx = this.getContext();
      const buffer = this.synthesizeBuffer(params);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(destination ?? ctx.destination);
      source.start(0);
    } catch {
      // Ignore autoplay errors prior to user interaction
    }
  }

  public getWaveformPeaks(params: SfxRenderParams, buckets = 48): number[] {
    try {
      const buffer = this.synthesizeBuffer(params);
      const data = buffer.getChannelData(0);
      const step = Math.max(1, Math.floor(data.length / buckets));
      const peaks: number[] = [];
      let maxPeak = 0.01;
      for (let b = 0; b < buckets; b++) {
        let peak = 0;
        const start = b * step;
        const end = Math.min(data.length, start + step);
        for (let i = start; i < end; i++) {
          const v = Math.abs(data[i]);
          if (v > peak) peak = v;
        }
        peaks.push(peak);
        if (peak > maxPeak) maxPeak = peak;
      }
      return peaks.map((p) => Math.max(0.08, p / maxPeak));
    } catch {
      return Array.from({ length: buckets }, (_, i) => 0.25 + 0.55 * Math.sin((i / buckets) * Math.PI));
    }
  }

  public exportWavBlob(params: SfxRenderParams): Blob {
    const buffer = this.synthesizeBuffer(params);
    return audioBufferToWavBlob(buffer);
  }

  private defaultDuration(kind: SfxKind): number {
    switch (kind) {
      case 'whip-pan':
        return 0.42;
      case 'glitch-zap':
        return 0.38;
      case 'ui-pop':
        return 0.18;
      case 'shutter':
        return 0.24;
      case 'keystroke':
        return 0.12;
      case 'braaam':
        return 2.1;
      case 'riser':
        return 2.4;
      case 'reverse-swell':
        return 1.5;
      case 'vinyl-crackle':
        return 3.0;
      case 'sub-boom':
        return 1.4;
      default:
        return 0.9;
    }
  }
}

export function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = Array.from({ length: numChannels }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

export const sfxEngine = new StudioAudioEngine();
