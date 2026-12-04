// Sound effects: small mp3 files in public/audio/ (coin, jump, slide, thud, crash, die, start, step, click, horn, whoosh).
// To use your own recordings just replace a file with the same name.
type Sfx = 'coin' | 'jump' | 'slide' | 'thud' | 'crash' | 'die' | 'start' | 'step' | 'click' | 'horn' | 'whoosh';
const NAMES: Sfx[] = ['coin', 'jump', 'slide', 'thud', 'crash', 'die', 'start', 'step', 'click', 'horn', 'whoosh'];

class AudioManager {
  private ctx?: AudioContext;
  private master?: GainNode;
  private raw = new Map<Sfx, Promise<ArrayBuffer | undefined>>();
  private buffers = new Map<Sfx, AudioBuffer>();
  private decoding = false;
  muted = false;
  musicEnabled = true;

  constructor() {
    // download the tiny files right away: no audio context is needed for that
    for (const n of NAMES) {
      this.raw.set(
        n,
        fetch(`audio/${n}.mp3`)
          .then((r) => (r.ok ? r.arrayBuffer() : undefined))
          .catch(() => undefined),
      );
    }
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.9;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (!this.decoding) {
      this.decoding = true;
      const ctx = this.ctx;
      for (const n of NAMES) {
        this.raw
          .get(n)
          ?.then((ab) => (ab ? ctx.decodeAudioData(ab.slice(0)) : undefined))
          .then((b) => {
            if (b) this.buffers.set(n, b);
          })
          .catch(() => {});
      }
    }
  }

  suspend() {
    if (this.ctx?.state === 'running') void this.ctx.suspend().catch(() => {});
  }

  resume() {
    if (this.ctx?.state === 'suspended') void this.ctx.resume().catch(() => {});
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.02);
  }

  private play(n: Sfx, vol = 1, rate = 1) {
    if (!this.ctx || !this.master) return;
    const b = this.buffers.get(n);
    if (!b) return;
    const s = this.ctx.createBufferSource();
    s.buffer = b;
    s.playbackRate.value = rate;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    s.connect(g).connect(this.master);
    s.start();
  }

  coin() {
    this.play('coin', 0.9);
  }
  jump() {
    this.play('jump', 0.8);
  }
  slide() {
    this.play('slide', 0.8);
  }
  swish() {
    this.play('whoosh', 0.5);
  }
  horn() {
    this.play('horn', 0.7);
  }
  whoosh() {
    this.play('whoosh', 0.5);
  }
  /** hitting a train / barrier head-on: impact, then the sad "die" notes */
  crash() {
    this.play('crash', 1);
    window.setTimeout(() => this.play('die', 0.9), 450);
  }
  /** scraping the side of a train */
  thud() {
    this.play('thud', 1);
  }
  step() {
    this.play('step', 0.45, 0.9 + Math.random() * 0.25);
  }
  click() {
    this.play('click', 0.6);
  }
  start() {
    this.play('start', 0.8);
  }
  /** har power-up ki apni awaaz (ek hi jingle, alag pitch) */
  power(rate: number) {
    this.play('start', 0.8, rate);
  }
  /** coin meter / mission poora hone par */
  milestone() {
    this.play('coin', 1, 1.5);
    window.setTimeout(() => this.play('coin', 1, 2), 120);
  }
  // This project currently has a start jingle, not a continuous background-music track.
  setMusicEnabled(enabled: boolean) { this.musicEnabled = enabled; }
  startMusic() {
    if (this.musicEnabled) this.start();
  }
  stopMusic() {}
}

export const audio = new AudioManager();
