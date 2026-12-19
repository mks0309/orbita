/**
 * Pure Web Audio API ambient spatial soundscape & arrival chimes (zero external audio files).
 * Off by default; gracefully initializes on user gesture when toggled on.
 */
export class OrbitaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private padOscs: OscillatorNode[] = [];
  private enabled = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.18, now, 0.8);

    if (this.padOscs.length > 0) return;

    // Warm orbital D-major9 drone (D2, A2, E3, F#3) through gentle low-pass filter
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 1.2;
    filter.connect(this.masterGain);

    const freqs = [73.42, 110.0, 164.81, 185.0];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx < 2 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4.5;
      g.gain.value = idx < 2 ? 0.14 : 0.05;
      osc.connect(g);
      g.connect(filter);
      osc.start();
      this.padOscs.push(osc);
    });
  }

  private stopAmbient(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.35);
  }

  public playArrivalChime(stepIndex = 0): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const pentatonic = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66];
    const freq = pentatonic[stepIndex % pentatonic.length];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 1.5, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.22, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    osc.connect(env);
    harmonic.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 1.4);
    harmonic.stop(now + 1.4);
  }

  public dispose(): void {
    for (const osc of this.padOscs) {
      try {
        osc.stop();
      } catch {
        // already stopped
      }
    }
    this.padOscs = [];
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
