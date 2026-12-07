import { BACKGROUND_MUSIC_TRACKS } from '../data/backgroundMusicCatalog';
import { MusicTrackId } from '../types/studio';
import { audioBufferToWavBlob, sfxEngine } from './sfxEngine';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface ChordProgressionSpec {
  chords: number[][]; // MIDI notes per bar (4 bars * 2 = 8 bars)
  bass: number[]; // root MIDI per bar
  arpPattern: number[]; // indices into chord notes
  bpm: number;
  bars: number;
  style:
    | 'lofi'
    | 'cinema'
    | 'corporate'
    | 'synthwave'
    | 'tech'
    | 'acoustic'
    | 'trailer'
    | 'podcast'
    | 'ambient'
    | 'piano';
}

const TRACK_SPECS: Record<MusicTrackId, ChordProgressionSpec> = {
  'bgm-tokyo-lofi': {
    bpm: 82,
    bars: 8,
    style: 'lofi',
    // Dm9 -> G13 -> Cmaj9 -> A7alt (repeated with subtle upper voicing shift)
    chords: [
      [50, 53, 57, 60, 64],
      [43, 53, 57, 59, 64],
      [48, 52, 55, 59, 62],
      [45, 52, 55, 61, 65],
      [50, 53, 57, 60, 67],
      [43, 53, 57, 59, 62],
      [48, 52, 55, 59, 64],
      [45, 52, 57, 61, 64],
    ],
    bass: [38, 43, 36, 45, 38, 43, 36, 45],
    arpPattern: [2, 4, 3, 1, 4, 2, 3, 4],
  },
  'bgm-alpine-cinema': {
    bpm: 76,
    bars: 8,
    style: 'cinema',
    // Cm -> Ab -> Eb -> Bb
    chords: [
      [48, 55, 60, 63, 67],
      [44, 51, 56, 60, 63],
      [51, 55, 58, 63, 70],
      [46, 53, 58, 62, 65],
      [48, 55, 60, 63, 72],
      [44, 51, 56, 63, 68],
      [51, 58, 63, 67, 70],
      [46, 53, 58, 62, 69],
    ],
    bass: [36, 32, 39, 34, 36, 32, 39, 34],
    arpPattern: [2, 3, 4, 3, 2, 4, 3, 2],
  },
  'bgm-corporate-pulse': {
    bpm: 112,
    bars: 8,
    style: 'corporate',
    // Fmaj7 -> Dm7 -> Bbmaj7 -> Csus4
    chords: [
      [53, 57, 60, 64, 69],
      [50, 53, 57, 60, 65],
      [46, 53, 57, 62, 65],
      [48, 53, 55, 60, 67],
      [53, 57, 60, 64, 72],
      [50, 57, 60, 64, 69],
      [46, 53, 57, 62, 69],
      [48, 55, 60, 64, 67],
    ],
    bass: [41, 38, 34, 36, 41, 38, 34, 36],
    arpPattern: [0, 2, 3, 4, 2, 3, 1, 4],
  },
  'bgm-neon-drive': {
    bpm: 118,
    bars: 8,
    style: 'synthwave',
    // Am -> F -> C -> G
    chords: [
      [57, 60, 64, 69],
      [53, 57, 60, 65],
      [48, 55, 60, 64],
      [55, 59, 62, 67],
      [57, 60, 64, 71],
      [53, 57, 60, 67],
      [48, 55, 60, 67],
      [55, 59, 62, 69],
    ],
    bass: [45, 41, 36, 43, 45, 41, 36, 43],
    arpPattern: [0, 1, 2, 3, 2, 1, 3, 2],
  },
  'bgm-tech-doc': {
    bpm: 100,
    bars: 8,
    style: 'tech',
    // Em9 -> Cmaj7 -> G6 -> Dsus2
    chords: [
      [52, 55, 59, 62, 66],
      [48, 55, 59, 64, 67],
      [55, 59, 62, 64, 67],
      [50, 57, 62, 64, 69],
      [52, 59, 62, 66, 71],
      [48, 55, 60, 64, 71],
      [55, 59, 64, 67, 71],
      [50, 57, 62, 66, 69],
    ],
    bass: [40, 36, 43, 38, 40, 36, 43, 38],
    arpPattern: [1, 3, 2, 4, 1, 2, 4, 3],
  },
  'bgm-golden-acoustic': {
    bpm: 94,
    bars: 8,
    style: 'acoustic',
    // G -> Em7 -> Cadd9 -> D
    chords: [
      [55, 59, 62, 67, 71],
      [52, 55, 59, 62, 67],
      [48, 55, 60, 62, 67],
      [50, 57, 62, 66, 69],
      [55, 59, 62, 67, 74],
      [52, 59, 62, 67, 71],
      [48, 55, 60, 64, 67],
      [50, 57, 62, 66, 71],
    ],
    bass: [43, 40, 36, 38, 43, 40, 36, 38],
    arpPattern: [0, 2, 3, 4, 3, 2, 1, 3],
  },
  'bgm-trailer-tension': {
    bpm: 126,
    bars: 8,
    style: 'trailer',
    // Dm -> Bb -> Gm -> A5
    chords: [
      [50, 53, 57, 62],
      [46, 53, 58, 62],
      [43, 50, 55, 58],
      [45, 52, 57, 61],
      [50, 57, 62, 65],
      [46, 53, 58, 65],
      [43, 50, 58, 62],
      [45, 52, 57, 64],
    ],
    bass: [38, 34, 31, 33, 38, 34, 31, 33],
    arpPattern: [0, 1, 2, 3, 0, 2, 1, 3],
  },
  'bgm-podcast-rhodes': {
    bpm: 88,
    bars: 8,
    style: 'podcast',
    // Ebmaj9 -> Cm9 -> Fm9 -> Bb13
    chords: [
      [51, 55, 58, 62, 65],
      [48, 55, 58, 62, 63],
      [53, 56, 60, 63, 67],
      [46, 53, 56, 60, 67],
      [51, 55, 58, 62, 67],
      [48, 55, 58, 63, 67],
      [53, 56, 60, 63, 68],
      [46, 53, 58, 62, 67],
    ],
    bass: [39, 36, 41, 34, 39, 36, 41, 34],
    arpPattern: [2, 3, 4, 2, 1, 3, 4, 2],
  },
  'bgm-luxury-ambient': {
    bpm: 70,
    bars: 8,
    style: 'ambient',
    // F#m9 -> Dmaj7 -> A -> E
    chords: [
      [54, 57, 61, 64, 68],
      [50, 57, 61, 66, 69],
      [57, 61, 64, 69, 73],
      [52, 59, 64, 68, 71],
      [54, 61, 64, 68, 73],
      [50, 57, 61, 66, 73],
      [57, 61, 64, 69, 76],
      [52, 59, 64, 68, 76],
    ],
    bass: [42, 38, 45, 40, 42, 38, 45, 40],
    arpPattern: [4, 2, 3, 4, 2, 4, 3, 1],
  },
  'bgm-indie-piano': {
    bpm: 84,
    bars: 8,
    style: 'piano',
    // C -> Am7 -> Fmaj7 -> G6
    chords: [
      [48, 55, 60, 64, 67],
      [45, 52, 57, 60, 64],
      [53, 57, 60, 64, 69],
      [55, 59, 62, 64, 67],
      [48, 55, 60, 64, 72],
      [45, 52, 60, 64, 69],
      [53, 57, 60, 64, 72],
      [55, 59, 62, 67, 71],
    ],
    bass: [36, 33, 41, 43, 36, 33, 41, 43],
    arpPattern: [2, 3, 4, 2, 3, 4, 3, 2],
  },
};

function createSeededRandom(seedStr: string): () => number {
  let seed = seedStr.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 9187);
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function createHallImpulse(ctx: BaseAudioContext, seconds: number, decay: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  const rand = createSeededRandom(`reverb-${seconds}-${decay}`);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      data[i] = (rand() * 2 - 1) * env;
    }
  }
  return impulse;
}

function createNoiseBuffer(ctx: BaseAudioContext, seconds: number, seedKey: string): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  const rand = createSeededRandom(seedKey);
  for (let i = 0; i < length; i++) {
    data[i] = rand() * 2 - 1;
  }
  return buf;
}

function scheduleKick(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  time: number,
  gainAmount: number,
  punchFreq = 135,
  tailDur = 0.24
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(punchFreq, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.08);
  osc.frequency.exponentialRampToValueAtTime(34, time + tailDur);

  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(gainAmount, time + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + tailDur);

  osc.connect(gain);
  gain.connect(dest);
  osc.start(time);
  osc.stop(time + tailDur + 0.02);
}

function scheduleSnare(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  reverbSend: AudioNode,
  noiseBuf: AudioBuffer,
  time: number,
  gainAmount: number,
  tight = false
): void {
  // Noise transient
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = tight ? 2400 : 1850;
  filter.Q.value = 0.9;

  const nGain = ctx.createGain();
  const dur = tight ? 0.11 : 0.22;
  nGain.gain.setValueAtTime(gainAmount, time);
  nGain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(dest);
  nGain.connect(reverbSend);
  noise.start(time);
  noise.stop(time + dur + 0.02);

  // Snare body tone
  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(195, time);
  osc.frequency.exponentialRampToValueAtTime(115, time + 0.08);
  oGain.gain.setValueAtTime(gainAmount * 0.45, time);
  oGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
  osc.connect(oGain);
  oGain.connect(dest);
  osc.start(time);
  osc.stop(time + 0.12);
}

function scheduleHat(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  noiseBuf: AudioBuffer,
  time: number,
  gainAmount: number,
  pan = 0,
  decay = 0.055
): void {
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 6800;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainAmount, time);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + decay);

  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;

  noise.connect(hp);
  hp.connect(gain);
  gain.connect(panner);
  panner.connect(dest);
  noise.start(time);
  noise.stop(time + decay + 0.02);
}

function scheduleTone(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  reverbSend: AudioNode | null,
  options: {
    freq: number;
    time: number;
    duration: number;
    type: OscillatorType;
    gain: number;
    attack?: number;
    release?: number;
    cutoff?: number;
    detune?: number;
    pan?: number;
    reverbLevel?: number;
  }
): void {
  const {
    freq,
    time,
    duration,
    type,
    gain: peak,
    attack = 0.02,
    release = 0.25,
    cutoff = 2800,
    detune = 0,
    pan = 0,
    reverbLevel = 0.28,
  } = options;

  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, time);
  if (detune !== 0) osc.detune.setValueAtTime(detune, time);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(12000, cutoff * 1.45), time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff), time + Math.min(duration, 0.35));

  const env = ctx.createGain();
  const safeEnd = time + Math.max(0.05, duration);
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(peak, time + Math.min(attack, duration * 0.4));
  env.gain.setValueAtTime(peak * 0.78, Math.max(time + attack, safeEnd - Math.min(release, duration * 0.5)));
  env.gain.exponentialRampToValueAtTime(0.0001, safeEnd + Math.min(0.45, release));

  const panner = ctx.createStereoPanner();
  panner.pan.value = pan;

  osc.connect(filter);
  filter.connect(env);
  env.connect(panner);
  panner.connect(dest);

  if (reverbSend && reverbLevel > 0) {
    const revGain = ctx.createGain();
    revGain.gain.value = reverbLevel;
    panner.connect(revGain);
    revGain.connect(reverbSend);
  }

  osc.start(time);
  osc.stop(safeEnd + Math.min(0.5, release) + 0.03);
}

export interface ActiveMusicHandle {
  stop: () => void;
}

class GenerativeMusicEngine {
  private bufferCache = new Map<MusicTrackId, AudioBuffer>();
  private renderingPromises = new Map<MusicTrackId, Promise<AudioBuffer>>();
  private previewSource: AudioBufferSourceNode | null = null;
  private previewGain: GainNode | null = null;
  private previewTrackId: MusicTrackId | null = null;
  private previewStartCtxTime = 0;
  private previewDuration = 0;

  public async renderTrack(trackId: MusicTrackId): Promise<AudioBuffer> {
    const cached = this.bufferCache.get(trackId);
    if (cached) return cached;

    const existing = this.renderingPromises.get(trackId);
    if (existing) return existing;

    const promise = this.synthesizeMusicTrack(trackId).then((buf) => {
      this.bufferCache.set(trackId, buf);
      this.renderingPromises.delete(trackId);
      return buf;
    });
    this.renderingPromises.set(trackId, promise);
    return promise;
  }

  public getCachedBuffer(trackId: MusicTrackId): AudioBuffer | null {
    return this.bufferCache.get(trackId) ?? null;
  }

  private async synthesizeMusicTrack(trackId: MusicTrackId): Promise<AudioBuffer> {
    const spec = TRACK_SPECS[trackId];
    const sampleRate = 44100;
    const beatDur = 60 / spec.bpm;
    const barDur = beatDur * 4;
    const totalDuration = barDur * spec.bars;
    const totalFrames = Math.ceil(totalDuration * sampleRate);

    const offline = new OfflineAudioContext(2, totalFrames, sampleRate);

    // Master bus: warm bus compressor + gentle high-shelf sheen
    const masterGain = offline.createGain();
    masterGain.gain.value = 0.88;

    const compressor = offline.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.008;
    compressor.release.value = 0.16;

    const dryBus = offline.createGain();
    dryBus.gain.value = 0.92;

    const reverb = offline.createConvolver();
    const isLush = spec.style === 'ambient' || spec.style === 'cinema' || spec.style === 'piano';
    reverb.buffer = createHallImpulse(offline, isLush ? 2.6 : 1.45, isLush ? 2.1 : 2.8);

    const reverbBus = offline.createGain();
    reverbBus.gain.value = isLush ? 0.42 : 0.28;

    const reverbFilter = offline.createBiquadFilter();
    reverbFilter.type = 'lowpass';
    reverbFilter.frequency.value = 4200;

    dryBus.connect(compressor);
    reverbBus.connect(reverb);
    reverb.connect(reverbFilter);
    reverbFilter.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(offline.destination);

    const noiseBuf = createNoiseBuffer(offline, 0.4, `noise-${trackId}`);

    // Subtle analog warmth / vinyl air bed for lo-fi & piano
    if (spec.style === 'lofi' || spec.style === 'piano') {
      const airBuf = createNoiseBuffer(offline, totalDuration, `air-${trackId}`);
      const airSrc = offline.createBufferSource();
      airSrc.buffer = airBuf;
      const bp = offline.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = spec.style === 'lofi' ? 1800 : 1200;
      bp.Q.value = 0.7;
      const airGain = offline.createGain();
      airGain.gain.value = spec.style === 'lofi' ? 0.012 : 0.005;
      airSrc.connect(bp);
      bp.connect(airGain);
      airGain.connect(dryBus);
      airSrc.start(0);
    }

    for (let bar = 0; bar < spec.bars; bar++) {
      const barStart = bar * barDur;
      const chord = spec.chords[bar % spec.chords.length];
      const bassMidi = spec.bass[bar % spec.bass.length];

      // 1) Harmony / Pad / Rhodes / Piano Chords
      chord.forEach((midi, idx) => {
        const freq = midiToFreq(midi);
        const stereoSpread = ((idx / Math.max(1, chord.length - 1)) - 0.5) * 0.72;

        if (spec.style === 'lofi' || spec.style === 'podcast') {
          // Warm Rhodes EP chord on beat 1 + gentle syncopated re-voicing on beat 3.5
          const strum = idx * 0.018;
          scheduleTone(offline, dryBus, reverbBus, {
            freq,
            time: barStart + strum,
            duration: barDur * 0.72,
            type: 'triangle',
            gain: 0.09,
            attack: 0.014,
            release: 0.45,
            cutoff: spec.style === 'podcast' ? 1450 : 1750,
            pan: stereoSpread * 0.7,
            reverbLevel: 0.3,
          });
          // Bell tine overtone
          scheduleTone(offline, dryBus, reverbBus, {
            freq: freq * 2,
            time: barStart + strum,
            duration: 0.35,
            type: 'sine',
            gain: 0.022,
            attack: 0.006,
            release: 0.28,
            cutoff: 2600,
            pan: -stereoSpread * 0.5,
            reverbLevel: 0.35,
          });
          if (bar % 2 === 1) {
            scheduleTone(offline, dryBus, reverbBus, {
              freq,
              time: barStart + beatDur * 2.5 + strum,
              duration: beatDur * 1.35,
              type: 'triangle',
              gain: 0.065,
              attack: 0.016,
              release: 0.3,
              cutoff: 1350,
              pan: stereoSpread * 0.6,
              reverbLevel: 0.25,
            });
          }
        } else if (spec.style === 'cinema' || spec.style === 'ambient') {
          // Lush dual-detuned analog string/shimmer pad
          scheduleTone(offline, dryBus, reverbBus, {
            freq,
            time: barStart,
            duration: barDur * 0.98,
            type: 'sawtooth',
            gain: spec.style === 'ambient' ? 0.048 : 0.056,
            attack: barDur * 0.24,
            release: 0.9,
            cutoff: spec.style === 'ambient' ? 1350 : 1680,
            detune: -6,
            pan: stereoSpread,
            reverbLevel: 0.55,
          });
          scheduleTone(offline, dryBus, reverbBus, {
            freq,
            time: barStart,
            duration: barDur * 0.98,
            type: 'triangle',
            gain: 0.046,
            attack: barDur * 0.28,
            release: 0.9,
            cutoff: 2100,
            detune: 6,
            pan: -stereoSpread,
            reverbLevel: 0.55,
          });
        } else if (spec.style === 'synthwave') {
          // Juno poly-synth pad + bright chord stab
          scheduleTone(offline, dryBus, reverbBus, {
            freq,
            time: barStart,
            duration: barDur * 0.92,
            type: 'sawtooth',
            gain: 0.055,
            attack: 0.06,
            release: 0.45,
            cutoff: 2400,
            detune: idx % 2 === 0 ? -7 : 7,
            pan: stereoSpread,
            reverbLevel: 0.38,
          });
        } else if (spec.style === 'corporate' || spec.style === 'tech') {
          // Airy soft pad foundation
          scheduleTone(offline, dryBus, reverbBus, {
            freq,
            time: barStart,
            duration: barDur * 0.95,
            type: 'sine',
            gain: 0.062,
            attack: 0.14,
            release: 0.4,
            cutoff: 2000,
            pan: stereoSpread * 0.8,
            reverbLevel: 0.36,
          });
        } else if (spec.style === 'acoustic') {
          // Strummed acoustic chord on beats 1 and 2.5
          const strum = idx * 0.022;
          scheduleTone(offline, dryBus, reverbBus, {
            freq,
            time: barStart + strum,
            duration: beatDur * 1.4,
            type: 'triangle',
            gain: 0.075,
            attack: 0.005,
            release: 0.35,
            cutoff: 3100,
            pan: stereoSpread * 0.65,
            reverbLevel: 0.25,
          });
          scheduleTone(offline, dryBus, reverbBus, {
            freq,
            time: barStart + beatDur * 2.5 + strum,
            duration: beatDur * 1.2,
            type: 'triangle',
            gain: 0.058,
            attack: 0.005,
            release: 0.3,
            cutoff: 2600,
            pan: stereoSpread * 0.55,
            reverbLevel: 0.24,
          });
        } else if (spec.style === 'trailer') {
          // Tense dark brass/string swell
          scheduleTone(offline, dryBus, reverbBus, {
            freq: freq * 0.5,
            time: barStart,
            duration: barDur * 0.95,
            type: 'sawtooth',
            gain: 0.068,
            attack: 0.12,
            release: 0.45,
            cutoff: 1200 + (bar % 4) * 280,
            detune: idx % 2 === 0 ? -9 : 9,
            pan: stereoSpread,
            reverbLevel: 0.42,
          });
        } else if (spec.style === 'piano') {
          // Felt piano warm chord on beat 1 + gentle echo on beat 3
          const strum = idx * 0.025;
          scheduleTone(offline, dryBus, reverbBus, {
            freq,
            time: barStart + strum,
            duration: beatDur * 2.2,
            type: 'triangle',
            gain: 0.088,
            attack: 0.01,
            release: 0.65,
            cutoff: 1850,
            pan: stereoSpread * 0.5,
            reverbLevel: 0.44,
          });
          scheduleTone(offline, dryBus, reverbBus, {
            freq: freq * 0.5,
            time: barStart,
            duration: barDur * 0.94,
            type: 'sine',
            gain: 0.038,
            attack: 0.25,
            release: 0.6,
            cutoff: 900,
            pan: -stereoSpread * 0.4,
            reverbLevel: 0.35,
          });
        }
      });

      // 2) Bassline Engine
      const bassFreq = midiToFreq(bassMidi);
      if (spec.style === 'synthwave' || spec.style === 'trailer') {
        // Driving 8th-note pulsing bass
        for (let step = 0; step < 8; step++) {
          const stepTime = barStart + step * (beatDur / 2);
          const accent = step % 2 === 0 ? 1 : 0.72;
          scheduleTone(offline, dryBus, null, {
            freq: bassFreq,
            time: stepTime,
            duration: beatDur * 0.42,
            type: 'sawtooth',
            gain: 0.18 * accent,
            attack: 0.006,
            release: 0.08,
            cutoff: spec.style === 'trailer' ? 540 + (bar % 4) * 140 : 720,
            pan: 0,
            reverbLevel: 0,
          });
        }
      } else if (spec.style === 'corporate' || spec.style === 'tech') {
        // Syncopated modern pulse bass
        const offsets = [0, 1.5, 2.0, 3.5];
        offsets.forEach((o, i) => {
          scheduleTone(offline, dryBus, null, {
            freq: i === 2 ? bassFreq * 1.5 : bassFreq,
            time: barStart + o * beatDur,
            duration: beatDur * 0.65,
            type: 'triangle',
            gain: 0.17,
            attack: 0.01,
            release: 0.14,
            cutoff: 620,
            reverbLevel: 0,
          });
        });
      } else {
        // Warm deep foundational bass
        scheduleTone(offline, dryBus, null, {
          freq: bassFreq,
          time: barStart,
          duration: barDur * 0.9,
          type: 'sine',
          gain: spec.style === 'ambient' ? 0.16 : 0.2,
          attack: 0.04,
          release: 0.35,
          cutoff: 450,
          reverbLevel: 0,
        });
      }

      // 3) Melodic Arpeggio / Pluck / Ostinato Layer
      const stepsPerBar =
        spec.style === 'ambient' ? 4 : spec.style === 'cinema' || spec.style === 'piano' ? 8 : 8;
      for (let s = 0; s < stepsPerBar; s++) {
        const noteIdx = spec.arpPattern[s % spec.arpPattern.length] % chord.length;
        const octaveShift = spec.style === 'ambient' || spec.style === 'corporate' ? 12 : 0;
        const midi = chord[noteIdx] + octaveShift;
        const stepDur = barDur / stepsPerBar;
        const swing = spec.style === 'lofi' && s % 2 === 1 ? stepDur * 0.16 : 0;
        const t = barStart + s * stepDur + swing;

        if (spec.style === 'podcast' && s % 2 === 1) continue; // Keep podcast calm and spacious
        if (spec.style === 'ambient' && s % 2 === 1 && bar % 2 === 0) continue;

        const pan = ((s % 4) - 1.5) * 0.28;
        scheduleTone(offline, dryBus, reverbBus, {
          freq: midiToFreq(midi),
          time: t,
          duration: stepDur * (spec.style === 'corporate' || spec.style === 'acoustic' ? 0.55 : 0.82),
          type:
            spec.style === 'synthwave' || spec.style === 'trailer'
              ? 'sawtooth'
              : spec.style === 'tech'
                ? 'sine'
                : 'triangle',
          gain:
            spec.style === 'trailer'
              ? 0.075
              : spec.style === 'ambient'
                ? 0.042
                : spec.style === 'corporate'
                  ? 0.072
                  : 0.056,
          attack: 0.008,
          release: spec.style === 'ambient' ? 0.8 : 0.24,
          cutoff:
            spec.style === 'corporate'
              ? 3600
              : spec.style === 'synthwave'
                ? 3200
                : spec.style === 'tech'
                  ? 2900
                  : 2100,
          pan,
          reverbLevel: spec.style === 'ambient' ? 0.6 : 0.34,
        });
      }

      // 4) Percussion & Rhythm Section
      if (spec.style === 'lofi') {
        scheduleKick(offline, dryBus, barStart, 0.34, 115, 0.22);
        scheduleKick(offline, dryBus, barStart + beatDur * 2.5, 0.26, 110, 0.2);
        scheduleSnare(offline, dryBus, reverbBus, noiseBuf, barStart + beatDur * 1, 0.14, true);
        scheduleSnare(offline, dryBus, reverbBus, noiseBuf, barStart + beatDur * 3, 0.15, true);
        for (let h = 0; h < 8; h++) {
          const sw = h % 2 === 1 ? (beatDur / 2) * 0.16 : 0;
          scheduleHat(offline, dryBus, noiseBuf, barStart + h * (beatDur / 2) + sw, h % 2 === 0 ? 0.045 : 0.028, 0.18, 0.045);
        }
      } else if (spec.style === 'corporate') {
        for (let b = 0; b < 4; b++) {
          scheduleKick(offline, dryBus, barStart + b * beatDur, b === 0 ? 0.3 : 0.22, 125, 0.18);
          scheduleHat(offline, dryBus, noiseBuf, barStart + (b + 0.5) * beatDur, 0.04, -0.2, 0.05);
        }
        scheduleSnare(offline, dryBus, reverbBus, noiseBuf, barStart + beatDur * 1, 0.08, true);
        scheduleSnare(offline, dryBus, reverbBus, noiseBuf, barStart + beatDur * 3, 0.08, true);
      } else if (spec.style === 'synthwave') {
        for (let b = 0; b < 4; b++) {
          scheduleKick(offline, dryBus, barStart + b * beatDur, 0.36, 145, 0.22);
        }
        scheduleSnare(offline, dryBus, reverbBus, noiseBuf, barStart + beatDur * 1, 0.22, false);
        scheduleSnare(offline, dryBus, reverbBus, noiseBuf, barStart + beatDur * 3, 0.22, false);
        for (let h = 0; h < 8; h++) {
          scheduleHat(offline, dryBus, noiseBuf, barStart + h * (beatDur / 2), h % 2 === 0 ? 0.05 : 0.032, (h % 2 === 0 ? -1 : 1) * 0.22, 0.045);
        }
      } else if (spec.style === 'tech') {
        scheduleKick(offline, dryBus, barStart, 0.28, 120, 0.2);
        scheduleKick(offline, dryBus, barStart + beatDur * 2.25, 0.2, 115, 0.18);
        for (let h = 0; h < 8; h++) {
          if (h % 2 === 1 || h === 2) {
            scheduleHat(offline, dryBus, noiseBuf, barStart + h * (beatDur / 2), 0.042, 0.25, 0.035);
          }
        }
      } else if (spec.style === 'acoustic') {
        scheduleKick(offline, dryBus, barStart, 0.22, 100, 0.18);
        scheduleKick(offline, dryBus, barStart + beatDur * 2, 0.18, 98, 0.18);
        for (let h = 0; h < 8; h++) {
          scheduleHat(offline, dryBus, noiseBuf, barStart + h * (beatDur / 2), h % 2 === 0 ? 0.032 : 0.018, -0.15, 0.06);
        }
      } else if (spec.style === 'trailer') {
        // Huge cinema sub impact on bar 1 & bar 5, driving hybrid pulses every beat
        if (bar % 2 === 0) {
          scheduleKick(offline, dryBus, barStart, 0.44, 150, 0.38);
        }
        for (let b = 0; b < 4; b++) {
          scheduleKick(offline, dryBus, barStart + b * beatDur, 0.28, 120, 0.16);
        }
        for (let t = 0; t < 16; t++) {
          scheduleHat(offline, dryBus, noiseBuf, barStart + t * (beatDur / 4), t % 4 === 0 ? 0.065 : 0.03, (t % 2 === 0 ? -0.3 : 0.3), 0.025);
        }
      } else if (spec.style === 'podcast') {
        scheduleKick(offline, dryBus, barStart, 0.18, 95, 0.18);
        scheduleHat(offline, dryBus, noiseBuf, barStart + beatDur * 1, 0.03, 0.15, 0.04);
        scheduleHat(offline, dryBus, noiseBuf, barStart + beatDur * 3, 0.03, -0.15, 0.04);
      } else if (spec.style === 'cinema') {
        if (bar % 2 === 0) {
          scheduleKick(offline, dryBus, barStart, 0.28, 92, 0.34);
        }
      }
    }

    const rendered = await offline.startRendering();

    // Gentle seamless edge cross-fade (20ms in/out) to eliminate any loop click
    const fadeSamples = Math.min(Math.floor(sampleRate * 0.02), Math.floor(rendered.length / 4));
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      const data = rendered.getChannelData(ch);
      for (let i = 0; i < fadeSamples; i++) {
        const gain = i / fadeSamples;
        data[i] *= gain;
        data[data.length - 1 - i] *= gain;
      }
    }

    return rendered;
  }

  public async playPreview(trackId: MusicTrackId, onEnded?: () => void): Promise<number> {
    this.stopPreview();
    const ctx = sfxEngine.getContext();
    const buffer = await this.renderTrack(trackId);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.9, ctx.currentTime + 0.06);

    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(0);

    source.onended = () => {
      if (this.previewSource === source) {
        this.previewSource = null;
        this.previewGain = null;
        this.previewTrackId = null;
        onEnded?.();
      }
    };

    this.previewSource = source;
    this.previewGain = gain;
    this.previewTrackId = trackId;
    this.previewStartCtxTime = ctx.currentTime;
    this.previewDuration = buffer.duration;
    return buffer.duration;
  }

  public stopPreview(): void {
    if (this.previewSource) {
      try {
        if (this.previewGain) {
          const ctx = sfxEngine.getContext();
          this.previewGain.gain.cancelScheduledValues(ctx.currentTime);
          this.previewGain.gain.setValueAtTime(this.previewGain.gain.value, ctx.currentTime);
          this.previewGain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
        }
        this.previewSource.stop(sfxEngine.getContext().currentTime + 0.05);
      } catch {
        try {
          this.previewSource.stop();
        } catch {
          // Ignore already stopped
        }
      }
      this.previewSource = null;
      this.previewGain = null;
      this.previewTrackId = null;
    }
  }

  public getPreviewProgress(): { trackId: MusicTrackId | null; elapsed: number; duration: number } {
    if (!this.previewTrackId || !this.previewSource || this.previewDuration <= 0) {
      return { trackId: null, elapsed: 0, duration: 0 };
    }
    const ctx = sfxEngine.getContext();
    const elapsed = (ctx.currentTime - this.previewStartCtxTime) % this.previewDuration;
    return {
      trackId: this.previewTrackId,
      elapsed: Math.max(0, elapsed),
      duration: this.previewDuration,
    };
  }

  public startTimelineMusic(options: {
    trackId: MusicTrackId;
    offsetSec: number;
    durationSec: number;
    volume: number;
    fadeIn?: number;
    fadeOut?: number;
    destination?: AudioNode;
  }): ActiveMusicHandle {
    let stopped = false;
    let source: AudioBufferSourceNode | null = null;
    let gain: GainNode | null = null;

    const startNode = (buffer: AudioBuffer) => {
      if (stopped) return;
      const ctx = sfxEngine.getContext();
      source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      gain = ctx.createGain();
      const targetVol = Math.max(0.0001, Math.min(1, options.volume));
      const now = ctx.currentTime;
      const fadeIn = Math.min(options.fadeIn ?? 0.25, options.durationSec * 0.4);
      const fadeOut = Math.min(options.fadeOut ?? 0.35, options.durationSec * 0.4);

      if (options.offsetSec < 0.05 && fadeIn > 0.02) {
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(targetVol, now + fadeIn);
      } else {
        gain.gain.setValueAtTime(targetVol, now);
      }

      if (fadeOut > 0.02 && options.durationSec > fadeOut) {
        gain.gain.setValueAtTime(targetVol, now + options.durationSec - fadeOut);
        gain.gain.linearRampToValueAtTime(0.0001, now + options.durationSec);
      }

      source.connect(gain);
      gain.connect(options.destination ?? ctx.destination);

      const safeOffset = ((options.offsetSec % buffer.duration) + buffer.duration) % buffer.duration;
      source.start(now, safeOffset);
      source.stop(now + Math.max(0.05, options.durationSec));
    };

    const cached = this.bufferCache.get(options.trackId);
    if (cached) {
      startNode(cached);
    } else {
      void this.renderTrack(options.trackId).then(startNode);
    }

    return {
      stop: () => {
        stopped = true;
        if (source) {
          try {
            source.stop();
          } catch {
            // Ignore already stopped
          }
          source = null;
        }
      },
    };
  }

  public async exportWavBlob(trackId: MusicTrackId): Promise<Blob> {
    const buffer = await this.renderTrack(trackId);
    return audioBufferToWavBlob(buffer);
  }

  public getWaveformPeaks(trackId: MusicTrackId, buckets = 40): number[] {
    const cached = this.bufferCache.get(trackId);
    if (cached) {
      const data = cached.getChannelData(0);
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
      return peaks.map((p) => Math.max(0.14, p / maxPeak));
    }

    // Deterministic musical envelope preview prior to synthesis
    const rand = createSeededRandom(`wave-${trackId}`);
    const track = BACKGROUND_MUSIC_TRACKS.find((t) => t.id === trackId);
    const energy = track ? Math.min(1, Math.max(0.45, (track.bpm - 60) / 70)) : 0.7;
    return Array.from({ length: buckets }, (_, i) => {
      const phrase = 0.55 + 0.45 * Math.sin((i / buckets) * Math.PI * 4);
      const beat = i % 4 === 0 ? 1 : 0.72;
      const val = (0.28 + rand() * 0.52 * energy) * phrase * beat;
      return Math.max(0.16, Math.min(1, val));
    });
  }
}

export const musicEngine = new GenerativeMusicEngine();
