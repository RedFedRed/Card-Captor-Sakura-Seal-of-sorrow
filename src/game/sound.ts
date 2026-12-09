// Synthesized 16-bit style Web Audio SFX & optional ambient chiptune BGM

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private bgmEnabled = true;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (m) {
      this.stopBgm();
    } else if (this.bgmEnabled) {
      this.startBgm();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.12,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public swing() {
    this.playTone(540, 190, 0.09, 'triangle', 0.11);
    this.playTone(760, 260, 0.06, 'sine', 0.06, 0.01);
  }

  public hit() {
    this.playTone(180, 65, 0.08, 'square', 0.12);
    this.playTone(320, 110, 0.06, 'sawtooth', 0.07);
  }

  public hurt() {
    this.playTone(220, 95, 0.18, 'sawtooth', 0.16);
    this.playTone(165, 70, 0.22, 'square', 0.1, 0.04);
  }

  public jump() {
    this.playTone(260, 560, 0.11, 'sine', 0.09);
  }

  public doubleJump() {
    this.playTone(420, 840, 0.12, 'triangle', 0.09);
  }

  public dash() {
    this.playTone(360, 140, 0.1, 'triangle', 0.08);
  }

  public castSpell() {
    this.playTone(523, 880, 0.14, 'triangle', 0.1);
    this.playTone(659, 1046, 0.14, 'sine', 0.08, 0.03);
  }

  public pickupOrb() {
    this.playTone(784, 1046, 0.09, 'sine', 0.09);
  }

  public candleBreak() {
    this.playTone(880, 1320, 0.08, 'triangle', 0.07);
  }

  public sealCard() {
    // Iconic ascending magical Clow Card Seal arpeggio
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.18, 'triangle', 0.12, idx * 0.06);
      this.playTone(n * 2, n * 2, 0.12, 'sine', 0.05, idx * 0.06 + 0.02);
    });
  }

  public levelUp() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.22, 'square', 0.07, idx * 0.08);
    });
  }

  public saveShrine() {
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, n, 0.28, 'sine', 0.1, idx * 0.09);
    });
  }

  public uiClick() {
    this.playTone(660, 740, 0.05, 'sine', 0.06);
  }

  public startBgm() {
    if (this.muted || !this.bgmEnabled || this.bgmTimer !== null) return;
    // Gentle moonlit gothic-magical waltz/arpeggio in A minor / F major
    const melody = [
      440, 523.25, 659.25, 523.25, 587.33, 659.25, 523.25, 440,
      349.23, 440, 523.25, 440, 392, 493.88, 587.33, 493.88,
      440, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88,
      392, 440, 493.88, 523.25, 440, 0, 329.63, 0,
    ];
    const bass = [
      220, 0, 220, 0, 196, 0, 196, 0,
      174.61, 0, 174.61, 0, 196, 0, 196, 0,
      220, 0, 220, 0, 174.61, 0, 196, 0,
      164.81, 0, 196, 0, 220, 0, 164.81, 0,
    ];

    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx) return;
      const idx = this.bgmStep % melody.length;
      const note = melody[idx];
      const bNote = bass[idx];
      if (note > 0) {
        this.playTone(note, note, 0.24, 'sine', 0.028);
      }
      if (bNote > 0) {
        this.playTone(bNote, bNote, 0.28, 'triangle', 0.025);
      }
      this.bgmStep++;
    }, 260);
  }

  public stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const sound = new SoundEngine();
