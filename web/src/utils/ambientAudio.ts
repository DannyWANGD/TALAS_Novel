import type { SoundPreset } from '../types';

export const SOUND_PRESETS: { id: SoundPreset; name: string; desc: string }[] = [
  { id: 'wind-snow', name: '安西雪风', desc: '龟兹冬夜寒风轻啸' },
  { id: 'desert-sand', name: '大漠沙风', desc: '河中荒原晚风与远驼微铃' },
  { id: 'battle-night', name: '怛罗斯烽夜', desc: '深谷夜风与微弱余烬爆响' },
  { id: 'sea-rain', name: '广州海潮细雨', desc: '珠江微潮与岭南芭蕉夜雨' },
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeTimers: number[] = [];
  private currentPreset: SoundPreset = 'wind-snow';
  private enabled = false;
  private volume = 0.42;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createPinkNoiseBuffer(ctx: AudioContext, seconds = 6): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * seconds;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const out = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.085;
        b6 = white * 0.115926;
      }
      // Smooth loop crossfade at edges
      const fadeSamples = Math.floor(sampleRate * 0.25);
      for (let i = 0; i < fadeSamples; i++) {
        const ratio = i / fadeSamples;
        out[i] = out[i] * ratio + out[length - fadeSamples + i] * (1 - ratio);
      }
    }
    return buffer;
  }

  private clearActive() {
    for (const timer of this.activeTimers) {
      window.clearInterval(timer);
    }
    this.activeTimers = [];

    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    this.activeNodes = [];
  }

  private buildScene(preset: SoundPreset) {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    this.clearActive();

    const noiseBuf = this.createPinkNoiseBuffer(ctx, 6);
    const sceneGain = ctx.createGain();
    sceneGain.gain.value = 1;
    sceneGain.connect(this.masterGain);
    this.activeNodes.push(sceneGain);

    if (preset === 'wind-snow') {
      // Layer 1: Low snowy gale
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 340;
      filter.Q.value = 1.6;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.09;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 160;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const g1 = ctx.createGain();
      g1.gain.value = 0.42;

      src.connect(filter);
      filter.connect(g1);
      g1.connect(sceneGain);

      // Layer 2: Soft crisp high snow-drift air
      const src2 = ctx.createBufferSource();
      src2.buffer = noiseBuf;
      src2.loop = true;
      src2.playbackRate.value = 1.25;

      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1800;

      const g2 = ctx.createGain();
      g2.gain.value = 0.055;

      src2.connect(hp);
      hp.connect(g2);
      g2.connect(sceneGain);

      src.start();
      src2.start();
      lfo.start();
      this.activeNodes.push(src, filter, lfo, lfoGain, g1, src2, hp, g2);
    } else if (preset === 'desert-sand') {
      // Warm desert wind
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 480;
      filter.Q.value = 1.1;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.065;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 210;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const g1 = ctx.createGain();
      g1.gain.value = 0.36;

      src.connect(filter);
      filter.connect(g1);
      g1.connect(sceneGain);
      src.start();
      lfo.start();
      this.activeNodes.push(src, filter, lfo, lfoGain, g1);

      // Rare distant pentatonic camel bell
      const pentatonic = [587.33, 659.25, 783.99, 880.0, 1046.5];
      const timer = window.setInterval(() => {
        if (!this.enabled || !this.ctx || !this.masterGain) return;
        if (Math.random() > 0.55) return;
        const now = this.ctx.currentTime;
        const freq = pentatonic[Math.floor(Math.random() * pentatonic.length)];
        const osc = this.ctx.createOscillator();
        const overtone = this.ctx.createOscillator();
        const env = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.value = freq;
        overtone.type = 'triangle';
        overtone.frequency.value = freq * 2.756;

        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.024, now + 0.04);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

        osc.connect(env);
        overtone.connect(env);
        env.connect(sceneGain);

        osc.start(now);
        overtone.start(now);
        osc.stop(now + 3.4);
        overtone.stop(now + 3.4);
      }, 6500);
      this.activeTimers.push(timer);
    } else if (preset === 'battle-night') {
      // Deep canyon night rumble & wind
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 240;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 85;
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);

      const g1 = ctx.createGain();
      g1.gain.value = 0.52;

      src.connect(lp);
      lp.connect(g1);
      g1.connect(sceneGain);
      src.start();
      lfo.start();
      this.activeNodes.push(src, lp, lfo, lfoGain, g1);

      // Faint campfire ember crackles
      const timer = window.setInterval(() => {
        if (!this.enabled || !this.ctx) return;
        if (Math.random() > 0.65) return;
        const now = this.ctx.currentTime;
        const crackBuf = this.ctx.createBuffer(1, 512, this.ctx.sampleRate);
        const data = crackBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / 70);
        }
        const pop = this.ctx.createBufferSource();
        pop.buffer = crackBuf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1400 + Math.random() * 1800;
        const pg = this.ctx.createGain();
        pg.gain.value = 0.045 + Math.random() * 0.04;
        pop.connect(bp);
        bp.connect(pg);
        pg.connect(sceneGain);
        pop.start(now);
      }, 950);
      this.activeTimers.push(timer);
    } else if (preset === 'sea-rain') {
      // Rolling ocean tide swell
      const surfSrc = ctx.createBufferSource();
      surfSrc.buffer = noiseBuf;
      surfSrc.loop = true;

      const surfFilter = ctx.createBiquadFilter();
      surfFilter.type = 'lowpass';
      surfFilter.frequency.value = 400;

      const waveLfo = ctx.createOscillator();
      waveLfo.frequency.value = 0.11;
      const waveFilterGain = ctx.createGain();
      waveFilterGain.gain.value = 260;
      waveLfo.connect(waveFilterGain);
      waveFilterGain.connect(surfFilter.frequency);

      const surfGain = ctx.createGain();
      surfGain.gain.value = 0.34;
      const waveAmpGain = ctx.createGain();
      waveAmpGain.gain.value = 0.16;
      waveLfo.connect(waveAmpGain);
      waveAmpGain.connect(surfGain.gain);

      surfSrc.connect(surfFilter);
      surfFilter.connect(surfGain);
      surfGain.connect(sceneGain);

      // Gentle Lingnan rain patter layer
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      rainSrc.playbackRate.value = 1.45;

      const rainBp = ctx.createBiquadFilter();
      rainBp.type = 'bandpass';
      rainBp.frequency.value = 2400;
      rainBp.Q.value = 0.7;

      const rainGain = ctx.createGain();
      rainGain.gain.value = 0.11;

      rainSrc.connect(rainBp);
      rainBp.connect(rainGain);
      rainGain.connect(sceneGain);

      surfSrc.start();
      rainSrc.start();
      waveLfo.start();
      this.activeNodes.push(
        surfSrc,
        surfFilter,
        waveLfo,
        waveFilterGain,
        surfGain,
        waveAmpGain,
        rainSrc,
        rainBp,
        rainGain
      );
    }
  }

  public setEnabled(next: boolean, preset?: SoundPreset) {
    if (preset) {
      this.currentPreset = preset;
    }
    this.enabled = next;
    if (next) {
      const ctx = this.ensureContext();
      this.buildScene(this.currentPreset);
      if (this.masterGain) {
        const now = ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.8);
      }
    } else if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0, now + 0.45);
      window.setTimeout(() => {
        if (!this.enabled) {
          this.clearActive();
        }
      }, 500);
    }
  }

  public setPreset(preset: SoundPreset) {
    if (this.currentPreset === preset && this.activeNodes.length > 0) return;
    this.currentPreset = preset;
    if (this.enabled) {
      this.buildScene(preset);
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0.05, Math.min(1, v));
    if (this.enabled && this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.15);
    }
  }

  public playPageTurn() {
    if (!this.enabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.16);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      d[i] = (Math.random() * 2 - 1) * env * 0.12;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1100, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.14);
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.value = 0.28 * this.volume;
    src.connect(bp);
    bp.connect(g);
    g.connect(this.ctx.destination);
    src.start(now);
  }
}

export const ambientAudio = new AmbientAudioEngine();
