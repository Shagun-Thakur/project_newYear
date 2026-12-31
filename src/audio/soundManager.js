/**
 * Lightweight Web Audio Manager (Milestone 1 Audio Spec)
 * - No autoplay; unlocks on first explicit user interaction
 * - Independent Music and SFX toggles
 * - Upbeat New Year Party synth loop + SFX via Web Audio API
 */

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.unlocked = false;
    this._discoTimer = null;
    this._discoActive = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this._discoActive && this.musicEnabled) {
      this._startDiscoLoop();
    }
  }

  setSfx(enabled) {
    this.sfxEnabled = Boolean(enabled);
  }

  setMusic(enabled) {
    this.musicEnabled = Boolean(enabled);
    if (!this.musicEnabled) {
      this._clearDiscoTimer();
    } else if (this._discoActive && this.unlocked) {
      this._startDiscoLoop();
    }
  }

  playThrow() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.14);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playHit(bonus = false) {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = bonus ? [659.25, 880, 1174.66] : [440, 587.33];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(0.14, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.18);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.19);
    });
  }

  playMiss() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  /** Playful round-end chime when Game Over appears */
  playGameOver() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [783.99, 659.25, 523.25];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.11);
      gain.gain.setValueAtTime(0.18, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.28);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.3);
    });
  }

  /** Rising-pitch ice crack SFX for tapping the giant 2026 block */
  playIceCrack(step = 1) {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 260 + step * 75;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.09);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /** Warm, punchy disco rave beat (sub-bass kick + crisp clap + funky bass) */
  startDiscoBeat() {
    this._discoActive = true;
    if (!this.musicEnabled || !this.unlocked || !this.ctx || this._discoTimer) return;
    this._startDiscoLoop();
  }

  _startDiscoLoop() {
    if (!this.musicEnabled || !this.ctx || this._discoTimer) return;
    let beatStep = 0;
    const bassNotes = [65.41, 0, 65.41, 77.78, 87.31, 0, 98.0, 77.78];

    const tick = () => {
      if (!this.musicEnabled || !this._discoActive || !this.ctx) return;
      const now = this.ctx.currentTime;

      // Four-on-the-floor warm kick on even steps
      if (beatStep % 2 === 0) {
        const kick = this.ctx.createOscillator();
        const kGain = this.ctx.createGain();
        kick.type = 'sine';
        kick.frequency.setValueAtTime(115, now);
        kick.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        kGain.gain.setValueAtTime(0.28, now);
        kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        kick.connect(kGain).connect(this.ctx.destination);
        kick.start(now);
        kick.stop(now + 0.17);
      }

      // Soft clap/snare on backbeats (steps 2, 6)
      if (beatStep % 4 === 2) {
        const bufSize = Math.floor(this.ctx.sampleRate * 0.08);
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.3));
        }
        const clap = this.ctx.createBufferSource();
        clap.buffer = buf;
        const cGain = this.ctx.createGain();
        cGain.gain.setValueAtTime(0.11, now);
        cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        clap.connect(cGain).connect(this.ctx.destination);
        clap.start(now);
      }

      // Warm groovy sub-bassline
      const bFreq = bassNotes[beatStep % bassNotes.length];
      if (bFreq > 0) {
        const bass = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bass.type = 'triangle';
        bass.frequency.setValueAtTime(bFreq, now);
        bGain.gain.setValueAtTime(0.12, now);
        bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        bass.connect(bGain).connect(this.ctx.destination);
        bass.start(now);
        bass.stop(now + 0.19);
      }

      beatStep += 1;
    };

    tick();
    this._discoTimer = setInterval(tick, 240);
  }

  _clearDiscoTimer() {
    if (this._discoTimer) {
      clearInterval(this._discoTimer);
      this._discoTimer = null;
    }
  }

  stopDiscoBeat() {
    this._discoActive = false;
    this._clearDiscoTimer();
  }

  playFanfare() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.14, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.45);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.46);
    });
  }

  /** Huge celebratory boom + confetti pop + grand fanfare */
  playGrandCelebration() {
    if (!this.sfxEnabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(140, now);
    boom.frequency.exponentialRampToValueAtTime(36, now + 0.55);
    boomGain.gain.setValueAtTime(0.45, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    boom.connect(boomGain).connect(this.ctx.destination);
    boom.start(now);
    boom.stop(now + 0.62);

    const bufSize = Math.floor(this.ctx.sampleRate * 0.45);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.25));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.28, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    noise.connect(noiseGain).connect(this.ctx.destination);
    noise.start(now);

    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + 0.08 + i * 0.07);
      gain.gain.setValueAtTime(0.22, now + 0.08 + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08 + i * 0.07 + 0.75);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now + 0.08 + i * 0.07);
      osc.stop(now + 0.08 + i * 0.07 + 0.78);
    });
  }
}
