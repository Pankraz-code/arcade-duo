import { randomRange, TAU } from './math.js';

export class ParticleSystem {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.particles = [];
    this.waves = [];
  }

  emit(x, y, { color = '#ffffff', count = 12, speed = 180, life = 0.55, size = 4, gravity = 0, angle = null, spread = TAU } = {}) {
    if (!this.enabled) return;
    const amount = Math.min(count, 40);
    for (let index = 0; index < amount; index += 1) {
      const direction = angle === null ? Math.random() * TAU : angle + randomRange(-spread / 2, spread / 2);
      const velocity = randomRange(speed * 0.35, speed);
      const lifetime = randomRange(life * 0.55, life);
      this.particles.push({
        x, y,
        vx: Math.cos(direction) * velocity,
        vy: Math.sin(direction) * velocity,
        life: lifetime,
        maxLife: lifetime,
        size: randomRange(size * 0.45, size),
        color,
        gravity,
      });
    }
    if (this.particles.length > 260) this.particles.splice(0, this.particles.length - 260);
  }

  shockwave(x, y, { color = '#ffffff', radius = 80, life = 0.35, width = 3 } = {}) {
    if (!this.enabled) return;
    this.waves.push({ x, y, color, radius, life, maxLife: life, width });
  }

  update(dt) {
    for (const particle of this.particles) {
      particle.life -= dt;
      particle.vy += particle.gravity * dt;
      const drag = Math.exp(-2.8 * dt);
      particle.vx *= drag;
      particle.vy *= drag;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    for (const wave of this.waves) wave.life -= dt;
    this.waves = this.waves.filter((wave) => wave.life > 0);
  }

  render(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const wave of this.waves) {
      const progress = 1 - wave.life / wave.maxLife;
      ctx.globalAlpha = (1 - progress) * 0.65;
      ctx.strokeStyle = wave.color;
      ctx.lineWidth = wave.width * (1 - progress * 0.5);
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius * progress, 0, TAU);
      ctx.stroke();
    }
    for (const particle of this.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * (particle.life / particle.maxLife), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  clear() {
    this.particles.length = 0;
    this.waves.length = 0;
  }
}

export class Trail {
  constructor(maxLength = 14) {
    this.maxLength = maxLength;
    this.points = [];
  }

  push(x, y) {
    this.points.push({ x, y });
    if (this.points.length > this.maxLength) this.points.shift();
  }

  render(ctx, color = '#ffffff', width = 8) {
    if (this.points.length < 2) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let index = 1; index < this.points.length; index += 1) {
      const previous = this.points[index - 1];
      const point = this.points[index];
      const alpha = index / this.points.length;
      ctx.globalAlpha = alpha * alpha * 0.22;
      ctx.strokeStyle = color;
      ctx.lineWidth = width * alpha;
      ctx.beginPath();
      ctx.moveTo(previous.x, previous.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  clear() {
    this.points.length = 0;
  }
}
