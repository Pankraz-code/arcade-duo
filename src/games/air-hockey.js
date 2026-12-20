import { BaseGame } from '../core/base-game.js';
import { colorWithAlpha, drawLabel, roundedRectPath } from '../core/canvas.js';
import { Trail } from '../core/effects.js';
import { clamp, damp, randomRange, TAU } from '../core/math.js';
import { limitSpeed, resolveCirclePair } from '../core/physics.js';

const TABLE = { left: 54, right: 946, top: 48, bottom: 572, centerX: 500, centerY: 310 };
const COLORS = ['#c8ff5a', '#9486ff'];

export function constrainMalletToHalf(mallet, player, table = TABLE) {
  const minimumX = player === 0 ? table.left + mallet.radius : table.centerX + mallet.radius + 10;
  const maximumX = player === 0 ? table.centerX - mallet.radius - 10 : table.right - mallet.radius;
  const x = clamp(mallet.x, minimumX, maximumX);
  const y = clamp(mallet.y, table.top + mallet.radius, table.bottom - mallet.radius);
  if (x !== mallet.x) mallet.vx = 0;
  if (y !== mallet.y) mallet.vy = 0;
  mallet.x = x;
  mallet.y = y;
  return mallet;
}

export class AirHockeyGame extends BaseGame {
  constructor(options) {
    super({ ...options, width: 1000, height: 620, targetScore: options.targetScore ?? 7 });
    this.table = TABLE;
    this.goalHalf = 94;
    this.colors = COLORS;
    this.mallets = [this.createMallet(0), this.createMallet(1)];
    this.puck = { x: 500, y: 310, vx: 0, vy: 0, radius: 17, invMass: 1 };
    this.trail = new Trail(17);
    this.pointerPlayers = new Map();
    this.pointerTargets = [null, null];
    this.pointerSamples = [null, null];
    this.elapsed = 0;
    this.lastHitSound = -1;
    this.lastWallSound = -1;
    this.goalFlash = [0, 0];
    this.serveDirection = Math.random() < 0.5 ? -1 : 1;
    this.resetRound();
  }

  createMallet(player) {
    return {
      x: player === 0 ? 220 : 780,
      y: TABLE.centerY,
      vx: 0,
      vy: 0,
      radius: 38,
      invMass: 0,
      player,
    };
  }

  resetRound() {
    this.mallets[0].x = 220;
    this.mallets[1].x = 780;
    for (const mallet of this.mallets) {
      mallet.y = TABLE.centerY;
      mallet.vx = 0;
      mallet.vy = 0;
    }
    this.puck.x = TABLE.centerX;
    this.puck.y = TABLE.centerY;
    this.serveDirection *= -1;
    this.puck.vx = this.serveDirection * 290;
    this.puck.vy = randomRange(-145, 145);
    this.trail.clear();
    this.pointerPlayers.clear();
    this.pointerTargets = [null, null];
    this.pointerSamples = [null, null];
  }

  handlePointerDown(pointerId, point, event) {
    const player = point.x < this.width / 2 ? 0 : 1;
    this.pointerPlayers.set(pointerId, player);
    this.movePointerMallet(player, point, event);
  }

  handlePointerMove(pointerId, point, event) {
    const player = this.pointerPlayers.get(pointerId);
    if (player !== undefined) this.movePointerMallet(player, point, event);
  }

  movePointerMallet(player, point, event) {
    const mallet = this.mallets[player];
    const previous = this.pointerSamples[player];
    const timestamp = event?.timeStamp ?? performance.now();
    mallet.x = point.x;
    mallet.y = point.y;
    constrainMalletToHalf(mallet, player, this.table);
    if (previous) {
      const elapsed = clamp((timestamp - previous.time) / 1000, 1 / 240, 0.05);
      mallet.vx = clamp((mallet.x - previous.x) / elapsed, -1400, 1400);
      mallet.vy = clamp((mallet.y - previous.y) / elapsed, -1400, 1400);
    } else {
      mallet.vx = 0;
      mallet.vy = 0;
    }
    this.pointerTargets[player] = { x: mallet.x, y: mallet.y };
    this.pointerSamples[player] = { x: mallet.x, y: mallet.y, time: timestamp };
  }

  handlePointerUp(pointerId) {
    const player = this.pointerPlayers.get(pointerId);
    this.pointerPlayers.delete(pointerId);
    if (player === undefined) return;
    const stillActive = [...this.pointerPlayers.values()].includes(player);
    if (!stillActive) {
      this.pointerTargets[player] = null;
      this.pointerSamples[player] = null;
      this.mallets[player].vx = 0;
      this.mallets[player].vy = 0;
    }
  }

  moveMallet(mallet, player, dt) {
    const axis = player === 0
      ? this.readAxis('KeyW', 'KeyS', 'KeyA', 'KeyD')
      : this.readAxis('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
    if (axis.magnitude === 0 && this.pointerTargets[player]) {
      const target = this.pointerTargets[player];
      mallet.x = target.x;
      mallet.y = target.y;
      mallet.vx = damp(mallet.vx, 0, 38, dt);
      mallet.vy = damp(mallet.vy, 0, 38, dt);
      constrainMalletToHalf(mallet, player, this.table);
      return;
    }

    if (axis.magnitude > 0) {
      this.pointerTargets[player] = null;
      this.pointerSamples[player] = null;
    }
    mallet.vx = damp(mallet.vx, axis.x * 590, 20, dt);
    mallet.vy = damp(mallet.vy, axis.y * 590, 20, dt);
    mallet.x += mallet.vx * dt;
    mallet.y += mallet.vy * dt;
    constrainMalletToHalf(mallet, player, this.table);
  }

  updatePlaying(dt) {
    this.moveMallet(this.mallets[0], 0, dt);
    this.moveMallet(this.mallets[1], 1, dt);

    const puck = this.puck;
    puck.x += puck.vx * dt;
    puck.y += puck.vy * dt;
    const drag = Math.exp(-0.2 * dt);
    puck.vx *= drag;
    puck.vy *= drag;
    this.trail.push(puck.x, puck.y);

    if (puck.y - puck.radius < this.table.top) {
      puck.y = this.table.top + puck.radius;
      puck.vy = Math.abs(puck.vy) * 0.96;
      this.onWallHit(puck.x, this.table.top);
    } else if (puck.y + puck.radius > this.table.bottom) {
      puck.y = this.table.bottom - puck.radius;
      puck.vy = -Math.abs(puck.vy) * 0.96;
      this.onWallHit(puck.x, this.table.bottom);
    }

    const inGoalMouth = Math.abs(puck.y - this.table.centerY) < this.goalHalf;
    if (puck.x < this.table.left - 18 && inGoalMouth) {
      this.onGoal(1);
      return;
    }
    if (puck.x > this.table.right + 18 && inGoalMouth) {
      this.onGoal(0);
      return;
    }

    if (puck.x - puck.radius < this.table.left && !inGoalMouth) {
      puck.x = this.table.left + puck.radius;
      puck.vx = Math.abs(puck.vx) * 0.96;
      this.onWallHit(this.table.left, puck.y);
    } else if (puck.x + puck.radius > this.table.right && !inGoalMouth) {
      puck.x = this.table.right - puck.radius;
      puck.vx = -Math.abs(puck.vx) * 0.96;
      this.onWallHit(this.table.right, puck.y);
    }

    if ((puck.x < this.table.left - 35 || puck.x > this.table.right + 35) && !inGoalMouth) {
      puck.x = clamp(puck.x, this.table.left + puck.radius, this.table.right - puck.radius);
      puck.vx *= -0.96;
    }

    for (const mallet of this.mallets) {
      const collision = resolveCirclePair(mallet, puck, 0.94);
      if (!collision.hit) continue;
      constrainMalletToHalf(mallet, mallet.player, this.table);
      limitSpeed(puck, 1180);
      if (collision.impact > 28) {
        puck.vx += mallet.vx * 0.07;
        puck.vy += mallet.vy * 0.07;
        limitSpeed(puck, 1180);
        this.onPuckHit(collision, mallet.player);
      }
    }
  }

  onWallHit(x, y) {
    if (this.elapsed - this.lastWallSound > 0.055) {
      this.audio.play('wall');
      this.lastWallSound = this.elapsed;
    }
    this.effects.emit(x, y, { color: '#dce5d7', count: 4, speed: 85, life: 0.25, size: 2.5 });
  }

  onPuckHit(collision, player) {
    if (this.elapsed - this.lastHitSound > 0.045) {
      this.audio.play('hit');
      this.lastHitSound = this.elapsed;
    }
    const strength = clamp(collision.impact / 700, 0.25, 1);
    this.effects.emit(collision.x, collision.y, {
      color: COLORS[player],
      count: Math.round(7 + strength * 12),
      speed: 130 + strength * 230,
      life: 0.42,
      size: 4,
      angle: Math.atan2(collision.normal.y, collision.normal.x),
      spread: Math.PI * 0.85,
    });
    this.effects.shockwave(collision.x, collision.y, { color: COLORS[player], radius: 42 + strength * 35, life: 0.25, width: 2 });
    this.addShake(2 + strength * 5);
  }

  onGoal(player) {
    const scorerColor = COLORS[player];
    this.goalFlash[player] = 1;
    this.effects.emit(this.puck.x, this.puck.y, { color: scorerColor, count: 34, speed: 390, life: 0.9, size: 5 });
    this.effects.shockwave(this.puck.x, this.puck.y, { color: scorerColor, radius: 170, life: 0.55, width: 5 });
    this.awardPoint(player, `Tor für Spieler ${player + 1} · nächste Runde`);
  }

  updateVisuals(dt) {
    this.elapsed += dt;
    this.goalFlash[0] = Math.max(0, this.goalFlash[0] - dt * 1.7);
    this.goalFlash[1] = Math.max(0, this.goalFlash[1] - dt * 1.7);
  }

  drawTable(ctx) {
    const background = ctx.createRadialGradient(500, 290, 40, 500, 310, 650);
    background.addColorStop(0, '#151c18');
    background.addColorStop(1, '#080b10');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 35;
    ctx.shadowOffsetY = 18;
    roundedRectPath(ctx, 28, 24, 944, 572, 38);
    ctx.fillStyle = '#10150f';
    ctx.fill();
    ctx.restore();

    roundedRectPath(ctx, 28, 24, 944, 572, 38);
    ctx.strokeStyle = '#3a4435';
    ctx.lineWidth = 2;
    ctx.stroke();

    const surface = ctx.createLinearGradient(0, this.table.top, 0, this.table.bottom);
    surface.addColorStop(0, '#1b2518');
    surface.addColorStop(0.5, '#152013');
    surface.addColorStop(1, '#101a10');
    roundedRectPath(ctx, this.table.left, this.table.top, this.table.right - this.table.left, this.table.bottom - this.table.top, 27);
    ctx.fillStyle = surface;
    ctx.fill();

    ctx.save();
    roundedRectPath(ctx, this.table.left, this.table.top, this.table.right - this.table.left, this.table.bottom - this.table.top, 27);
    ctx.clip();
    ctx.strokeStyle = 'rgba(200, 255, 90, 0.026)';
    ctx.lineWidth = 1;
    for (let x = this.table.left; x <= this.table.right; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, this.table.top);
      ctx.lineTo(x, this.table.bottom);
      ctx.stroke();
    }
    for (let y = this.table.top; y <= this.table.bottom; y += 48) {
      ctx.beginPath();
      ctx.moveTo(this.table.left, y);
      ctx.lineTo(this.table.right, y);
      ctx.stroke();
    }
    const centerGlow = ctx.createRadialGradient(500, 310, 0, 500, 310, 280);
    centerGlow.addColorStop(0, 'rgba(200, 255, 90, 0.045)');
    centerGlow.addColorStop(1, 'rgba(200, 255, 90, 0)');
    ctx.fillStyle = centerGlow;
    ctx.fillRect(this.table.left, this.table.top, this.table.right - this.table.left, this.table.bottom - this.table.top);
    ctx.restore();

    ctx.save();
    ctx.setLineDash([8, 12]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(500, this.table.top + 14);
    ctx.lineTo(500, this.table.bottom - 14);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.beginPath();
    ctx.arc(500, 310, 82, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(500, 310, 5, 0, TAU);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fill();
    ctx.restore();

    drawLabel(ctx, 'P1', 178, 310, { color: 'rgba(200, 255, 90, 0.045)', size: 112, family: 'Arial Black, sans-serif', weight: 900 });
    drawLabel(ctx, 'P2', 822, 310, { color: 'rgba(148, 134, 255, 0.05)', size: 112, family: 'Arial Black, sans-serif', weight: 900 });

    for (let player = 0; player < 2; player += 1) {
      const left = player === 0;
      const x = left ? 35 : 941;
      const color = COLORS[player];
      const flash = this.goalFlash[player];
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = 18 + flash * 35;
      roundedRectPath(ctx, x, 310 - this.goalHalf, 24, this.goalHalf * 2, 10);
      ctx.fillStyle = colorWithAlpha(color, 0.55 + flash * 0.4);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = colorWithAlpha(color, 0.8);
      for (const y of [310 - this.goalHalf, 310 + this.goalHalf]) {
        ctx.beginPath();
        ctx.arc(left ? this.table.left : this.table.right, y, 5, 0, TAU);
        ctx.fill();
      }
    }
  }

  drawMallet(ctx, mallet) {
    const color = COLORS[mallet.player];
    ctx.save();
    ctx.translate(mallet.x, mallet.y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(4, 10, mallet.radius * 0.95, mallet.radius * 0.72, 0, 0, TAU);
    ctx.fill();
    ctx.shadowColor = colorWithAlpha(color, 0.5);
    ctx.shadowBlur = 20;
    const gradient = ctx.createRadialGradient(-13, -15, 3, 0, 0, mallet.radius);
    gradient.addColorStop(0, mallet.player === 0 ? '#f1ffd7' : '#e9e4ff');
    gradient.addColorStop(0.28, color);
    gradient.addColorStop(1, mallet.player === 0 ? '#566d25' : '#453a78');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, mallet.radius, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = 'rgba(5, 8, 10, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-2, -2, mallet.radius - 8, Math.PI * 1.05, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();
  }

  drawPuck(ctx) {
    const puck = this.puck;
    this.trail.render(ctx, '#eef5e9', 11);
    ctx.save();
    ctx.translate(puck.x, puck.y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.ellipse(3, 7, puck.radius * 0.95, puck.radius * 0.7, 0, 0, TAU);
    ctx.fill();
    ctx.shadowColor = 'rgba(255, 255, 255, 0.35)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#e7ece3';
    ctx.beginPath();
    ctx.arc(0, 0, puck.radius, 0, TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
    const center = ctx.createRadialGradient(-4, -5, 1, 0, 0, puck.radius * 0.72);
    center.addColorStop(0, '#4b5550');
    center.addColorStop(1, '#171d1b');
    ctx.fillStyle = center;
    ctx.beginPath();
    ctx.arc(0, 0, puck.radius * 0.7, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-2, -2, puck.radius - 3, Math.PI * 1.05, Math.PI * 1.6);
    ctx.stroke();
    ctx.restore();
  }

  renderGame(ctx) {
    this.drawTable(ctx);
    this.drawMallet(ctx, this.mallets[0]);
    this.drawMallet(ctx, this.mallets[1]);
    this.drawPuck(ctx);
    this.effects.render(ctx);
  }

  destroy() {
    this.pointerPlayers.clear();
    super.destroy();
  }
}
