import { MusicTrackId } from '../types';

export interface MusicTrackOption {
  id: MusicTrackId;
  label: string;
  shortLabel: string;
  description: string;
}

export const MUSIC_TRACKS: MusicTrackOption[] = [
  {
    id: 'lofi-study',
    label: 'Lo-Fi Estudo Infinito',
    shortLabel: 'Lo-Fi Estudo',
    description: 'Piano Rhodes quente, estalo suave de vinil e variações orgânicas estilo rádio lo-fi que não enjoam',
  },
  {
    id: 'light-guitar',
    label: 'Tema do Estudante (Guitarra)',
    shortLabel: 'Guitarra Kira',
    description: 'Arpejos hipnóticos de guitarra elétrica limpa, baixo suave e atmosfera focada inspirada em OST clássica',
  },
  {
    id: 'study-rain',
    label: 'Estudo na Chuva (Chuva + OST)',
    shortLabel: 'Chuva & Foco',
    description: 'Chuva constante na janela com dueto calmo de guitarra limpa, piano suave e cordas graves para foco profundo',
  },
  {
    id: 'kira-suspense',
    label: 'Tensão do Caderno (Suspense)',
    shortLabel: 'Suspense',
    description: 'Ostinato dramático estilo thriller que ganha intensidade conforme você digita mais rápido',
  },
  {
    id: 'synthwave-code',
    label: 'Cyber Código (Synthwave)',
    shortLabel: 'Synthwave',
    description: 'Batida eletrônica retrô 80s com arpejos analógicos ideal para programar',
  },
];

function midiToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxEnabled = true;
  private sfxVolume = 0.65;
  private musicEnabled = false;
  private musicTrack: MusicTrackId = 'lofi-study';
  private musicVolume = 0.42;
  private intensity = 0; // 0..1 driven by WPM/combo

  // Music graph & scheduler state
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicMaster: GainNode | null = null;
  private musicDry: GainNode | null = null;
  private musicDelayL: DelayNode | null = null;
  private musicDelayR: DelayNode | null = null;
  private ambientNodes: AudioNode[] = [];
  private ambientSources: AudioScheduledSourceNode[] = [];
  private padFilter: BiquadFilterNode | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3.0;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Pink-ish warm noise for realistic rain, vinyl and paper texture
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.6));
    }
    this.noiseBuffer = buffer;
  }

  public configure(opts: {
    sfxEnabled: boolean;
    sfxVolume: number;
    musicEnabled: boolean;
    musicTrack: MusicTrackId;
    musicVolume: number;
  }) {
    const prevMusic = this.musicEnabled;
    const prevTrack = this.musicTrack;

    this.sfxEnabled = opts.sfxEnabled;
    this.sfxVolume = opts.sfxVolume;
    this.musicEnabled = opts.musicEnabled;
    this.musicTrack = opts.musicTrack;
    this.musicVolume = opts.musicVolume;

    if (this.musicMaster && this.ctx) {
      this.musicMaster.gain.setTargetAtTime(
        this.musicEnabled ? this.musicVolume * 0.58 : 0,
        this.ctx.currentTime,
        0.15
      );
    }

    if (this.musicEnabled && (!prevMusic || prevTrack !== this.musicTrack)) {
      this.startMusic();
    } else if (!this.musicEnabled && prevMusic) {
      this.stopMusic();
    }
  }

  public setIntensity(val: number) {
    this.intensity = Math.max(0, Math.min(1, val));
    if (this.padFilter && this.ctx) {
      this.padFilter.frequency.setTargetAtTime(
        260 + this.intensity * 780,
        this.ctx.currentTime,
        0.3
      );
    }
  }

  // ==================== SFX ====================

  public playPenScratch(char = 'a', combo = 1) {
    if (!this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const isSpace = char === ' ' || char === '\t';
    const dur = isSpace ? 0.032 : 0.048 + Math.random() * 0.025;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = isSpace
      ? 1500
      : 2500 + (char.charCodeAt(0) % 19) * 95 + Math.min(combo, 30) * 18;
    filter.frequency.setValueAtTime(baseFreq, now);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + dur);
    filter.Q.value = isSpace ? 1.8 : 2.6;

    const gain = ctx.createGain();
    const vol = this.sfxVolume * (isSpace ? 0.16 : 0.34);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 1.8, dur + 0.01);

    if (!isSpace) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620 + Math.random() * 240, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.022);

      const tapGain = ctx.createGain();
      tapGain.gain.setValueAtTime(this.sfxVolume * 0.065, now);
      tapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

      osc.connect(tapGain);
      tapGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.025);
    }
  }

  public playEraserScrub() {
    if (!this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    [0, 0.068].forEach((delay, idx) => {
      const t = now + delay;
      const dur = 0.062;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer!;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(idx === 0 ? 780 : 940, t);
      filter.frequency.linearRampToValueAtTime(idx === 0 ? 1280 : 720, t + dur);
      filter.Q.value = 3.0;

      const gain = ctx.createGain();
      const peak = this.sfxVolume * (idx === 0 ? 0.44 : 0.34);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t, Math.random() * 1.5, dur + 0.01);
    });
  }

  public playNewline() {
    if (!this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const dur = 0.11;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.2, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 1.2, dur + 0.01);
  }

  public playSaveSeal() {
    if (!this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [146.83, 220.0, 293.66, 349.23];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.025);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.75);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + i * 0.025);
      gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.11, now + i * 0.025 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.025);
      osc.stop(now + 0.85);
    });
  }

  public playTabFlip() {
    if (!this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const dur = 0.085;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + dur);
    filter.Q.value = 1.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.18, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 1.2, dur + 0.01);
  }

  public playPenStrike() {
    if (!this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const dur = 0.22;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(950, now + dur);
    filter.Q.value = 2.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.48, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 1.0, dur + 0.02);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now + 0.04);
    osc.frequency.exponentialRampToValueAtTime(880.0, now + 0.16);

    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.001, now + 0.04);
    cg.gain.linearRampToValueAtTime(this.sfxVolume * 0.09, now + 0.06);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(cg);
    cg.connect(ctx.destination);
    osc.start(now + 0.04);
    osc.stop(now + 0.26);
  }

  // ==================== EXPRESSIVE INSTRUMENT VOICES ====================

  /** Warm neck-pickup clean electric guitar (Hideki Taniuchi / post-rock OST feel) */
  private playCleanGuitar(midi: number, duration = 1.4, gain = 0.11, pan = 0) {
    if (!this.ctx || !this.musicDry) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const freq = midiToFreq(midi);

    // Body fundamental (triangle) + slight bright overtone (sawtooth heavily filtered)
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(freq, now);
    osc2.detune.value = 4.5; // subtle warm chorus

    const mix2 = ctx.createGain();
    mix2.gain.value = 0.24;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + duration * 0.75);
    filter.Q.value = 0.9;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0008, now);
    env.gain.linearRampToValueAtTime(gain, now + 0.009);
    env.gain.exponentialRampToValueAtTime(gain * 0.36, now + 0.22);
    env.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panner) panner.pan.value = pan;

    osc1.connect(filter);
    osc2.connect(mix2);
    mix2.connect(filter);
    filter.connect(env);

    if (panner) {
      env.connect(panner);
      panner.connect(this.musicDry);
      if (this.musicDelayL) panner.connect(this.musicDelayL);
    } else {
      env.connect(this.musicDry);
      if (this.musicDelayL) env.connect(this.musicDelayL);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.04);
    osc2.stop(now + duration + 0.04);
  }

  /** Warm Rhodes electric piano for non-fatiguing Lofi study beats */
  private playRhodesNote(midi: number, duration = 2.0, gain = 0.062, delayMs = 0) {
    window.setTimeout(() => {
      if (!this.ctx || !this.musicDry || !this.musicEnabled) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const freq = midiToFreq(midi);

      const fund = ctx.createOscillator();
      fund.type = 'sine';
      fund.frequency.setValueAtTime(freq, now);

      // Gentle tine bell harmonic
      const tine = ctx.createOscillator();
      tine.type = 'triangle';
      tine.frequency.setValueAtTime(freq * 2, now);
      const tineGain = ctx.createGain();
      tineGain.gain.setValueAtTime(gain * 0.22, now);
      tineGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1450, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + duration);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0008, now);
      env.gain.linearRampToValueAtTime(gain, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      fund.connect(filter);
      tine.connect(tineGain);
      tineGain.connect(filter);
      filter.connect(env);
      env.connect(this.musicDry);
      if (this.musicDelayL) env.connect(this.musicDelayL);

      fund.start(now);
      tine.start(now);
      fund.stop(now + duration + 0.04);
      tine.stop(now + 0.32);
    }, delayMs);
  }

  private playSynthNote(opts: {
    midi: number;
    type?: OscillatorType;
    detune?: number;
    duration: number;
    attack?: number;
    gain: number;
    cutoff?: number;
    cutoffEnd?: number;
    sendDelay?: boolean;
  }) {
    if (!this.ctx || !this.musicDry) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = opts.type ?? 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(opts.midi), now);
    if (opts.detune) osc.detune.value = opts.detune;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.cutoff ?? 2000, now);
    if (opts.cutoffEnd) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(80, opts.cutoffEnd),
        now + opts.duration
      );
    }

    const g = ctx.createGain();
    const atk = opts.attack ?? 0.015;
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(opts.gain, now + atk);
    g.gain.exponentialRampToValueAtTime(0.0008, now + opts.duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicDry);
    if (opts.sendDelay && this.musicDelayL) {
      g.connect(this.musicDelayL);
    }

    osc.start(now);
    osc.stop(now + opts.duration + 0.03);
  }

  private playKick(vol = 0.24, punchHz = 120) {
    if (!this.ctx || !this.musicDry) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(punchHz, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(g);
    g.connect(this.musicDry);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playSnare(vol = 0.11, bright = 1500, dur = 0.12) {
    if (!this.ctx || !this.musicDry || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(bright, now);
    filter.Q.value = 1.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.musicDry);
    src.start(now, Math.random() * 1.4, dur + 0.02);
  }

  private playHat(vol = 0.04, open = false) {
    if (!this.ctx || !this.musicDry || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = open ? 0.13 : 0.036;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.musicDry);
    src.start(now, Math.random() * 1.5, dur + 0.01);
  }

  private addRainBed(ctx: AudioContext, level = 0.075) {
    if (!this.noiseBuffer || !this.musicMaster) return;
    const rain = ctx.createBufferSource();
    rain.buffer = this.noiseBuffer;
    rain.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1650;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 320;

    const g = ctx.createGain();
    g.gain.value = level;

    rain.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(this.musicMaster);
    rain.start();
    this.ambientSources.push(rain);
    this.ambientNodes.push(hp, lp, g);
  }

  // ==================== 5 EVOLVING OFFLINE TRACKS ====================

  private startMusic() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopMusic();

    this.musicMaster = ctx.createGain();
    this.musicMaster.gain.setValueAtTime(0.001, ctx.currentTime);
    this.musicMaster.gain.linearRampToValueAtTime(this.musicVolume * 0.58, ctx.currentTime + 0.65);
    this.musicMaster.connect(ctx.destination);

    this.musicDry = ctx.createGain();
    this.musicDry.gain.value = 0.9;
    this.musicDry.connect(this.musicMaster);

    // Lush dual-tap stereo echo/reverb bus for warm studio depth
    this.musicDelayL = ctx.createDelay(1.0);
    this.musicDelayR = ctx.createDelay(1.0);
    this.musicDelayL.delayTime.value =
      this.musicTrack === 'light-guitar' || this.musicTrack === 'study-rain' ? 0.38 : 0.29;
    this.musicDelayR.delayTime.value =
      this.musicTrack === 'light-guitar' || this.musicTrack === 'study-rain' ? 0.54 : 0.43;

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1550;

    const fb = ctx.createGain();
    fb.gain.value =
      this.musicTrack === 'light-guitar' || this.musicTrack === 'study-rain' ? 0.44 : 0.32;

    const wet = ctx.createGain();
    wet.gain.value =
      this.musicTrack === 'light-guitar' || this.musicTrack === 'study-rain' ? 0.42 : 0.32;

    this.musicDelayL.connect(delayFilter);
    delayFilter.connect(this.musicDelayR);
    this.musicDelayR.connect(fb);
    fb.connect(this.musicDelayL);
    delayFilter.connect(wet);
    this.musicDelayR.connect(wet);
    wet.connect(this.musicMaster);
    this.ambientNodes.push(delayFilter, fb, wet);

    this.musicStep = 0;

    if (this.musicTrack === 'lofi-study') {
      this.startLofiStudyTrack(ctx);
    } else if (this.musicTrack === 'light-guitar') {
      this.startLightGuitarTrack(ctx);
    } else if (this.musicTrack === 'study-rain') {
      this.startStudyRainTrack(ctx);
    } else if (this.musicTrack === 'kira-suspense') {
      this.startKiraSuspenseTrack(ctx);
    } else {
      this.startSynthwaveTrack();
    }
  }

  /**
   * Track 1: Lo-Fi Estudo Infinito (Lofi Girl chill study vibe — 3 evolving harmonic sections
   * + organic melodic phrases so you can write for hours without fatigue!)
   */
  private startLofiStudyTrack(ctx: AudioContext) {
    // Subtle cozy vinyl + distant room warmth
    this.addRainBed(ctx, 0.032);

    // 3 distinct 4-bar chord progressions that rotate organically (A -> B -> C -> A)
    const sections = [
      // Section A: classic warm jazz-hop (Dm9 -> G13 -> Cmaj9 -> A7alt)
      [
        [50, 57, 60, 64, 67],
        [43, 53, 59, 62, 64],
        [48, 55, 59, 62, 64],
        [45, 55, 58, 61, 64],
      ],
      // Section B: dreamy nostalgic lift (Fmaj9 -> Em7 -> Dm9 -> Cmaj9)
      [
        [53, 57, 60, 64, 67],
        [52, 55, 59, 62, 67],
        [50, 57, 60, 64, 69],
        [48, 55, 59, 62, 67],
      ],
      // Section C: calm stripped-back study bridge (Am9 -> Fmaj7 -> Dm9 -> G9sus4)
      [
        [45, 52, 55, 59, 64],
        [41, 53, 57, 60, 64],
        [50, 57, 60, 64, 67],
        [43, 53, 57, 60, 62],
      ],
    ];

    const pentatonic = [69, 72, 74, 76, 79, 81]; // A minor / C major warm notes

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const step = this.musicStep++;
      const barStep = step % 16;
      const barNum = Math.floor(step / 16);
      const sectionIdx = Math.floor(barNum / 4) % sections.length;
      const chord = sections[sectionIdx][barNum % 4];
      const isChillBridge = sectionIdx === 2;

      // Warm strummed Rhodes chord on beat 1 + gentle syncopated restrike
      if (barStep === 0 || (barStep === 10 && barNum % 2 === 1)) {
        chord.forEach((m, idx) => {
          this.playRhodesNote(m, barStep === 0 ? 2.8 : 1.3, barStep === 0 ? 0.058 : 0.036, idx * 24);
        });
      }

      // Soft warm sub-bass
      if (barStep === 0 || (barStep === 6 && !isChillBridge)) {
        this.playSynthNote({
          midi: chord[0] - 12,
          type: 'sine',
          duration: 1.3,
          attack: 0.035,
          gain: 0.145,
          cutoff: 220,
        });
      }

      // Dusty relaxed lo-fi beat (softens during Section C bridge for breathing room!)
      if (!isChillBridge) {
        if (barStep === 0 || barStep === 10 || (barStep === 7 && barNum % 4 === 3)) {
          this.playKick(0.21, 98);
        }
        if (barStep === 4 || barStep === 12) {
          this.playSnare(0.088, 1250, 0.11);
        }
        if (barStep % 2 === 0) {
          this.playHat(barStep % 4 === 2 ? 0.032 : 0.018, false);
        }
      } else if (barStep === 0 || barStep === 8) {
        // Ultra-soft heartbeat kick during calm bridge
        this.playKick(0.11, 82);
      }

      // Organic non-repetitive guitar/Rhodes top melody sprinkles
      if (barStep === 2 || barStep === 5 || barStep === 9 || barStep === 14) {
        const hash = Math.sin(step * 12.7 + barNum * 3.1) * 43758.5453;
        const r = hash - Math.floor(hash);
        if (r > 0.42) {
          const note = pentatonic[Math.floor(r * 100) % pentatonic.length];
          if (barNum % 2 === 0) {
            this.playCleanGuitar(note, 1.4, 0.055, (r - 0.5) * 0.6);
          } else {
            this.playRhodesNote(note, 1.1, 0.042, 0);
          }
        }
      }
    }, 198); // ~76 BPM cozy study tempo
  }

  /**
   * Track 2: Tema do Estudante (Clean Post-Rock Electric Guitar Arpeggios inspired by Light's Theme!)
   * Minimalist, deeply focused, hypnotic, evolving across 4 emotional sections.
   */
  private startLightGuitarTrack(ctx: AudioContext) {
    // Subtle warm low ambient cello bed
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 320;
    const padGain = ctx.createGain();
    padGain.gain.value = 0.055;

    const p1 = ctx.createOscillator();
    p1.type = 'triangle';
    p1.frequency.value = midiToFreq(40); // E2
    const p2 = ctx.createOscillator();
    p2.type = 'sine';
    p2.frequency.value = midiToFreq(47); // B2
    p1.connect(this.padFilter);
    p2.connect(this.padFilter);
    this.padFilter.connect(padGain);
    padGain.connect(this.musicDry!);
    p1.start();
    p2.start();
    this.ambientSources.push(p1, p2);
    this.ambientNodes.push(padGain);

    // Iconic clean electric guitar post-rock fingerpicking patterns (Em9 -> Cmaj7 -> Am9 -> B7sus4 / G -> D)
    const guitarSections = [
      // Section A: iconic hypnotic Em -> C -> Am -> Bm contemplative ostinato
      {
        bass: [40, 36, 33, 35],
        arps: [
          [52, 59, 64, 66, 67, 64, 59, 64], // Em9
          [48, 55, 59, 64, 67, 64, 59, 55], // Cmaj7
          [45, 52, 57, 59, 64, 59, 57, 52], // Am9
          [47, 54, 59, 62, 66, 62, 59, 54], // Bm7
        ],
      },
      // Section B: luminous thoughtful variation (Gmaj7 -> Dadd9 -> Em9 -> Cmaj7)
      {
        bass: [43, 38, 40, 36],
        arps: [
          [55, 59, 62, 66, 71, 66, 62, 59], // Gmaj7
          [50, 57, 62, 64, 66, 64, 62, 57], // Dadd9
          [52, 59, 64, 67, 71, 67, 64, 59], // Em9
          [48, 55, 60, 64, 67, 64, 60, 55], // Cmaj7
        ],
      },
    ];

    const counterMelody = [76, 0, 74, 0, 71, 0, 0, 67, 71, 0, 74, 0, 76, 0, 78, 0];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const step = this.musicStep++;
      const barStep = step % 8;
      const barNum = Math.floor(step / 8);
      const sec = guitarSections[Math.floor(barNum / 4) % guitarSections.length];
      const chordIdx = barNum % 4;

      // Primary clean electric guitar fingerpicking (slightly panned left)
      const gNote = sec.arps[chordIdx][barStep];
      const accent = barStep === 0 || barStep === 4 ? 0.115 : 0.088;
      this.playCleanGuitar(gNote, 1.35, accent, -0.22);

      // Warm electric bass guitar on beat 1 and gentle passing pulse on beat 5
      if (barStep === 0 || barStep === 5) {
        this.playSynthNote({
          midi: sec.bass[chordIdx],
          type: 'triangle',
          duration: barStep === 0 ? 1.8 : 0.9,
          attack: 0.025,
          gain: barStep === 0 ? 0.14 : 0.075,
          cutoff: 360,
          cutoffEnd: 150,
        });
      }

      // Second shimmering high guitar voice (panned right) weaves in every other 4-bar phrase or when typing!
      const showSecondGuitar = Math.floor(barNum / 4) % 2 === 1 || this.intensity > 0.22;
      if (showSecondGuitar) {
        const mel = counterMelody[step % counterMelody.length];
        if (mel > 0) {
          this.playCleanGuitar(mel, 1.8, 0.065 + this.intensity * 0.035, 0.28);
        }
      }

      // Subtle atmospheric soft pulse on high typing focus
      if (barStep === 0 && this.intensity > 0.3) {
        this.playKick(0.08 + this.intensity * 0.08, 78);
      }
    }, 255); // Calm, hypnotic ~117 BPM 8th-note post-rock pulse
  }

  /**
   * Track 3: Estudo na Chuva (Rain + Soft Guitar & Felt Piano OST — inspired by "Study 1h with Rain + OST")
   * Ultra-calming, spacious, steady window rain + gentle alternating guitar & felt piano!
   */
  private startStudyRainTrack(ctx: AudioContext) {
    // Rich steady window rain ambiance
    this.addRainBed(ctx, 0.095);

    const prog = [
      { root: 45, notes: [57, 60, 64, 67, 71] }, // Am9
      { root: 41, notes: [53, 57, 60, 64, 69] }, // Fmaj9
      { root: 48, notes: [55, 60, 64, 67, 71] }, // Cmaj7
      { root: 43, notes: [55, 59, 62, 66, 69] }, // Gmaj9
      { root: 40, notes: [52, 55, 59, 64, 67] }, // Em7
      { root: 38, notes: [50, 57, 60, 64, 69] }, // Dm9
    ];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const step = this.musicStep++;
      const barStep = step % 8;
      const barNum = Math.floor(step / 8);
      const chord = prog[barNum % prog.length];

      // Warm deep cello root on beat 1
      if (barStep === 0) {
        this.playSynthNote({
          midi: chord.root,
          type: 'sine',
          duration: 2.9,
          attack: 0.25,
          gain: 0.13,
          cutoff: 260,
        });
      }

      // Spacious, meditative clean guitar arpeggio (intentionally leaves breathing room!)
      if (barStep === 0 || barStep === 2 || barStep === 3 || barStep === 5) {
        const idxMap: Record<number, number> = { 0: 0, 2: 1, 3: 2, 5: 3 };
        const note = chord.notes[idxMap[barStep] ?? 0];
        this.playCleanGuitar(note, 2.2, 0.075, -0.2);
      }

      // Soft felt piano answer melody on selected beats (never cluttered!)
      if ((barStep === 4 || barStep === 7) && (barNum % 2 === 0 || barStep === 4)) {
        const highNote = chord.notes[(barNum + barStep) % chord.notes.length] + (barStep === 7 ? 12 : 0);
        this.playRhodesNote(Math.min(84, highNote), 2.1, 0.052, 0);
      }

      // Rare ultra-soft distant thunder rumble every 16 bars for realism
      if (barStep === 0 && barNum > 0 && barNum % 16 === 0) {
        this.playSynthNote({
          midi: 28, // deep distant rumble
          type: 'sine',
          duration: 3.2,
          attack: 0.8,
          gain: 0.06,
          cutoff: 95,
        });
      }
    }, 340); // Slow, deeply peaceful study pace
  }

  /** Track 4: Tensão do Caderno (Dark Anime Thriller Ostinato) */
  private startKiraSuspenseTrack(ctx: AudioContext) {
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 260;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.13;

    const d1 = ctx.createOscillator();
    d1.type = 'sawtooth';
    d1.frequency.value = midiToFreq(38); // D2
    const d2 = ctx.createOscillator();
    d2.type = 'sawtooth';
    d2.frequency.value = midiToFreq(45); // A2
    d2.detune.value = 7;

    d1.connect(this.padFilter);
    d2.connect(this.padFilter);
    this.padFilter.connect(padGain);
    padGain.connect(this.musicDry!);
    d1.start();
    d2.start();
    this.ambientSources.push(d1, d2);
    this.ambientNodes.push(padGain);

    const motif = [
      74, 69, 72, 69, 75, 69, 74, 65,
      74, 69, 72, 76, 77, 76, 74, 73,
    ];
    const bassSeq = [38, 38, 41, 40, 38, 36, 37, 33];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const step = this.musicStep++;
      const note = motif[step % motif.length];

      this.playSynthNote({
        midi: note,
        type: 'triangle',
        duration: 0.25,
        attack: 0.008,
        gain: 0.08 + this.intensity * 0.085,
        cutoff: 1600 + this.intensity * 2000,
        cutoffEnd: 420,
        sendDelay: true,
      });

      if (step % 2 === 0) {
        const b = bassSeq[(step / 2) % bassSeq.length];
        this.playSynthNote({
          midi: b,
          type: 'sawtooth',
          duration: 0.36,
          attack: 0.015,
          gain: 0.11 + this.intensity * 0.1,
          cutoff: 380 + this.intensity * 950,
          cutoffEnd: 140,
        });
      }

      if (step % 4 === 0) {
        this.playKick(0.16 + this.intensity * 0.18, 95);
      }
      if (this.intensity > 0.2 && step % 2 === 1) {
        this.playHat(0.03 + this.intensity * 0.045, false);
      }
    }, 205);
  }

  /** Track 5: Cyber Código (Energetic 80s Synthwave in A minor) */
  private startSynthwaveTrack() {
    const bassProg = [33, 29, 36, 31];
    const arpChords = [
      [57, 60, 64, 69],
      [53, 57, 60, 65],
      [55, 60, 64, 67],
      [55, 59, 62, 67],
    ];
    const leadPattern = [76, 0, 72, 74, 76, 0, 79, 76, 74, 0, 72, 71, 72, 0, 69, 0];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const step = this.musicStep++;
      const barStep = step % 16;
      const barIdx = Math.floor(step / 16) % 4;
      const bassMidi = bassProg[barIdx];
      const arpSet = arpChords[barIdx];

      if (barStep % 2 === 0) {
        this.playSynthNote({
          midi: barStep % 4 === 2 ? bassMidi + 12 : bassMidi,
          type: 'sawtooth',
          duration: 0.21,
          attack: 0.008,
          gain: 0.12,
          cutoff: 520 + this.intensity * 780,
          cutoffEnd: 160,
        });
      }

      const arpMidi = arpSet[step % arpSet.length];
      this.playSynthNote({
        midi: arpMidi,
        type: 'square',
        detune: 5,
        duration: 0.16,
        attack: 0.006,
        gain: 0.04 + this.intensity * 0.04,
        cutoff: 1400 + this.intensity * 2200,
        cutoffEnd: 420,
        sendDelay: true,
      });

      if (barStep % 4 === 0) this.playKick(0.26, 145);
      if (barStep === 4 || barStep === 12) this.playSnare(0.15, 2300, 0.18);
      if (barStep % 2 === 1) this.playHat(0.045, barStep === 15);

      const lead = leadPattern[barStep];
      if (lead > 0 && (this.intensity > 0.18 || barIdx >= 2)) {
        this.playSynthNote({
          midi: lead,
          type: 'sawtooth',
          detune: -6,
          duration: 0.34,
          attack: 0.015,
          gain: 0.052 + this.intensity * 0.052,
          cutoff: 2200,
          cutoffEnd: 650,
          sendDelay: true,
        });
      }
    }, 130);
  }

  private stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    for (const src of this.ambientSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // ignore
      }
    }
    this.ambientSources = [];

    for (const node of this.ambientNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.ambientNodes = [];

    try {
      this.musicDelayL?.disconnect();
      this.musicDelayR?.disconnect();
      this.musicDry?.disconnect();
      this.musicMaster?.disconnect();
      this.padFilter?.disconnect();
    } catch {
      // ignore
    }

    this.musicDelayL = null;
    this.musicDelayR = null;
    this.musicDry = null;
    this.musicMaster = null;
    this.padFilter = null;
  }
}

export const soundEngine = new SoundEngine();
