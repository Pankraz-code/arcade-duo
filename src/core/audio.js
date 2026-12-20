export class AudioEngine {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.context = null;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (enabled) this.unlock();
  }

  unlock() {
    if (!this.enabled) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!this.context) this.context = new AudioContext();
    if (this.context.state === 'suspended') this.context.resume().catch(() => {});
  }

  tone(frequency, duration, { type = 'sine', volume = 0.05, endFrequency = frequency, delay = 0 } = {}) {
    if (!this.context || !this.enabled) return;
    const start = this.context.currentTime + delay;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.012, duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  noise(duration = 0.05, volume = 0.025, frequency = 900) {
    if (!this.context || !this.enabled) return;
    const frameCount = Math.ceil(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, frameCount, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < frameCount; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
    }
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    gain.gain.value = volume;
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.context.destination);
    source.start();
  }

  play(name) {
    if (!this.enabled) return;
    this.unlock();
    if (!this.context) return;
    const sounds = {
      click: () => this.tone(420, 0.055, { type: 'triangle', volume: 0.025, endFrequency: 540 }),
      countdown: () => this.tone(330, 0.09, { type: 'square', volume: 0.025, endFrequency: 300 }),
      go: () => {
        this.tone(520, 0.16, { type: 'triangle', volume: 0.05, endFrequency: 880 });
        this.tone(780, 0.18, { volume: 0.025, endFrequency: 1040, delay: 0.04 });
      },
      wall: () => this.tone(150, 0.045, { type: 'square', volume: 0.018, endFrequency: 110 }),
      hit: () => {
        this.tone(210, 0.075, { type: 'triangle', volume: 0.055, endFrequency: 105 });
        this.noise(0.035, 0.018, 1200);
      },
      paddle: () => {
        this.tone(390, 0.065, { type: 'square', volume: 0.032, endFrequency: 230 });
        this.noise(0.025, 0.012, 1800);
      },
      score: () => {
        this.tone(220, 0.2, { type: 'sawtooth', volume: 0.035, endFrequency: 440 });
        this.tone(440, 0.22, { type: 'triangle', volume: 0.04, endFrequency: 660, delay: 0.09 });
      },
      dash: () => {
        this.tone(110, 0.16, { type: 'sawtooth', volume: 0.04, endFrequency: 520 });
        this.noise(0.08, 0.018, 700);
      },
      draw: () => this.tone(240, 0.2, { type: 'triangle', volume: 0.03, endFrequency: 180 }),
      win: () => [523, 659, 784, 1047].forEach((frequency, index) => {
        this.tone(frequency, 0.28, { type: 'triangle', volume: 0.045, endFrequency: frequency * 1.01, delay: index * 0.11 });
      }),
    };
    sounds[name]?.();
  }
}
