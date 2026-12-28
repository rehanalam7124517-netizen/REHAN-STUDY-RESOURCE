export type AmbientSoundId = 'off' | 'rain' | 'brown' | 'forest' | 'cafe';

export interface AmbientSoundOption {
  id: AmbientSoundId;
  label: string;
  description: string;
}

export const AMBIENT_SOUND_OPTIONS: AmbientSoundOption[] = [
  { id: 'off', label: 'Silence', description: 'No background sound' },
  { id: 'rain', label: 'Soft Rain', description: 'Steady filtered rain' },
  { id: 'brown', label: 'Brown Noise', description: 'Deep focus masking' },
  { id: 'forest', label: 'Breeze', description: 'Gentle rolling wind' },
  { id: 'cafe', label: 'Warm Hum', description: 'Cozy study ambience' },
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private lfoNode: OscillatorNode | null = null;
  private currentSound: AmbientSoundId = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown' | 'white'): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4; // 4-second seamless loop
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    if (type === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
      return buffer;
    }

    // Pink noise (Paul Kellet approximation)
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  public stop(): void {
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
        this.sourceNode.disconnect();
      } catch {
        // already stopped
      }
      this.sourceNode = null;
    }
    if (this.lfoNode) {
      try {
        this.lfoNode.stop();
        this.lfoNode.disconnect();
      } catch {
        // already stopped
      }
      this.lfoNode = null;
    }
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // ignore
      }
      this.masterGain = null;
    }
    this.currentSound = 'off';
  }

  public play(sound: AmbientSoundId, volume = this.volume): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (sound === 'off') {
      this.stop();
      return;
    }
    if (this.currentSound === sound && this.sourceNode && this.masterGain && this.ctx) {
      this.setVolume(this.volume);
      return;
    }

    this.stop();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(this.volume * 0.6, ctx.currentTime + 0.35);
    gain.connect(ctx.destination);

    const src = ctx.createBufferSource();
    src.loop = true;

    if (sound === 'rain') {
      src.buffer = this.createNoiseBuffer(ctx, 'pink');
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 320;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2100;
      src.connect(hp);
      hp.connect(lp);
      lp.connect(gain);
    } else if (sound === 'brown') {
      src.buffer = this.createNoiseBuffer(ctx, 'brown');
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 480;
      src.connect(lp);
      lp.connect(gain);
    } else if (sound === 'forest') {
      src.buffer = this.createNoiseBuffer(ctx, 'pink');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 420;
      bp.Q.value = 0.7;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 180;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);
      lfo.start();
      this.lfoNode = lfo;

      src.connect(bp);
      bp.connect(gain);
    } else {
      // Cozy low room murmur
      src.buffer = this.createNoiseBuffer(ctx, 'brown');
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 260;
      bp.Q.value = 0.45;
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.28;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 60;
      lfo.connect(lfoGain);
      lfoGain.connect(bp.frequency);
      lfo.start();
      this.lfoNode = lfo;

      src.connect(bp);
      bp.connect(gain);
    }

    src.start();
    this.sourceNode = src;
    this.masterGain = gain;
    this.currentSound = sound;
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.6, this.ctx.currentTime, 0.08);
    }
  }

  public playChime(kind: 'focus_done' | 'break_done' = 'focus_done'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const notes = kind === 'focus_done' ? [523.25, 659.25, 783.99] : [659.25, 523.25];
    const start = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start + idx * 0.16);
      env.gain.setValueAtTime(0.001, start + idx * 0.16);
      env.gain.exponentialRampToValueAtTime(0.18, start + idx * 0.16 + 0.03);
      env.gain.exponentialRampToValueAtTime(0.001, start + idx * 0.16 + 0.55);
      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(start + idx * 0.16);
      osc.stop(start + idx * 0.16 + 0.58);
    });
  }
}

export const ambientAudio = new AmbientAudioEngine();
