/**
 * SKYSTRIKE procedural audio.
 * No audio files: engine hum, weapons, warnings and zone music are all
 * synthesized with the Web Audio API to keep the build tiny.
 */
import type { Settings, ZoneDef } from "./types";

const SCALES: Record<string, number[]> = {
  ocean: [110, 164.81, 220, 246.94, 329.63],
  desert: [98, 146.83, 196, 233.08, 293.66],
  snow: [130.81, 196, 261.63, 311.13, 392],
  city: [82.41, 123.47, 164.81, 207.65, 246.94],
  volcano: [73.42, 110, 146.83, 174.61, 220],
};

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSub: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private musicTimer: number | null = null;
  private step = 0;
  private enabledSfx = true;
  private enabledMusic = true;
  private disposed = false;

  constructor(settings: Settings) {
    this.enabledSfx = settings.sfx;
    this.enabledMusic = settings.music;
  }

  init() {
    if (this.disposed) return;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.55;
      this.master.connect(this.ctx.destination);
      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.value = this.enabledSfx ? 0.9 : 0;
      this.sfxBus.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.enabledMusic ? 0.24 : 0;
      this.musicBus.connect(this.master);
      // cached noise buffer for explosions / gunfire
      const len = Math.floor(this.ctx.sampleRate * 1.2);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.startEngine();
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  private startEngine() {
    if (!this.ctx || !this.sfxBus) return;
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = "lowpass";
    this.engineFilter.frequency.value = 420;
    this.engineGain.connect(this.engineFilter);
    this.engineFilter.connect(this.sfxBus);
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = "sawtooth";
    this.engineOsc.frequency.value = 58;
    this.engineSub = this.ctx.createOscillator();
    this.engineSub.type = "triangle";
    this.engineSub.frequency.value = 29;
    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.6;
    this.engineOsc.connect(this.engineGain);
    this.engineSub.connect(subGain);
    subGain.connect(this.engineGain);
    this.engineOsc.start();
    this.engineSub.start();
  }

  setEnabled(sfx: boolean, music: boolean) {
    this.enabledSfx = sfx;
    this.enabledMusic = music;
    if (this.sfxBus && this.ctx) this.sfxBus.gain.setTargetAtTime(sfx ? 0.9 : 0, this.ctx.currentTime, 0.05);
    if (this.musicBus && this.ctx) this.musicBus.gain.setTargetAtTime(music ? 0.24 : 0, this.ctx.currentTime, 0.05);
  }

  engine(speedNorm: number, boosting: boolean) {
    if (!this.ctx || !this.engineGain || !this.engineOsc || !this.engineSub || !this.engineFilter) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(48 + speedNorm * 70 + (boosting ? 26 : 0), t, 0.12);
    this.engineSub.frequency.setTargetAtTime(24 + speedNorm * 30, t, 0.15);
    this.engineGain.gain.setTargetAtTime(0.1 + speedNorm * 0.16, t, 0.2);
    this.engineFilter.frequency.setTargetAtTime(300 + speedNorm * 1400 + (boosting ? 700 : 0), t, 0.15);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, slide = 0, delay = 0) {
    if (!this.ctx || !this.sfxBus || !this.enabledSfx) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noiseBurst(dur: number, gain: number, cutoff: number, delay = 0) {
    if (!this.ctx || !this.sfxBus || !this.noise || !this.enabledSfx) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.25), t + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur);
  }

  gun() {
    this.tone(180 + Math.random() * 40, 0.07, "square", 0.05, -120);
    this.noiseBurst(0.07, 0.09, 2400);
  }
  missile() {
    this.tone(320, 0.5, "sawtooth", 0.1, 520);
    this.noiseBurst(0.4, 0.1, 1200);
  }
  explosion(big = false) {
    this.noiseBurst(big ? 0.9 : 0.5, big ? 0.5 : 0.3, big ? 900 : 1600);
    this.tone(big ? 60 : 90, big ? 0.6 : 0.32, "sine", big ? 0.35 : 0.2, -40);
  }
  hit() {
    this.noiseBurst(0.16, 0.18, 3000);
    this.tone(120, 0.18, "square", 0.08, -60);
  }
  lockTick(locked: boolean) {
    this.tone(locked ? 880 : 620, 0.06, "sine", 0.05);
  }
  warning() {
    this.tone(1040, 0.09, "square", 0.06, -120);
    this.tone(1040, 0.09, "square", 0.06, -120, 0.16);
  }
  pickup() {
    this.tone(660, 0.09, "triangle", 0.08, 220);
    this.tone(990, 0.12, "triangle", 0.07, 180, 0.08);
  }
  radio() {
    this.tone(520, 0.05, "square", 0.035, 60);
    this.tone(760, 0.05, "square", 0.03, 40, 0.07);
  }
  special() {
    this.tone(220, 0.5, "sawtooth", 0.12, 880);
    this.noiseBurst(0.5, 0.14, 3200);
  }
  flare() {
    this.noiseBurst(0.25, 0.1, 4000);
    this.tone(1400, 0.2, "sine", 0.05, -600);
  }

  startMusic(zone: ZoneDef) {
    this.init();
    if (!this.ctx || !this.musicBus) return;
    this.stopMusic();
    const scale = SCALES[zone.theme] ?? SCALES.ocean;
    const playStep = () => {
      if (!this.ctx || !this.musicBus || !this.enabledMusic || this.disposed) return;
      const t = this.ctx.currentTime;
      const bass = scale[this.step % scale.length] / 2;
      const pad = scale[(this.step + 2) % scale.length];
      [bass, pad].forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        const filter = this.ctx!.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 500 + i * 500;
        osc.type = i === 0 ? "triangle" : "sine";
        osc.frequency.value = freq;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(i === 0 ? 0.12 : 0.05, t + 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.musicBus!);
        osc.start(t);
        osc.stop(t + 2.5);
      });
      this.step++;
    };
    playStep();
    this.musicTimer = window.setInterval(playStep, 2400);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  dispose() {
    this.disposed = true;
    this.stopMusic();
    try {
      this.engineOsc?.stop();
      this.engineSub?.stop();
      this.ctx?.close();
    } catch {
      /* already closed */
    }
    this.ctx = null;
  }
}
