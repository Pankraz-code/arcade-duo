import { DirectGame } from './direct-game.js';
import { colorWithAlpha, drawLabel, roundedRectPath } from '../core/canvas.js';
import { clamp, randomRange, TAU } from '../core/math.js';

const COLORS = ['#c8ff5a', '#9486ff'];
const GOLD = '#ffd166';
const BOUNDS = { left: 70, right: 930, top: 70, bottom: 550, centerX: 500 };

export class CoinClashGame extends DirectGame {
  constructor(options) {
    super({ ...options, width: 1000, height: 620, targetScore: options.targetScore ?? 10 });
    this.players = [this.createPlayer(0), this.createPlayer(1)];
    this.coins = [];
    this.elapsed = 0;
    this.resetRound();
  }

  createPlayer(player) {
    return { x: player === 0 ? 230 : 770, y: 310, vx: 0, vy: 0, radius: 23, player };
  }

  getPointerBody(player) {
    return this.players[player];
  }

  constrainPointerBody(body, player) {
    const minimumX = player === 0 ? BOUNDS.left + body.radius : BOUNDS.centerX + 25 + body.radius;
    const maximumX = player === 0 ? BOUNDS.centerX - 25 - body.radius : BOUNDS.right - body.radius;
    const x = clamp(body.x, minimumX, maximumX);
    const y = clamp(body.y, BOUNDS.top + body.radius, BOUNDS.bottom - body.radius);
    if (x !== body.x) body.vx = 0;
    if (y !== body.y) body.vy = 0;
    body.x = x;
    body.y = y;
  }

  resetRound() {
    this.players.forEach((player, index) => {
      player.x = index === 0 ? 230 : 770;
      player.y = 310;
      player.vx = 0;
      player.vy = 0;
    });
    this.coins = [];
    for (const player of [0, 1]) {
      this.spawnCoin(player);
      this.spawnCoin(player);
    }
    this.resetPointers();
  }

  spawnCoin(player) {
    const minimumX = player === 0 ? BOUNDS.left + 45 : BOUNDS.centerX + 45;
    const maximumX = player === 0 ? BOUNDS.centerX - 45 : BOUNDS.right - 45;
    let x = 0;
    let y = 0;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      x = randomRange(minimumX, maximumX);
      y = randomRange(BOUNDS.top + 45, BOUNDS.bottom - 45);
      if (Math.hypot(x - this.players[player].x, y - this.players[player].y) > 85) break;
    }
    this.coins.push({ x, y, radius: 14, player, phase: randomRange(0, TAU) });
  }

  updatePlaying(dt) {
    this.players.forEach((player, index) => {
      const axis = index === 0
        ? this.readAxis('KeyW', 'KeyS', 'KeyA', 'KeyD')
        : this.readAxis('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
      this.updateDirectBody(player, index, dt, axis, 600);
    });

    for (let index = this.coins.length - 1; index >= 0; index -= 1) {
      const coin = this.coins[index];
      const player = this.players[coin.player];
      if (Math.hypot(coin.x - player.x, coin.y - player.y) > coin.radius + player.radius) continue;
      this.coins.splice(index, 1);
      this.effects.emit(coin.x, coin.y, { color: GOLD, count: 18, speed: 220, life: 0.55, size: 4 });
      this.effects.shockwave(coin.x, coin.y, { color: GOLD, radius: 60, life: 0.3, width: 3 });
      this.awardPoint(coin.player, `Münze für Spieler ${coin.player + 1}`, true);
      this.spawnCoin(coin.player);
      if (this.match.state !== 'playing') return;
    }
  }

  updateVisuals(dt) {
    this.elapsed += dt;
  }

  renderGame(ctx) {
    const background = ctx.createLinearGradient(0, 0, this.width, 0);
    background.addColorStop(0, '#182113');
    background.addColorStop(0.49, '#10150f');
    background.addColorStop(0.51, '#171329');
    background.addColorStop(1, '#0b0b14');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.045)';
    for (let x = 0; x <= this.width; x += 50) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, this.height); ctx.stroke();
    }
    for (let y = 0; y <= this.height; y += 50) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(this.width, y); ctx.stroke();
    }
    ctx.setLineDash([8, 12]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.beginPath(); ctx.moveTo(500, 55); ctx.lineTo(500, 565); ctx.stroke();
    ctx.restore();

    for (const coin of this.coins) this.drawCoin(ctx, coin);
    this.players.forEach((player) => this.drawPlayer(ctx, player));
    this.effects.render(ctx);
  }

  drawCoin(ctx, coin) {
    const y = coin.y + Math.sin(this.elapsed * 3 + coin.phase) * 7;
    ctx.save();
    ctx.translate(coin.x, y);
    ctx.rotate(Math.sin(this.elapsed * 2 + coin.phase) * 0.18);
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 20;
    const gradient = ctx.createRadialGradient(-4, -5, 2, 0, 0, coin.radius);
    gradient.addColorStop(0, '#fff4b0');
    gradient.addColorStop(0.45, GOLD);
    gradient.addColorStop(1, '#b86b18');
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.arc(0, 0, coin.radius, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, coin.radius - 4, 0, TAU); ctx.stroke();
    drawLabel(ctx, '★', 0, 1, { color: '#7c4710', size: 15 });
    ctx.restore();
  }

  drawPlayer(ctx, player) {
    const color = COLORS[player.player];
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.strokeStyle = colorWithAlpha(color, 0.25);
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 36, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    const gradient = ctx.createLinearGradient(-22, -22, 22, 22);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.25, color);
    gradient.addColorStop(1, player.player === 0 ? '#526b22' : '#453a78');
    roundedRectPath(ctx, -23, -23, 46, 46, 13);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    drawLabel(ctx, `P${player.player + 1}`, player.x, player.y + 48, { color, size: 10 });
  }
}
