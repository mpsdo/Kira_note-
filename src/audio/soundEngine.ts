import { MusicTrackId } from '../types';

export interface MusicTrackOption {
  id: MusicTrackId;
  label: string;
  shortLabel: string;
  description: string;
  isLive?: boolean;
}

export const MUSIC_TRACKS: MusicTrackOption[] = [
  {
    id: 'lofi-girl-live',
    label: 'Lofi Girl — Rádio 24h (YouTube)',
    shortLabel: 'Lofi Girl (Live)',
    description: 'A famosa rádio oficial Lofi Girl ao vivo do YouTube — beats to relax/study to (requer internet)',
    isLive: true,
  },
  {
    id: 'kira-suspense',
    label: 'Tensão do Caderno',
    shortLabel: 'Suspense',
    description: 'Ostinato dramático estilo thriller anime que acelera a intensidade conforme você escreve',
  },
  {
    id: 'lofi-rain',
    label: 'Lo-Fi Chuva de Tóquio',
    shortLabel: 'Lo-Fi Chuva',
    description: 'Acordes suaves de piano Rhodes, chuva na janela e batida relaxante para foco',
  },
  {
    id: 'synthwave-code',
    label: 'Cyber Código (Synthwave)',
    shortLabel: 'Synthwave',
    description: 'Batida eletrônica retrô 80s com arpejos analógicos ideal para programar',
  },
  {
    id: 'piano-nocturne',
    label: 'Noturno Gótico (Piano)',
    shortLabel: 'Piano Gótico',
    description: 'Piano melancólico cinematográfico com cordas graves e eco suave',
  },
];

// MIDI note number -> frequency in Hz
function midiToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private sfxEnabled = true;
  private sfxVolume = 0.65;
  private musicEnabled = false;
  private musicTrack: MusicTrackId = 'kira-suspense';
  private musicVolume = 0.4;
  private intensity = 0; // 0..1 driven by WPM/combo

  // Music graph & scheduler state
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicMaster: GainNode | null = null;
  private musicDry: GainNode | null = null;
  private musicDelay: DelayNode | null = null;
  private musicDelayFeedback: GainNode | null = null;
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
    const length = sampleRate * 2.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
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

    const shouldPlayProcedural = this.musicEnabled && this.musicTrack !== 'lofi-girl-live';
    const wasPlayingProcedural = prevMusic && prevTrack !== 'lofi-girl-live';

    if (this.musicMaster && this.ctx) {
      this.musicMaster.gain.setTargetAtTime(
        shouldPlayProcedural ? this.musicVolume * 0.55 : 0,
        this.ctx.currentTime,
        0.15
      );
    }

    if (shouldPlayProcedural && (!wasPlayingProcedural || prevTrack !== this.musicTrack)) {
      this.startMusic();
    } else if (!shouldPlayProcedural && wasPlayingProcedural) {
      this.stopMusic();
    }
  }

  public setIntensity(val: number) {
    this.intensity = Math.max(0, Math.min(1, val));
    if (this.padFilter && this.ctx) {
      this.padFilter.frequency.setTargetAtTime(
        240 + this.intensity * 900,
        this.ctx.currentTime,
        0.25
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
    const vol = this.sfxVolume * (isSpace ? 0.14 : 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 1.4, dur + 0.01);

    if (!isSpace) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620 + Math.random() * 240, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.022);

      const tapGain = ctx.createGain();
      tapGain.gain.setValueAtTime(this.sfxVolume * 0.07, now);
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
      filter.Q.value = 3.2;

      const gain = ctx.createGain();
      const peak = this.sfxVolume * (idx === 0 ? 0.38 : 0.28);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t, Math.random() * 1.2, dur + 0.01);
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
    gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.8, dur + 0.01);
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
    gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.15, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.8, dur + 0.01);
  }

  /** Dramatic pen slash sound when checking off / crossing out a task */
  public playPenStrike() {
    if (!this.sfxEnabled || this.sfxVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const dur = 0.22;

    // Fast sweeping ink-on-paper slash
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.frequency.exponentialRampToValueAtTime(950, now + dur);
    filter.Q.value = 2.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(this.sfxVolume * 0.42, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.6, dur + 0.02);

    // Crisp confirming chime overtone
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now + 0.04); // D5
    osc.frequency.exponentialRampToValueAtTime(880.0, now + 0.16); // A5

    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.001, now + 0.04);
    cg.gain.linearRampToValueAtTime(this.sfxVolume * 0.09, now + 0.06);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(cg);
    cg.connect(ctx.destination);
    osc.start(now + 0.04);
    osc.stop(now + 0.26);
  }

  // ==================== INSTRUMENT SYNTH HELPERS ====================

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
    filter.frequency.setValueAtTime(opts.cutoff ?? 2400, now);
    if (opts.cutoffEnd) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(80, opts.cutoffEnd),
        now + opts.duration
      );
    }

    const g = ctx.createGain();
    const atk = opts.attack ?? 0.012;
    g.gain.setValueAtTime(0.0008, now);
    g.gain.linearRampToValueAtTime(opts.gain, now + atk);
    g.gain.exponentialRampToValueAtTime(0.0008, now + opts.duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicDry);
    if (opts.sendDelay && this.musicDelay) {
      g.connect(this.musicDelay);
    }

    osc.start(now);
    osc.stop(now + opts.duration + 0.03);
  }

  private playKick(vol = 0.28, punchHz = 135) {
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

  private playSnare(vol = 0.14, bright = 1800, dur = 0.13) {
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
    src.start(now, Math.random(), dur + 0.02);
  }

  private playHat(vol = 0.055, open = false) {
    if (!this.ctx || !this.musicDry || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const dur = open ? 0.14 : 0.04;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6800;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.musicDry);
    src.start(now, Math.random(), dur + 0.01);
  }

  // ==================== 4 PROCEDURAL MUSIC TRACKS ====================

  private startMusic() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopMusic();

    this.musicMaster = ctx.createGain();
    this.musicMaster.gain.setValueAtTime(0.001, ctx.currentTime);
    this.musicMaster.gain.linearRampToValueAtTime(this.musicVolume * 0.55, ctx.currentTime + 0.55);
    this.musicMaster.connect(ctx.destination);

    this.musicDry = ctx.createGain();
    this.musicDry.gain.value = 0.9;
    this.musicDry.connect(this.musicMaster);

    // Stereo-feel feedback echo bus for cinematic depth
    this.musicDelay = ctx.createDelay(1.0);
    this.musicDelay.delayTime.value =
      this.musicTrack === 'synthwave-code'
        ? 0.26
        : this.musicTrack === 'piano-nocturne'
          ? 0.36
          : 0.31;

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1800;

    this.musicDelayFeedback = ctx.createGain();
    this.musicDelayFeedback.gain.value = this.musicTrack === 'piano-nocturne' ? 0.42 : 0.32;

    const delayWet = ctx.createGain();
    delayWet.gain.value = 0.36;

    this.musicDelay.connect(delayFilter);
    delayFilter.connect(this.musicDelayFeedback);
    this.musicDelayFeedback.connect(this.musicDelay);
    delayFilter.connect(delayWet);
    delayWet.connect(this.musicMaster);

    this.ambientNodes.push(delayFilter, delayWet);

    this.musicStep = 0;

    if (this.musicTrack === 'kira-suspense') {
      this.startKiraSuspenseTrack(ctx);
    } else if (this.musicTrack === 'lofi-rain') {
      this.startLofiRainTrack(ctx);
    } else if (this.musicTrack === 'synthwave-code') {
      this.startSynthwaveTrack();
    } else {
      this.startPianoNocturneTrack(ctx);
    }
  }

  /** Track 1: Tensão do Caderno (Dark Anime Thriller Ostinato in D Harmonic Minor) */
  private startKiraSuspenseTrack(ctx: AudioContext) {
    // Low Gothic Cello/Organ Drone
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 260;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.14;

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

    // Classic anime detective/thriller ostinato (16-step phrase)
    const motif = [
      74, 69, 72, 69, 75, 69, 74, 65,
      74, 69, 72, 76, 77, 76, 74, 73,
    ];
    const bassSeq = [38, 38, 41, 40, 38, 36, 37, 33]; // D2, F2, E2, D2, C2, C#2, A1

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const step = this.musicStep++;
      const note = motif[step % motif.length];

      // Plucked harpsichord/clean-guitar thriller arp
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

      // Harmonic counter-octave on fast typing
      if (this.intensity > 0.28 && step % 2 === 0) {
        this.playSynthNote({
          midi: note - 12,
          type: 'sawtooth',
          duration: 0.18,
          attack: 0.01,
          gain: 0.03 + this.intensity * 0.05,
          cutoff: 900 + this.intensity * 1100,
          cutoffEnd: 260,
          sendDelay: true,
        });
      }

      // Dramatic staccato cello bass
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

      // Tense heartbeat timpani + ticking pulse as intensity climbs
      if (step % 4 === 0) {
        this.playKick(0.16 + this.intensity * 0.18, 95);
      }
      if (this.intensity > 0.2 && step % 2 === 1) {
        this.playHat(0.03 + this.intensity * 0.045, false);
      }

      // Haunting cathedral choir swell
      if (step % 16 === 0) {
        const choirNote = step % 32 === 0 ? 69 : 70; // A4 / Bb4 tension
        this.playSynthNote({
          midi: choirNote,
          type: 'sine',
          duration: 1.8,
          attack: 0.35,
          gain: 0.045 + this.intensity * 0.07,
          cutoff: 1200,
          sendDelay: true,
        });
      }
    }, 205);
  }

  /** Track 2: Lo-Fi Chuva de Tóquio (Chill Jazz Rhodes + Rain + Soft Boom-Bap) */
  private startLofiRainTrack(ctx: AudioContext) {
    // Gentle filtered window rain bed
    if (this.noiseBuffer) {
      const rain = ctx.createBufferSource();
      rain.buffer = this.noiseBuffer;
      rain.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1150;
      rainFilter.Q.value = 0.55;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.055;

      rain.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(this.musicMaster!);
      rain.start();
      this.ambientSources.push(rain);
      this.ambientNodes.push(rainFilter, rainGain);
    }

    // Lush jazzy Lo-Fi progression: Dm9 -> G13 -> Cmaj9 -> A7b9
    const chords = [
      [50, 57, 60, 64, 67], // Dm9
      [43, 53, 59, 62, 64], // G13
      [48, 55, 59, 62, 64], // Cmaj9
      [45, 55, 58, 61, 64], // A7b9
    ];
    const melody = [74, 0, 72, 69, 0, 67, 69, 0, 71, 0, 72, 74, 0, 69, 67, 0];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const step = this.musicStep++;
      const barStep = step % 16;
      const chordIdx = Math.floor(step / 16) % chords.length;
      const chord = chords[chordIdx];

      // Warm Rhodes chord on beat 1 (and gentle syncopated restrike on beat 3.5)
      if (barStep === 0 || barStep === 10) {
        chord.forEach((m, idx) => {
          window.setTimeout(() => {
            this.playSynthNote({
              midi: m,
              type: 'sine',
              detune: (idx - 2) * 3,
              duration: barStep === 0 ? 2.4 : 1.1,
              attack: 0.035,
              gain: barStep === 0 ? 0.068 : 0.042,
              cutoff: 1350,
              cutoffEnd: 520,
              sendDelay: true,
            });
          }, idx * 18);
        });
      }

      // Warm sub-bass root
      if (barStep === 0 || barStep === 6) {
        this.playSynthNote({
          midi: chord[0] - 12,
          type: 'sine',
          duration: 1.1,
          attack: 0.03,
          gain: 0.16,
          cutoff: 240,
        });
      }

      // Dusty Lo-Fi boom-bap drums
      if (barStep === 0 || barStep === 10) {
        this.playKick(0.24, 108);
      }
      if (barStep === 4 || barStep === 12) {
        this.playSnare(0.11, 1300, 0.11);
      }
      if (barStep % 2 === 0) {
        this.playHat(barStep % 4 === 2 ? 0.042 : 0.025, false);
      }

      // Soft Rhodes top melody sparkles when typing
      const melNote = melody[step % melody.length];
      if (melNote > 0 && (this.intensity > 0.12 || step % 32 >= 16)) {
        this.playSynthNote({
          midi: melNote,
          type: 'triangle',
          duration: 0.65,
          attack: 0.02,
          gain: 0.045 + this.intensity * 0.045,
          cutoff: 1400,
          cutoffEnd: 500,
          sendDelay: true,
        });
      }
    }, 190); // ~79 BPM 16th groove
  }

  /** Track 3: Cyber Código (Energetic 80s Synthwave in A minor) */
  private startSynthwaveTrack() {
    const bassProg = [33, 29, 36, 31]; // A1, F1, C2, G1
    const arpChords = [
      [57, 60, 64, 69], // Am
      [53, 57, 60, 65], // F
      [55, 60, 64, 67], // C
      [55, 59, 62, 67], // G
    ];
    const leadPattern = [76, 0, 72, 74, 76, 0, 79, 76, 74, 0, 72, 71, 72, 0, 69, 0];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const step = this.musicStep++;
      const barStep = step % 16;
      const barIdx = Math.floor(step / 16) % 4;
      const bassMidi = bassProg[barIdx];
      const arpSet = arpChords[barIdx];

      // Driving 8th-note retro sawtooth bassline
      if (barStep % 2 === 0) {
        this.playSynthNote({
          midi: barStep % 4 === 2 ? bassMidi + 12 : bassMidi,
          type: 'sawtooth',
          duration: 0.21,
          attack: 0.008,
          gain: 0.125,
          cutoff: 520 + this.intensity * 780,
          cutoffEnd: 160,
        });
      }

      // Shimmering 16th-note Juno arpeggiator
      const arpMidi = arpSet[step % arpSet.length];
      this.playSynthNote({
        midi: arpMidi,
        type: 'square',
        detune: 5,
        duration: 0.16,
        attack: 0.006,
        gain: 0.042 + this.intensity * 0.04,
        cutoff: 1400 + this.intensity * 2200,
        cutoffEnd: 420,
        sendDelay: true,
      });

      // Punchy 80s Kick & Gated Snare
      if (barStep % 4 === 0) {
        this.playKick(0.28, 145);
      }
      if (barStep === 4 || barStep === 12) {
        this.playSnare(0.16, 2300, 0.18);
      }
      if (barStep % 2 === 1) {
        this.playHat(0.048, barStep === 15);
      }

      // Glowing neon synthwave lead melody as you code faster!
      const lead = leadPattern[barStep];
      if (lead > 0 && (this.intensity > 0.18 || barIdx >= 2)) {
        this.playSynthNote({
          midi: lead,
          type: 'sawtooth',
          detune: -6,
          duration: 0.34,
          attack: 0.015,
          gain: 0.055 + this.intensity * 0.055,
          cutoff: 2200,
          cutoffEnd: 650,
          sendDelay: true,
        });
      }
    }, 130); // ~115 BPM 16th grid
  }

  /** Track 4: Noturno Gótico (Cinematic Solo Piano & Warm Cello in E minor) */
  private startPianoNocturneTrack(ctx: AudioContext) {
    // Soft warm string pad undertone
    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = 'lowpass';
    this.padFilter.frequency.value = 420;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.075;

    const s1 = ctx.createOscillator();
    s1.type = 'triangle';
    s1.frequency.value = midiToFreq(40); // E2
    const s2 = ctx.createOscillator();
    s2.type = 'sine';
    s2.frequency.value = midiToFreq(47); // B2

    s1.connect(this.padFilter);
    s2.connect(this.padFilter);
    this.padFilter.connect(padGain);
    padGain.connect(this.musicDry!);
    s1.start();
    s2.start();
    this.ambientSources.push(s1, s2);
    this.ambientNodes.push(padGain);

    // 4-bar classical piano nocturne arpeggios: Em -> Cmaj7 -> G -> B7
    const arps = [
      [52, 59, 64, 67, 71, 67, 64, 59], // Em
      [48, 55, 60, 64, 71, 64, 60, 55], // Cmaj7
      [43, 50, 55, 59, 62, 59, 55, 50], // G
      [47, 54, 59, 63, 66, 63, 59, 54], // B7
    ];
    const rightHand = [
      76, 0, 79, 0, 78, 0, 76, 71,
      72, 0, 76, 0, 74, 0, 72, 67,
      71, 0, 74, 0, 76, 0, 74, 71,
      75, 0, 78, 0, 79, 0, 78, 75,
    ];

    this.musicTimer = window.setInterval(() => {
      if (!this.musicEnabled) return;
      const step = this.musicStep++;
      const bar = Math.floor(step / 8) % arps.length;
      const leftMidi = arps[bar][step % 8];

      // Expressive felt piano left hand
      this.playSynthNote({
        midi: leftMidi,
        type: 'triangle',
        duration: 0.95,
        attack: 0.014,
        gain: step % 8 === 0 ? 0.13 : 0.085,
        cutoff: 1900,
        cutoffEnd: 380,
        sendDelay: true,
      });

      // Harmonic piano shimmer layer
      this.playSynthNote({
        midi: leftMidi + 12,
        type: 'sine',
        duration: 0.55,
        attack: 0.012,
        gain: 0.025,
        cutoff: 2400,
        sendDelay: true,
      });

      // Expressive right-hand nocturne melody
      const mel = rightHand[step % rightHand.length];
      if (mel > 0) {
        this.playSynthNote({
          midi: mel,
          type: 'triangle',
          duration: 1.3,
          attack: 0.016,
          gain: 0.085 + this.intensity * 0.055,
          cutoff: 2500 + this.intensity * 1000,
          cutoffEnd: 460,
          sendDelay: true,
        });
      }
    }, 285);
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
      this.musicDelay?.disconnect();
      this.musicDelayFeedback?.disconnect();
      this.musicDry?.disconnect();
      this.musicMaster?.disconnect();
      this.padFilter?.disconnect();
    } catch {
      // ignore
    }

    this.musicDelay = null;
    this.musicDelayFeedback = null;
    this.musicDry = null;
    this.musicMaster = null;
    this.padFilter = null;
  }
}

export const soundEngine = new SoundEngine();
