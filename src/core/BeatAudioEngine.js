/**
 * Core Beat Audio Synthesizer & Piecewise-Tempo Beat Clock
 * Supports:
 *  - Browser WebAudio AND WeChat Mini Game wx.createWebAudioContext()
 *  - Zero-drift piecewise tempo maps (enables radio speed shifts L34 & ramp-ups L38/L40!)
 *  - 3 distinct procedural music genres (TOY_POP / CYBER_OFFICE / GUOFENG_CHEF)
 *  - All 10 atomic gesture SFX + Special Modifier cues + 5 unlockable comedy SFX packs!
 */

export class BeatAudioEngine {
  constructor(platformAdapter = null) {
    this.platform = platformAdapter;
    this.ctx = null;
    this.masterGain = null;
    this.muted = false;
    this.calibrationMs = 0;
    this.sfxPack = 'DEFAULT'; // 'DEFAULT' | 'WOODFISH' | 'CHICKEN' | 'MEOW' | 'MECH_KEY'

    // Transport state
    this.isPlaying = false;
    this.baseBpm = 110;
    this.tempoMap = [{ beat: 0, bpm: 110, sec: 0 }];
    this.musicStyle = 'TOY_POP';
    this.startTime = 0;
    this.nextScheduledStep = 0; // 16th-note step index (4 steps per beat)
    this.schedulerTimer = null;
    this.totalBeats = 64;
  }

  ensureContext() {
    if (!this.ctx) {
      if (this.platform && typeof this.platform.createAudioContext === 'function') {
        this.ctx = this.platform.createAudioContext();
      } else {
        const AudioCtx = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext))
          || (typeof wx !== 'undefined' && wx.createWebAudioContext && (() => wx.createWebAudioContext()));
        this.ctx = typeof AudioCtx === 'function'
          ? (AudioCtx.prototype ? new AudioCtx() : AudioCtx())
          : null;
      }
      if (this.ctx) {
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.76;
        this.masterGain.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.76, this.ctx.currentTime, 0.02);
    }
  }

  setCalibrationMs(ms) {
    this.calibrationMs = ms;
  }

  setSfxPack(packId) {
    this.sfxPack = packId || 'DEFAULT';
  }

  // ==================== PIECEWISE TEMPO MAP (EXACT BEAT <-> SEC) ====================

  _buildTempoMap(baseBpm, tempoChanges = []) {
    const sorted = [{ beat: 0, bpm: baseBpm }];
    for (const tc of tempoChanges) {
      if (tc.beat > 0 && tc.bpm > 40) {
        sorted.push({ beat: tc.beat, bpm: tc.bpm });
      }
    }
    sorted.sort((a, b) => a.beat - b.beat);
    const map = [];
    let accSec = 0;
    for (let i = 0; i < sorted.length; i++) {
      const cur = sorted[i];
      if (i > 0) {
        const prev = sorted[i - 1];
        accSec += (cur.beat - prev.beat) * (60 / prev.bpm);
      }
      map.push({ beat: cur.beat, bpm: cur.bpm, sec: accSec });
    }
    this.tempoMap = map;
  }

  beatToSec(beat) {
    if (beat <= 0) return beat * (60 / this.tempoMap[0].bpm);
    let seg = this.tempoMap[0];
    for (let i = 1; i < this.tempoMap.length; i++) {
      if (beat >= this.tempoMap[i].beat) seg = this.tempoMap[i];
      else break;
    }
    return seg.sec + (beat - seg.beat) * (60 / seg.bpm);
  }

  secToBeat(sec) {
    if (sec <= 0) return sec / (60 / this.tempoMap[0].bpm);
    let seg = this.tempoMap[0];
    for (let i = 1; i < this.tempoMap.length; i++) {
      if (sec >= this.tempoMap[i].sec) seg = this.tempoMap[i];
      else break;
    }
    return seg.beat + (sec - seg.sec) / (60 / seg.bpm);
  }

  getBpmAtBeat(beat) {
    let seg = this.tempoMap[0];
    for (let i = 1; i < this.tempoMap.length; i++) {
      if (beat >= this.tempoMap[i].beat) seg = this.tempoMap[i];
      else break;
    }
    return seg.bpm;
  }

  getBeatDurationSec(atBeat = null) {
    const bpm = atBeat === null ? this.getBpmAtBeat(this.getCurrentBeat()) : this.getBpmAtBeat(atBeat);
    return 60 / bpm;
  }

  getCurrentBeat() {
    if (!this.isPlaying || !this.ctx) return 0;
    const elapsed = this.ctx.currentTime - this.startTime - this.calibrationMs / 1000;
    return this.secToBeat(elapsed);
  }

  startTrack({ bpm, tempoChanges = [], musicStyle = 'TOY_POP', leadInSec = 0.15, totalBeats = 64, resumeBeat = 0 }) {
    const ctx = this.ensureContext();
    this.stopTrack();
    this.baseBpm = bpm;
    this._buildTempoMap(bpm, tempoChanges);
    this.musicStyle = musicStyle;
    this.totalBeats = totalBeats;

    if (!ctx) {
      this.isPlaying = false;
      return;
    }

    const resumeSec = resumeBeat > 0 ? this.beatToSec(resumeBeat) : 0;
    this.startTime = ctx.currentTime + leadInSec - resumeSec;
    this.nextScheduledStep = Math.max(0, Math.floor(resumeBeat * 4));
    this.isPlaying = true;

    const lookaheadSec = 0.13;
    this.schedulerTimer = setInterval(() => {
      if (!this.isPlaying || !this.ctx) return;
      while (true) {
        const beatPos = this.nextScheduledStep / 4;
        if (beatPos > this.totalBeats + 2) break;
        const stepTime = this.startTime + this.beatToSec(beatPos);
        if (stepTime >= this.ctx.currentTime + lookaheadSec) break;
        if (stepTime >= this.ctx.currentTime - 0.05) {
          this._scheduleMusicStep(this.nextScheduledStep, Math.max(this.ctx.currentTime, stepTime));
        }
        this.nextScheduledStep++;
      }
    }, 25);
  }

  stopTrack() {
    this.isPlaying = false;
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }

  // ==================== PROCEDURAL ARCADE-POP MUSIC ====================

  _scheduleMusicStep(step, time) {
    const stepInBar = step % 16;
    const barIndex = Math.floor(step / 16);
    const beatIndex = Math.floor(step / 4);

    // First 4 beats: upbeat warmup count-in ("准备 3-2-1 GO!")
    if (beatIndex < 4) {
      if (stepInBar % 4 === 0) {
        this._kick(time, 0.85);
        this._woodblock(time, beatIndex === 3 ? 1200 : 880, 0.34);
      }
      if (stepInBar % 4 === 2) {
        this._hihat(time, 0.09, false);
      }
      return;
    }

    if (this.musicStyle === 'CYBER_OFFICE') {
      this._scheduleCyberOffice(stepInBar, barIndex, time);
    } else if (this.musicStyle === 'GUOFENG_CHEF') {
      this._scheduleGuofengChef(stepInBar, barIndex, time);
    } else {
      this._scheduleToyPop(stepInBar, barIndex, time);
    }
  }

  _scheduleToyPop(stepInBar, barIndex, time) {
    if (stepInBar % 4 === 0) this._kick(time, 0.72);
    if (stepInBar === 4 || stepInBar === 12) this._snare(time, 0.34);
    if (stepInBar % 2 === 0) this._hihat(time, stepInBar % 4 === 2 ? 0.14 : 0.06, stepInBar === 14);

    const progression = [130.81, 196.0, 220.0, 174.61];
    const root = progression[barIndex % 4];
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 14) {
      this._bassNote(time, root * (stepInBar === 6 || stepInBar === 14 ? 1.5 : 1), 0.15, 'triangle', 0.27);
    }

    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const melodyPattern = [
      [0, -1, 2, -1, 3, -1, 2, 1, 0, -1, 3, -1, 4, -1, 3, -1],
      [4, -1, 3, -1, 2, -1, 0, -1, 1, -1, 2, -1, 3, -1, -1, -1],
      [5, -1, 4, -1, 3, -1, 2, -1, 3, -1, 4, -1, 5, -1, 3, -1],
      [3, -1, 2, -1, 1, -1, 2, -1, 0, -1, -1, -1, 2, -1, 3, -1],
    ];
    const noteIdx = melodyPattern[barIndex % 4][stepInBar];
    if (noteIdx >= 0) this._leadNote(time, scale[noteIdx], 0.11, 'triangle', 0.14);
  }

  _scheduleCyberOffice(stepInBar, barIndex, time) {
    if (stepInBar === 0 || stepInBar === 4 || stepInBar === 8 || stepInBar === 10 || stepInBar === 12) {
      this._kick(time, stepInBar === 10 ? 0.45 : 0.78);
    }
    if (stepInBar === 4 || stepInBar === 12) this._snare(time, 0.38);
    if (stepInBar % 2 === 1) this._hihat(time, 0.12, stepInBar === 15);

    const bassProg = [110.0, 130.81, 146.83, 164.81];
    const root = bassProg[barIndex % 4];
    if (stepInBar % 2 === 0) {
      this._bassNote(time, root * (stepInBar % 4 === 2 ? 2 : 1), 0.1, 'sawtooth', 0.15);
    }
    const leadScale = [440, 523.25, 587.33, 659.25, 783.99];
    const pat = [0, -1, -1, 2, -1, 3, -1, 2, 4, -1, 3, -1, 2, -1, 1, -1];
    const idx = pat[stepInBar];
    if (idx >= 0) this._leadNote(time, leadScale[(idx + barIndex) % leadScale.length], 0.09, 'square', 0.085);
  }

  _scheduleGuofengChef(stepInBar, barIndex, time) {
    if (stepInBar === 0 || stepInBar === 8) this._kick(time, 0.84);
    if (stepInBar === 4 || stepInBar === 12) {
      this._woodblock(time, 940, 0.24);
      this._snare(time, 0.24);
    }
    if (stepInBar % 4 === 2) this._woodblock(time, 1320, 0.12);

    const guzheng = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99];
    const patterns = [
      [0, -1, 3, -1, 4, -1, 5, -1, 4, -1, 3, -1, 2, -1, 0, -1],
      [5, -1, 6, -1, 5, -1, 4, -1, 3, -1, 2, -1, 3, -1, -1, -1],
      [3, -1, 4, -1, 5, -1, 7, -1, 6, -1, 5, -1, 4, -1, 3, -1],
      [2, -1, 3, -1, 4, -1, 3, -1, 0, -1, 3, -1, 5, -1, -1, -1],
    ];
    const n = patterns[barIndex % 4][stepInBar];
    if (n >= 0) this._pluckNote(time, guzheng[n], 0.18, 0.22);
    if (stepInBar === 0 || stepInBar === 8) {
      this._bassNote(time, barIndex % 2 === 0 ? 146.83 : 110.0, 0.22, 'triangle', 0.24);
    }
  }

  // ==================== LOW-LEVEL SYNTH VOICES ====================

  _kick(time, vol = 0.7) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  _snare(time, vol = 0.35) {
    if (!this.ctx) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.1);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(time);
    noise.stop(time + 0.1);
  }

  _hihat(time, vol = 0.1, open = false) {
    if (!this.ctx) return;
    const dur = open ? 0.14 : 0.04;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(time);
    noise.stop(time + dur + 0.01);
  }

  _noiseBurst(time, dur = 0.09, freq = 1400, vol = 0.35, filterType = 'bandpass') {
    if (!this.ctx) return;
    const safeDur = Math.max(0.02, dur);
    const bufferSize = Math.max(64, Math.floor(this.ctx.sampleRate * safeDur));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType || 'bandpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.001, vol), time);
    g.gain.exponentialRampToValueAtTime(0.001, time + safeDur);
    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(time);
    noise.stop(time + safeDur + 0.01);
  }

  _woodblock(time, freq = 900, vol = 0.25) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, time + 0.05);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.07);
  }

  _bassNote(time, freq, dur, type = 'triangle', vol = 0.25) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(vol, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _leadNote(time, freq, dur, type = 'triangle', vol = 0.14) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.001, time);
    g.gain.linearRampToValueAtTime(vol, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  _pluckNote(time, freq, dur, vol = 0.2) {
    this._leadNote(time, freq, dur, 'triangle', vol);
  }

  // ==================== UNLOCKABLE COMEDY SFX PACK OVERRIDE ====================

  _playSfxPackAccent(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx || this.sfxPack === 'DEFAULT') return false;
    const t = ctx.currentTime;
    const pitchBoost = Math.pow(1.028, Math.min(combo, 12));

    if (this.sfxPack === 'WOODFISH') {
      // Iconic "功德+1" hollow wooden fish knock!
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640 * pitchBoost, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.08);
      g.gain.setValueAtTime(0.45, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.1);
      return true;
    }
    if (this.sfxPack === 'CHICKEN') {
      // Hilarious rubber screaming chicken squawk!
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(720 * pitchBoost, t);
      osc.frequency.linearRampToValueAtTime(1180 * pitchBoost, t + 0.06);
      osc.frequency.exponentialRampToValueAtTime(360, t + 0.2);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 3;
      g.gain.setValueAtTime(0.38, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.22);
      return true;
    }
    if (this.sfxPack === 'MEOW') {
      // Cute synthesized "Miao~" rising-falling cat meow!
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(580 * pitchBoost, t);
      osc.frequency.exponentialRampToValueAtTime(920 * pitchBoost, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(490 * pitchBoost, t + 0.19);
      g.gain.setValueAtTime(0.36, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.21);
      return true;
    }
    if (this.sfxPack === 'MECH_KEY') {
      // Ultra-crisp blue-switch mechanical keyboard THOCK + CLICK!
      this._woodblock(t, 2600, 0.35);
      this._woodblock(t + 0.015, 760 * pitchBoost, 0.32);
      return true;
    }
    return false;
  }

  // ==================== ALL 10 ATOMIC GESTURE & MODIFIER SFX ====================

  playUiTap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._woodblock(ctx.currentTime, 1050, 0.22);
  }

  playPreviewTick(accent = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._woodblock(ctx.currentTime, accent ? 1320 : 880, accent ? 0.35 : 0.22);
  }

  playCuePing(isTrap = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = isTrap ? 'sawtooth' : 'sine';
    if (isTrap) {
      osc.frequency.setValueAtTime(250, t);
      osc.frequency.linearRampToValueAtTime(170, t + 0.12);
    } else {
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.exponentialRampToValueAtTime(1040, t + 0.09);
    }
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  playClapHit(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._snare(ctx.currentTime, 0.52);
    this._snare(ctx.currentTime + 0.02, 0.36);
    this._kick(ctx.currentTime, 0.65);
    if (!this._playSfxPackAccent(combo)) {
      this._leadNote(ctx.currentTime, 523.25 * Math.pow(1.03, Math.min(combo, 12)), 0.12, 'triangle', 0.2);
    }
  }

  playPointSqueak(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this._playSfxPackAccent(combo)) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const base = 460 * Math.pow(1.025, Math.min(combo, 14));
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.95, t + 0.075);
    osc.frequency.exponentialRampToValueAtTime(base * 1.15, t + 0.16);
    g.gain.setValueAtTime(0.36, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  playBubblePop(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this._playSfxPackAccent(combo)) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const base = 340 * Math.pow(1.03, Math.min(combo, 12));
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 3.1, t + 0.065);
    g.gain.setValueAtTime(0.38, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  playTaikoHit(side = 'LEFT', combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this._playSfxPackAccent(combo)) {
      this._kick(ctx.currentTime, side === 'LEFT' ? 0.5 : 0.25);
      return;
    }
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (side === 'LEFT') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(78, t + 0.16);
      g.gain.setValueAtTime(0.62, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760 + Math.min(combo, 10) * 14, t);
      osc.frequency.exponentialRampToValueAtTime(420, t + 0.09);
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      this._snare(t, 0.22);
    }
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  playSlapHit(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Crisp comic whip-slap "WHAP!"
    this._snare(t, 0.65);
    if (!this._playSfxPackAccent(combo)) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(980, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.09);
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.11);
    }
  }

  playPunchHit(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Heavy leather boxing glove impact!
    this._kick(t, 0.88);
    this._snare(t, 0.35);
    if (!this._playSfxPackAccent(combo)) {
      this._woodblock(t, 320 + Math.min(combo, 12) * 20, 0.34);
    }
  }

  playSlamCharge() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(540, t + 0.28);
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.31);
  }

  playSlamImpact(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._kick(t, 0.96);
    this._snare(t, 0.45);
    if (this._playSfxPackAccent(combo)) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, t + 0.02);
    osc.frequency.exponentialRampToValueAtTime(155, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(640 + combo * 14, t + 0.24);
    g.gain.setValueAtTime(0.36, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t + 0.02);
    osc.stop(t + 0.28);
  }

  playShakeHit(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this._playSfxPackAccent(combo)) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const dir = combo % 2 === 0 ? 1 : -1;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(dir > 0 ? 480 : 720, t);
    osc.frequency.exponentialRampToValueAtTime(dir > 0 ? 780 : 440, t + 0.11);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  playThrowHit(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    if (this._playSfxPackAccent(combo)) return;
    // Whoosh upward + bright skip-splash!
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(1150, t + 0.14);
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.16);
    this._woodblock(t + 0.11, 1280, 0.2);
  }

  playStepHit(side = 'LEFT', combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this._playSfxPackAccent(combo)) return;
    const t = ctx.currentTime;
    const freq = side === 'LEFT' ? 230 : 310;
    this._woodblock(t, freq, 0.44);
    this._kick(t, 0.42);
  }

  playWipeHit(combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this._playSfxPackAccent(combo)) return;
    const t = ctx.currentTime;
    // Squeaky clean glass wipe!
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1250, t);
    osc.frequency.exponentialRampToValueAtTime(1950, t + 0.07);
    osc.frequency.exponentialRampToValueAtTime(1350, t + 0.13);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  playJumpDuckHit(dir = 'UP', combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this._playSfxPackAccent(combo)) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    if (dir === 'DOWN') {
      // Crisp downward slide-duck whoosh!
      osc.frequency.setValueAtTime(640, t);
      osc.frequency.exponentialRampToValueAtTime(175, t + 0.14);
      g.gain.setValueAtTime(0.36, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      this._snare(t, 0.22);
    } else {
      // Bouncy spring jump boing!
      const base = 300 * Math.pow(1.025, Math.min(combo, 12));
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 2.5, t + 0.14);
      g.gain.setValueAtTime(0.36, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    }
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playDodgeHit(side = 'LEFT', combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this._playSfxPackAccent(combo)) return;
    const t = ctx.currentTime;
    // Crisp high-speed side-dash zip!
    this._snare(t, 0.28);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const startF = side === 'LEFT' ? 540 : 720;
    const endF = side === 'LEFT' ? 920 : 1140;
    osc.frequency.setValueAtTime(startF, t);
    osc.frequency.exponentialRampToValueAtTime(endF, t + 0.09);
    g.gain.setValueAtTime(0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  playModifierCue(mod) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    if (mod === 'BLACKOUT') {
      this._woodblock(t, 1600, 0.3);
      this._bassNote(t + 0.03, 95, 0.25, 'sine', 0.35);
    } else if (mod === 'MIRROR') {
      [880, 1174, 1568].forEach((f, i) => this._leadNote(t + i * 0.045, f, 0.14, 'sine', 0.22));
    } else if (mod === 'SPEED_UP') {
      this._snare(t, 0.38);
      this._leadNote(t + 0.04, 1046, 0.12, 'sawtooth', 0.18);
    } else if (mod === 'INK_SPLASH') {
      this._kick(t, 0.65);
      this._snare(t + 0.02, 0.42);
    }
  }

  playFunnyFail() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(125, t + 0.28);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  playStageClear(stars = 3) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = stars >= 3
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._leadNote(t + idx * 0.095, f, 0.28, 'triangle', 0.28);
      this._leadNote(t + idx * 0.095, f * 0.5, 0.28, 'sine', 0.16);
    });
  }

  // ==================== TEST 2 REALISTIC WEAPON & GLASS SHATTER SFX ====================

  playGlassShatter(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Multi-grain high-Q crystalline glass tinkle + brittle crackle
    const grainCount = heavy ? 11 : 6;
    for (let i = 0; i < grainCount; i++) {
      const delay = i * (heavy ? 0.022 : 0.018) + Math.random() * 0.012;
      const freq = 2300 + Math.random() * 4800;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + delay + 0.09);
      g.gain.setValueAtTime(heavy ? 0.16 : 0.11, t + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + (heavy ? 0.13 : 0.08));
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t + delay);
      osc.stop(t + delay + 0.14);
    }
    this._noiseBurst(t, heavy ? 0.14 : 0.08, 3800, heavy ? 0.28 : 0.18, 'highpass');
  }

  playWeaponHit(weaponId = 'PAN', damageRatio = 0, combo = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const pitchBoost = Math.pow(1.015, Math.min(combo, 10));

    if (weaponId === 'PAN') {
      // Iconic cast-iron frying pan "CLANG!! / 咣当!" inharmonic metallic ring + punch thud
      this._kick(t, 0.55);
      const partials = [420, 695, 1185, 1940];
      partials.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f * pitchBoost, t);
        osc.frequency.exponentialRampToValueAtTime(f * 0.96, t + 0.34);
        g.gain.setValueAtTime(0.24 / (idx + 1), t);
        g.gain.exponentialRampToValueAtTime(0.001, t + (0.36 - idx * 0.05));
        osc.connect(g); g.connect(this.masterGain);
        osc.start(t); osc.stop(t + 0.38);
      });
    } else if (weaponId === 'GLOVE') {
      // Heavy meaty leather boxing punch THUD + compressed air punch
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(148, t);
      osc.frequency.exponentialRampToValueAtTime(36, t + 0.17);
      g.gain.setValueAtTime(0.85, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(g); g.connect(this.masterGain);
      osc.start(t); osc.stop(t + 0.2);
      this._noiseBurst(t, 0.065, 950, 0.38, 'bandpass');
    } else if (weaponId === 'HAMMER') {
      // Heavy sledgehammer anvil crash + immediate glass/stone shatter!
      this._kick(t, 0.95);
      this._noiseBurst(t, 0.12, 1400, 0.45, 'bandpass');
      this.playGlassShatter(damageRatio >= 0.65);
    } else if (weaponId === 'SLIPPER') {
      // Razor-sharp ultra-crisp rubber slipper slap "啪!!"
      this._noiseBurst(t, 0.045, 2200, 0.65, 'highpass');
      this._noiseBurst(t + 0.012, 0.06, 1300, 0.45, 'bandpass');
      this._woodblock(t, 920 * pitchBoost, 0.35);
    } else if (weaponId === 'EGG_TOMATO') {
      // Wet squishy tomato/egg SPLAT + crisp eggshell snap!
      this._woodblock(t, 1850, 0.28);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, t + 0.01);
      osc.frequency.exponentialRampToValueAtTime(85, t + 0.14);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, t + 0.01);
      lp.frequency.exponentialRampToValueAtTime(240, t + 0.14);
      lp.Q.value = 6;
      g.gain.setValueAtTime(0.32, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(lp); lp.connect(g); g.connect(this.masterGain);
      osc.start(t + 0.01); osc.stop(t + 0.16);
      this._noiseBurst(t + 0.01, 0.11, 780, 0.34, 'bandpass');
    } else if (weaponId === 'LASER') {
      // Sizzling plasma blade slash "滋嗡—斩!!"
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1480 * pitchBoost, t);
      osc.frequency.exponentialRampToValueAtTime(190, t + 0.17);
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(g); g.connect(this.masterGain);
      osc.start(t); osc.stop(t + 0.2);
      this._noiseBurst(t, 0.09, 3200, 0.32, 'highpass');
    } else if (weaponId === 'FREEZE') {
      // Sub-zero pressurized cryo-spray hiss + sparkling crystalline ice chimes!
      this._noiseBurst(t, 0.16, 4600, 0.32, 'highpass');
      [2950, 4180, 5620].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * pitchBoost, t + idx * 0.025);
        osc.frequency.exponentialRampToValueAtTime(f * 1.12, t + idx * 0.025 + 0.12);
        g.gain.setValueAtTime(0.14, t + idx * 0.025);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.025 + 0.15);
        osc.connect(g); g.connect(this.masterGain);
        osc.start(t + idx * 0.025); osc.stop(t + idx * 0.025 + 0.16);
      });
    } else if (weaponId === 'BOMB') {
      // Deep cinema KABOOM sub-bass drop + rumbling debris roar + heavy glass shatter!
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, t);
      osc.frequency.exponentialRampToValueAtTime(24, t + 0.36);
      g.gain.setValueAtTime(0.95, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      osc.connect(g); g.connect(this.masterGain);
      osc.start(t); osc.stop(t + 0.42);
      this._noiseBurst(t, 0.32, 420, 0.58, 'lowpass');
      this.playGlassShatter(true);
    } else if (weaponId === 'PAINTBALL') {
      // Pneumatic paintball marker pop + bubbly splatter!
      this._woodblock(t, 1280 * pitchBoost, 0.32);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, t + 0.015);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.11);
      g.gain.setValueAtTime(0.32, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(g); g.connect(this.masterGain);
      osc.start(t + 0.015); osc.stop(t + 0.13);
      this._noiseBurst(t + 0.015, 0.08, 1200, 0.28, 'bandpass');
    } else {
      this._kick(t, 0.65);
      this._snare(t, 0.4);
    }

    // Layer realistic glass shatter whenever heavy cracking/shatter thresholds hit!
    if (weaponId !== 'HAMMER' && weaponId !== 'BOMB' && (damageRatio >= 0.9 || (damageRatio >= 0.4 && Math.random() > 0.55))) {
      this.playGlassShatter(damageRatio >= 0.9);
    }
  }
}
