// Procedural WebAudio — every sound is synthesized, no external files.
import { clamp } from '../core/Util.js';

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.rainGain = null;
    this.windGain = null;
    this.unit = 1; // master intensity
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(this.ctx.destination);
    this._makeAmbience();
    return this.ctx;
  }

  _makeAmbience() {
    const ctx = this.ctx;
    // wind
    const wind = ctx.createBufferSource();
    const windBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const wdata = windBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < wdata.length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      wdata[i] = last * 3.5;
    }
    wind.buffer = windBuf; wind.loop = true;
    const windFilter = ctx.createBiquadFilter(); windFilter.type = 'lowpass'; windFilter.frequency.value = 480; windFilter.Q.value = 2;
    const windGain = ctx.createGain(); windGain.gain.value = 0;
    wind.connect(windFilter).connect(windGain).connect(this.master);
    wind.start();
    this.windGain = windGain;

    // rain
    const rain = ctx.createBufferSource();
    const rainBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const rdata = rainBuf.getChannelData(0);
    for (let i = 0; i < rdata.length; i++) rdata[i] = Math.random() * 2 - 1;
    rain.buffer = rainBuf; rain.loop = true;
    const rainFilter = ctx.createBiquadFilter(); rainFilter.type = 'bandpass'; rainFilter.frequency.value = 1400; rainFilter.Q.value = 0.6;
    const rainGain = ctx.createGain(); rainGain.gain.value = 0;
    rain.connect(rainFilter).connect(rainGain).connect(this.master);
    rain.start();
    this.rainGain = rainGain;
  }

  setAmbience({ wind = 0, rain = 0 }) {
    if (!this.ctx) return;
    if (this.windGain) this.windGain.gain.setTargetAtTime(wind * 0.4, this.ctx.currentTime, 0.6);
    if (this.rainGain) this.rainGain.gain.setTargetAtTime(rain * 0.5, this.ctx.currentTime, 0.6);
  }

  _env(gainNode, peak, decay = 0.2, attack = 0.005) {
    const t = this.ctx.currentTime;
    gainNode.gain.setValueAtTime(0.0001, t);
    gainNode.gain.exponentialRampToValueAtTime(peak, t + attack);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  }

  _tone(freq, type = 'sine', peak = 0.25, duration = 0.15, freqSlide = null) {
    if (this.muted || !this.ensure()) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (freqSlide !== null) osc.frequency.exponentialRampToValueAtTime(freqSlide, ctx.currentTime + duration);
    osc.connect(gain).connect(this.master);
    this._env(gain, peak, duration);
    osc.start(); osc.stop(ctx.currentTime + duration + 0.05);
  }

  _noise(peak = 0.3, decay = 0.2, filterFreq = 800, type = 'lowpass') {
    if (this.muted || !this.ensure()) return;
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * decay), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    src.connect(filter).connect(gain).connect(this.master);
    this._env(gain, peak, decay);
    src.start();
  }

  // ======= named sounds =======
  ui_click() { this._tone(520, 'triangle', 0.12, 0.06); }
  hover() { this._tone(700, 'triangle', 0.05, 0.04); }
  footstep() { this._noise(0.12, 0.07, 280, 'lowpass'); }
  chop() { this._tone(180, 'triangle', 0.22, 0.09); this._noise(0.18, 0.06, 700); }
  swing() { this._noise(0.2, 0.14, 1200, 'bandpass'); }
  hit() { this._tone(140, 'triangle', 0.28, 0.1); this._noise(0.22, 0.08, 500); }
  bowShot() { this._noise(0.3, 0.08, 600, 'bandpass'); this._tone(340, 'triangle', 0.1, 0.05); }
  hurt() { this._tone(200, 'sawtooth', 0.3, 0.28, 80); }
  eat() { this._tone(420, 'triangle', 0.18, 0.12, 300); }
  drink() { this._tone(500, 'sine', 0.14, 0.22, 700); }
  growl() { this._tone(90, 'sawtooth', 0.34, 0.55, 55); }
  animalCall() { this._tone(560, 'sawtooth', 0.14, 0.28, 380); }
  thunder() {
    if (this.muted) return;
    this._noise(0.5, 0.7, 180, 'lowpass');
    this._tone(55, 'sine', 0.45, 0.7, 38);
  }
  recipe() { this._tone(660, 'triangle', 0.14, 0.1); setTimeout(() => this._tone(880, 'triangle', 0.14, 0.12), 80); }
  questComplete() {
    this._tone(660, 'triangle', 0.24, 0.16);
    setTimeout(() => this._tone(880, 'triangle', 0.24, 0.18), 100);
    setTimeout(() => this._tone(1100, 'triangle', 0.26, 0.3), 200);
  }
  chestOpen() { this._tone(380, 'triangle', 0.22, 0.16); this._noise(0.2, 0.2, 500); }
  buildingPlace() { this._tone(160, 'triangle', 0.3, 0.14); this._noise(0.2, 0.07, 400); }
  buildingHit() { this._tone(120, 'square', 0.2, 0.15); this._noise(0.2, 0.1, 300); }
  death() { this._tone(220, 'sawtooth', 0.3, 1.4, 55); }
  levelUp() { this._tone(520, 'triangle', 0.22, 0.3, 780); }
  swordHit() { this._tone(260, 'square', 0.25, 0.12, 160); this._noise(0.3, 0.07, 2200, 'highpass'); }
  arrowWhoosh() { this._noise(0.18, 0.16, 1800, 'bandpass'); }
  fireArrow() { this._noise(0.35, 0.25, 2400, 'bandpass'); this._tone(800, 'triangle', 0.12, 0.2, 400); }
  death413() { this.death(); }
}
