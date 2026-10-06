/**
 * Kitchen and POS notification sound synthesizer using Web Audio API
 * High-pitch, piercing volume, crystal clear restaurant chimes and service bells
 */
class SoundService {
  private audioCtx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private masterGain: GainNode | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockAudio = () => {
        if (this.audioCtx && this.audioCtx.state === 'suspended') {
          this.audioCtx.resume();
        }
        window.removeEventListener('click', unlockAudio);
        window.removeEventListener('touchstart', unlockAudio);
      };
      window.addEventListener('click', unlockAudio, { passive: true });
      window.addEventListener('touchstart', unlockAudio, { passive: true });
    }
  }

  private getAudioContext(): { ctx: AudioContext; destination: AudioNode } | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    }
    if (this.audioCtx) {
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
      // Set up DynamicsCompressor + Master Gain for maximum clear output without distortion
      if (!this.compressor) {
        this.compressor = this.audioCtx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-18, this.audioCtx.currentTime);
        this.compressor.knee.setValueAtTime(30, this.audioCtx.currentTime);
        this.compressor.ratio.setValueAtTime(12, this.audioCtx.currentTime);
        this.compressor.attack.setValueAtTime(0.003, this.audioCtx.currentTime);
        this.compressor.release.setValueAtTime(0.25, this.audioCtx.currentTime);

        this.masterGain = this.audioCtx.createGain();
        this.masterGain.gain.setValueAtTime(1.0, this.audioCtx.currentTime);

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.audioCtx.destination);
      }
      return { ctx: this.audioCtx, destination: this.compressor };
    }
    return null;
  }

  /**
   * Loud, crisp double kitchen service bell (High Ding-Ding!)
   * Uses high frequencies (1318Hz & 1975Hz with 2nd harmonic) for maximum restaurant clarity
   */
  public playOrderChime() {
    try {
      const audio = this.getAudioContext();
      if (!audio) return;
      const { ctx, destination } = audio;
      const now = ctx.currentTime;

      // Note 1: High crisp ding (E6: 1318.5Hz + harmonic 2637Hz)
      const osc1 = ctx.createOscillator();
      const osc1Harmonic = ctx.createOscillator();
      const gain1 = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(1318.5, now);
      osc1Harmonic.type = 'sine';
      osc1Harmonic.frequency.setValueAtTime(2637, now);

      gain1.gain.setValueAtTime(1.0, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      osc1.connect(gain1);
      osc1Harmonic.connect(gain1);
      gain1.connect(destination);

      osc1.start(now);
      osc1Harmonic.start(now);
      osc1.stop(now + 0.55);
      osc1Harmonic.stop(now + 0.55);

      // Note 2: Higher follow-up ding (B6: 1975.5Hz + harmonic 3951Hz)
      const osc2 = ctx.createOscillator();
      const osc2Harmonic = ctx.createOscillator();
      const gain2 = ctx.createGain();

      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1975.5, now + 0.16);
      osc2Harmonic.type = 'sine';
      osc2Harmonic.frequency.setValueAtTime(3951, now + 0.16);

      gain2.gain.setValueAtTime(1.0, now + 0.16);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

      osc2.connect(gain2);
      osc2Harmonic.connect(gain2);
      gain2.connect(destination);

      osc2.start(now + 0.16);
      osc2Harmonic.start(now + 0.16);
      osc2.stop(now + 0.85);
      osc2Harmonic.stop(now + 0.85);
    } catch {
      // Audio autoplay policy or unavailable
    }
  }

  /**
   * Loud, triumphant high success chime for payment settlement or order dispatched
   */
  public playSuccess() {
    try {
      const audio = this.getAudioContext();
      if (!audio) return;
      const { ctx, destination } = audio;
      const now = ctx.currentTime;
      // High arpeggio: G5, C6, E6, G6 (bright, piercing, energetic)
      const notes = [783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.08);
        gain.gain.setValueAtTime(0.95, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.5);
        osc.connect(gain);
        gain.connect(destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.5);
      });
    } catch {
      // Ignore
    }
  }

  /**
   * High-pitch, loud urgent alert (D6 to C7 piercing dual pulse)
   * Designed to cut through kitchen ambient noise and clatter
   */
  public playAlert() {
    try {
      const audio = this.getAudioContext();
      if (!audio) return;
      const { ctx, destination } = audio;
      const now = ctx.currentTime;

      // Pulse 1: High piercing tone (A6: 1760Hz + 3520Hz overtone)
      const osc1 = ctx.createOscillator();
      const osc1H = ctx.createOscillator();
      const gain1 = ctx.createGain();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(1760.0, now);
      osc1H.type = 'sine';
      osc1H.frequency.setValueAtTime(3520.0, now);

      gain1.gain.setValueAtTime(1.0, now);
      gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.22);

      osc1.connect(gain1);
      osc1H.connect(gain1);
      gain1.connect(destination);

      osc1.start(now);
      osc1H.start(now);
      osc1.stop(now + 0.22);
      osc1H.stop(now + 0.22);

      // Pulse 2: Even higher piercing tone (C7: 2093Hz + 4186Hz overtone)
      const osc2 = ctx.createOscillator();
      const osc2H = ctx.createOscillator();
      const gain2 = ctx.createGain();

      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(2093.0, now + 0.25);
      osc2H.type = 'sine';
      osc2H.frequency.setValueAtTime(4186.0, now + 0.25);

      gain2.gain.setValueAtTime(1.0, now + 0.25);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

      osc2.connect(gain2);
      osc2H.connect(gain2);
      gain2.connect(destination);

      osc2.start(now + 0.25);
      osc2H.start(now + 0.25);
      osc2.stop(now + 0.58);
      osc2H.stop(now + 0.58);
    } catch {
      // Ignore
    }
  }
}

export const soundService = new SoundService();
