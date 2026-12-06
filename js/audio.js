// Lightweight Procedural Web Audio Engine (Zero external assets, mobile-friendly)
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.engineOsc = null;
    this.engineGain = null;
    this.rainNode = null;
    this.rainGain = null;
  }

  ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq, duration = 0.12, type = 'sine', gainVal = 0.08) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  clueFound() {
    this.playTone(587.33, 0.14, 'triangle', 0.12);
    setTimeout(() => this.playTone(880, 0.24, 'triangle', 0.12), 110);
  }

  puzzleSolved() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      setTimeout(() => this.playTone(f, 0.22, 'triangle', 0.1), i * 90);
    });
  }

  crash(intensity = 1) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const dur = 0.18;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;
    const gain = ctx.createGain();
    gain.gain.value = Math.min(0.28, 0.12 * intensity);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  horn() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.playTone(340, 0.16, 'sawtooth', 0.06);
    this.playTone(425, 0.16, 'sawtooth', 0.06);
  }

  updateEngine(inCar, speed) {
    if (!this.enabled || !inCar) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (!this.engineOsc) {
      this.engineOsc = ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 210;
      this.engineGain = ctx.createGain();
      this.engineGain.gain.value = 0;
      this.engineOsc.connect(filter);
      filter.connect(this.engineGain);
      this.engineGain.connect(ctx.destination);
      this.engineOsc.start();
    }
    const absSpd = Math.abs(speed);
    this.engineOsc.frequency.setTargetAtTime(46 + absSpd * 2.6, ctx.currentTime, 0.08);
    this.engineGain.gain.setTargetAtTime(0.015 + Math.min(0.03, absSpd * 0.001), ctx.currentTime, 0.1);
  }

  setRain(isRaining) {
    if (!this.enabled) isRaining = false;
    if (!isRaining) {
      if (this.rainGain && this.ctx) {
        this.rainGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
      }
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (!this.rainNode) {
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.rainNode = ctx.createBufferSource();
      this.rainNode.buffer = buf;
      this.rainNode.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      this.rainGain = ctx.createGain();
      this.rainGain.gain.value = 0;
      this.rainNode.connect(bp);
      bp.connect(this.rainGain);
      this.rainGain.connect(ctx.destination);
      this.rainNode.start();
    }
    this.rainGain.gain.setTargetAtTime(0.025, ctx.currentTime, 0.4);
  }
}
