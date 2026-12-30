// ============================================================================
// Arch Hotel — Nitro Retro Sound Synthesizer (Web Audio API)
// ============================================================================

class NitroSound {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  _ctx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  _beep(freq, dur = 0.08, type = 'triangle', vol = 0.045, endFreq = null, delay = 0) {
    const ctx = this._ctx();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  click() { this._beep(520, 0.03, 'square', 0.02, 420); }
  chat() { this._beep(740, 0.045, 'triangle', 0.035, 920); }
  // Classic Habbo yellow console ding-dong!
  messenger() {
    this._beep(988, 0.08, 'sine', 0.06);
    this._beep(1318, 0.14, 'sine', 0.06, null, 0.08);
  }
  credits() {
    this._beep(1046, 0.07, 'triangle', 0.055);
    this._beep(1318, 0.07, 'triangle', 0.055, null, 0.07);
    this._beep(1568, 0.16, 'triangle', 0.055, null, 0.14);
  }
  place() { this._beep(290, 0.06, 'square', 0.035, 440); }
  dice() {
    this._beep(420, 0.04, 'square', 0.03);
    this._beep(560, 0.04, 'square', 0.03, null, 0.05);
    this._beep(740, 0.07, 'triangle', 0.04, null, 0.1);
  }
  door() {
    this._beep(523, 0.08, 'triangle', 0.04);
    this._beep(659, 0.08, 'triangle', 0.04, null, 0.08);
    this._beep(784, 0.14, 'triangle', 0.045, null, 0.16);
  }
  alert() {
    this._beep(880, 0.1, 'sawtooth', 0.035);
    this._beep(660, 0.12, 'sawtooth', 0.035, null, 0.11);
    this._beep(880, 0.18, 'sawtooth', 0.04, null, 0.23);
  }
}

export const sound = new NitroSound();
