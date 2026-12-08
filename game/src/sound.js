// sound.js — every sound in Derby Nusantara, synthesized live with WebAudio.
// One job: whistle, kick, cheer and horn. No audio files, no network, no autoplay:
// the context is created on the first user gesture.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._noiseBuffer = null;
  }

  /** Call from a user gesture (keydown / click). Safe to call repeatedly. */
  unlock() {
    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
      } catch {
        return;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  _noise() {
    if (this._noiseBuffer) return this._noiseBuffer;
    const len = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this._noiseBuffer = buffer;
    return buffer;
  }

  _tone(freq, seconds, type, gainValue, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  kick() {
    this._tone(150, 0.12, 'sine', 0.5);
    this._tone(70, 0.16, 'sine', 0.4, 0.01);
  }

  pass() {
    this._tone(220, 0.07, 'triangle', 0.22);
  }

  bounce() {
    this._tone(180, 0.05, 'sine', 0.15);
  }

  whistle(times = 1) {
    for (let i = 0; i < times; i++) {
      this._tone(2350, 0.28, 'square', 0.06, i * 0.35);
      this._tone(2450, 0.28, 'square', 0.04, i * 0.35);
    }
  }

  goalHorn() {
    this._tone(392, 0.7, 'sawtooth', 0.12);
    this._tone(523, 0.7, 'sawtooth', 0.1, 0.05);
    this._tone(659, 0.9, 'sawtooth', 0.1, 0.1);
  }

  /** Crowd roar: filtered noise swelling up, then fading. */
  cheer(seconds = 2.2) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noise();
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.32, t0 + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(t0);
    src.stop(t0 + seconds + 0.05);
  }
}
