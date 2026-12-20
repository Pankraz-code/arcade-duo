import { DirectGame } from './direct-game.js';
import { colorWithAlpha, drawLabel } from '../core/canvas.js';
import { clamp, randomRange, TAU } from '../core/math.js';

const COLORS = ['#c8ff5a', '#9486ff'];
const BOUNDS = { left: 70, right: 930, top: 70, bottom: 550, centerX: 500 };

export class LaserDuelGame extends DirectGame {
  constructor(options) {
    super({ ...options, width: 1000, height: 620, targetScore: options.targetScore ?? 5 });
    this.players = [this.createPlayer(0), this.createPlayer(1)];
    this.projectiles = [];
    this.elapsed = 0;
    this.resetRound();
  }

  createPlayer(player) {
    return {
      x: player === 0 ? 220 : 780,
      y: 310,
      vx: 0,
      vy: 0,
      radius: 23,
      cooldown: 1.1 + player * 0.45,
      invulnerable: 0,
      flash: 0,
      player,
    };
  }

  getPointerBody(player) {
    return this.players[player];
  }

  constrainPointerBody(body, player) {
    const minimumX = player === 0 ? BOUNDS.left + body.radius : BOUNDS.centerX + 30 + body.radius;
    const maximumX = player === 0 ? BOUNDS.centerX - 30 - body.radius : BOUNDS.right - body.radius;
    const x = clamp(body.x, minimumX, maximumX);
    const y = clamp(body.y, BOUNDS.top + body.radius, BOUNDS.bottom - body.radius);
    if (x !== body.x) body.vx = 0;
    if (y !== body.y) body.vy = 0;
    body.x = x;
    body.y = y;
  }

  resetRound() {
    this.players.forEach((player, index) => {
      player.x = index === 0 ? 220 : 780;
      player.y = 310;
      player.vx = 0;
      player.vy = 0;
      player.cooldown = 1.1 + index * 0.45;
      player.invulnerable = 0;
      player.flash = 0;
    });
    this.projectiles = [];
    this.resetPointers();
  }

  updatePlaying(dt) {
    this.players.forEach((player, index) => {
      const axis = index === 0
        ? this.readAxis('KeyW', 'KeyS', 'KeyA', 'KeyD')
        : this.readAxis('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
      this.updateDirectBody(player, index, dt, axis, 560);
      player.cooldown = Math.max(0, player.cooldown - dt);
      player.invulnerable = Math.max(0, player.invulnerable - dt);
      player.flash = Math.max(0, player.flash - dt * 3);
      if (player.cooldown === 0) this.fire(player);
    });

    for (let index = this.projectiles.length - 1; index >= 0; index -= 1) {
      const projectile = this.projectiles[index];
      projectile.x += projectile.vx * dt;
      projectile.y += projectile.vy * dt;
      projectile.life -= dt;
      if (projectile.life <= 0 || projectile.x < 35 || projectile.x > 965 || projectile.y < 35 || projectile.y > 585) {
        this.projectiles.splice(index, 1);
        continue;
      }
      const target = this.players[1 - projectile.owner];
      if (target.invulnerable > 0) continue;
      if (Math.hypot(projectile.x - target.x, projectile.y - target.y) > projectile.radius + target.radius) continue;
      target.flash = 1;
      target.invulnerable = 1.05;
      this.effects.emit(target.x, target.y, { color: COLORS[projectile.owner], count: 24, speed: 300, life: 0.65, size: 5 });
      this.effects.shockwave(target.x, target.y, { color: COLORS[projectile.owner], radius: 90, life: 0.4, width: 4 });
      this.projectiles.splice(index, 1);
      this.awardPoint(projectile.owner, `Treffer für Spieler ${projectile.owner + 1}`, true);
      if (this.match.state !== 'playing') return;
    }
  }

  fire(player) {
    const target = this.players[1 - player.player];
    const angle = Math.atan2(target.y - player.y, target.x - player.x) + randomRange(-0.09, 0.09);
    const speed = 560;
    this.projectiles.push({
      x: player.x + Math.cos(angle) * 32,
      y: player.y + Math.sin(angle) * 32,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 6,
      owner: player.player,
      life: 2.4,
      color: COLORS[player.player],
    });
    player.cooldown = randomRange(1.05, 1.55);
    this.audio.play('paddle');
    this.effects.emit(player.x + Math.cos(angle) * 30, player.y + Math.sin(angle) * 30, {
      color: COLORS[player.player], count: 5, speed: 100, life: 0.25, size: 3, angle, spread: 0.5,
    });
  }

  updateVisuals(dt) {
    this.elapsed += dt;
  }

  renderGame(ctx) {
    const background = ctx.createRadialGradient(500, 310, 30, 500, 310, 650);
    background.addColorStop(0, '#141b25');
    background.addColorStop(1, '#080b10');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.strokeStyle = 'rgba(98, 230, 245, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= this.width; x += 50) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.height); ctx.stroke();
    }
    for (let y = 0; y <= this.height; y += 50) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.width, y); ctx.stroke();
    }
    ctx.setLineDash([8, 12]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.beginPath(); ctx.moveTo(500, 55); ctx.lineTo(500, 565); ctx.stroke();
    ctx.restore();
    drawLabel(ctx, 'P1', 245, 310, { color: 'rgba(200, 255, 90, 0.045)', size: 100, family: 'Arial Black, sans-serif', weight: 900 });
    drawLabel(ctx, 'P2', 755, 310, { color: 'rgba(148, 134, 255, 0.045)', size: 100, family: 'Arial Black, sans-serif', weight: 900 });

    for (const projectile of this.projectiles) {
      ctx.save();
      ctx.strokeStyle = projectile.color;
      ctx.shadowColor = projectile.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(projectile.x - projectile.vx * 0.025, projectile.y - projectile.vy * 0.025);
      ctx.lineTo(projectile.x, projectile.y);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(projectile.x, projectile.y, 4, 0, TAU); ctx.fill();
      ctx.restore();
    }
    this.players.forEach((player) => this.drawPlayer(ctx, player));
    this.effects.render(ctx);
  }

  drawPlayer(ctx, player) {
    const color = COLORS[player.player];
    const angle = player.player === 0 ? 0 : Math.PI;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(angle);
    if (player.invulnerable > 0 && Math.floor(this.elapsed * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    ctx.shadowColor = player.flash > 0 ? '#ffffff' : color;
    ctx.shadowBlur = 20 + player.flash * 25;
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(30, 0);
    ctx.lineTo(-20, -21);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-20, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#10150f';
    ctx.beginPath(); ctx.arc(5, 0, 7, 0, TAU); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = colorWithAlpha(color, 0.25);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(player.x, player.y, 36, 0, TAU); ctx.stroke();
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.arc(player.x, player.y, 36, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - player.cooldown / 1.55)); ctx.stroke();
    ctx.restore();
    drawLabel(ctx, `P${player.player + 1}`, player.x, player.y + 52, { color, size: 10 });
  }
}
