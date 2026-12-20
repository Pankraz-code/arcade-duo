import { DirectGame } from './direct-game.js';
import { colorWithAlpha, drawLabel, roundedRectPath } from '../core/canvas.js';
import { Trail } from '../core/effects.js';
import { clamp, TAU } from '../core/math.js';

const COLORS = ['#c8ff5a', '#9486ff'];
const TABLE = { left: 70, right: 1030, top: 70, bottom: 540, floor: 580, centerX: 550 };

export class BalloonVolleyGame extends DirectGame {
  constructor(options) {
    super({ ...options, width: 1100, height: 620, targetScore: options.targetScore ?? 7 });
    this.paddles = [this.createPaddle(0), this.createPaddle(1)];
    this.balloon = { x: 550, y: 260, vx: 0, vy: 0, radius: 25 };
    this.trail = new Trail(16);
    this.serveDirection = Math.random() < 0.5 ? -1 : 1;
    this.elapsed = 0;
    this.rally = 0;
    this.resetRound();
  }

  createPaddle(player) {
    return { x: player === 0 ? 130 : 970, y: 310, vx: 0, vy: 0, width: 18, height: 116, player };
  }

  getPointerBody(player) {
    return this.paddles[player];
  }

  constrainPointerBody(body, player) {
    body.x = player === 0 ? 130 : 970;
    body.vx = 0;
    const y = clamp(body.y, TABLE.top + body.height / 2, TABLE.bottom - body.height / 2);
    if (y !== body.y) body.vy = 0;
    body.y = y;
  }

  resetRound() {
    this.paddles.forEach((paddle) => {
      paddle.y = 310;
      paddle.vx = 0;
      paddle.vy = 0;
    });
    this.serveDirection *= -1;
    this.balloon.x = TABLE.centerX;
    this.balloon.y = 260;
    this.balloon.vx = this.serveDirection * 280;
    this.balloon.vy = -360;
    this.trail.clear();
    this.resetPointers();
    this.rally = 0;
  }

  updatePlaying(dt) {
    this.paddles.forEach((paddle, player) => {
      const axis = player === 0
        ? this.readAxis('KeyW', 'KeyS', 'KeyA', 'KeyD')
        : this.readAxis('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
      this.updateDirectBody(paddle, player, dt, axis, 610);
    });

    const balloon = this.balloon;
    balloon.vy += 280 * dt;
    const drag = Math.exp(-0.12 * dt);
    balloon.vx *= drag;
    balloon.vy *= drag;
    balloon.x += balloon.vx * dt;
    balloon.y += balloon.vy * dt;
    this.trail.push(balloon.x, balloon.y);

    if (balloon.y - balloon.radius < TABLE.top) {
      balloon.y = TABLE.top + balloon.radius;
      balloon.vy = Math.abs(balloon.vy) * 0.82;
      this.audio.play('wall');
    }
    if (balloon.x - balloon.radius < 40) {
      balloon.x = 40 + balloon.radius;
      balloon.vx = Math.abs(balloon.vx) * 0.9;
    } else if (balloon.x + balloon.radius > this.width - 40) {
      balloon.x = this.width - 40 - balloon.radius;
      balloon.vx = -Math.abs(balloon.vx) * 0.9;
    }

    this.checkPaddleCollision(this.paddles[0], 0);
    this.checkPaddleCollision(this.paddles[1], 1);
    if (balloon.y - balloon.radius > TABLE.floor) {
      const winner = balloon.x < TABLE.centerX ? 1 : 0;
      this.effects.emit(balloon.x, TABLE.floor, { color: COLORS[winner], count: 28, speed: 330, life: 0.75, size: 5 });
      this.awardPoint(winner, `Ballon am Boden · Punkt für Spieler ${winner + 1}`);
    }
  }

  checkPaddleCollision(paddle, player) {
    const balloon = this.balloon;
    if (Math.abs(balloon.y - paddle.y) > paddle.height / 2 + balloon.radius) return;
    if (player === 0 && balloon.vx < 0) {
      const faceX = paddle.x + paddle.width / 2;
      if (balloon.x - balloon.radius <= faceX && balloon.x + balloon.radius >= paddle.x - paddle.width / 2) {
        balloon.x = faceX + balloon.radius;
        this.bounceFromPaddle(paddle, 1);
      }
    } else if (player === 1 && balloon.vx > 0) {
      const faceX = paddle.x - paddle.width / 2;
      if (balloon.x + balloon.radius >= faceX && balloon.x - balloon.radius <= paddle.x + paddle.width / 2) {
        balloon.x = faceX - balloon.radius;
        this.bounceFromPaddle(paddle, -1);
      }
    }
  }

  bounceFromPaddle(paddle, direction) {
    const balloon = this.balloon;
    const speed = clamp(Math.hypot(balloon.vx, balloon.vy) * 1.03 + 25, 380, 880);
    const offset = clamp((balloon.y - paddle.y) / (paddle.height / 2), -1, 1);
    const angle = offset * Math.PI / 3;
    balloon.vx = Math.cos(angle) * speed * direction;
    balloon.vy = clamp(-Math.abs(Math.sin(angle) * speed) - 260 + paddle.vy * 0.12, -950, -180);
    this.rally += 1;
    this.audio.play('paddle');
    this.effects.emit(balloon.x, balloon.y, { color: COLORS[paddle.player], count: 12, speed: 190, life: 0.45, size: 4 });
    this.addShake(3);
  }

  updateVisuals(dt) {
    this.elapsed += dt;
  }

  renderGame(ctx) {
    const background = ctx.createRadialGradient(550, 260, 30, 550, 310, 700);
    background.addColorStop(0, '#18232b');
    background.addColorStop(1, '#080b10');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);
    roundedRectPath(ctx, 40, 40, 1020, 540, 28);
    ctx.fillStyle = '#101a20';
    ctx.fill();
    ctx.strokeStyle = 'rgba(98, 230, 245, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([7, 10]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.beginPath(); ctx.moveTo(550, 55); ctx.lineTo(550, 565); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.beginPath(); ctx.moveTo(55, TABLE.floor); ctx.lineTo(1045, TABLE.floor); ctx.stroke();
    ctx.restore();
    drawLabel(ctx, 'GRAVITATION', 550, 95, { color: 'rgba(255, 255, 255, 0.18)', size: 9 });
    if (this.rally > 1) drawLabel(ctx, `RALLY ${this.rally}`, 550, 125, { color: 'rgba(255, 255, 255, 0.45)', size: 12 });
    this.paddles.forEach((paddle) => this.drawPaddle(ctx, paddle));
    this.drawBalloon(ctx);
    this.effects.render(ctx);
  }

  drawPaddle(ctx, paddle) {
    const color = COLORS[paddle.player];
    ctx.save();
    ctx.translate(paddle.x, paddle.y);
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    roundedRectPath(ctx, -paddle.width / 2, -paddle.height / 2, paddle.width, paddle.height, 9);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  drawBalloon(ctx) {
    const balloon = this.balloon;
    this.trail.render(ctx, '#ffb3c5', 12);
    ctx.save();
    ctx.translate(balloon.x, balloon.y);
    ctx.scale(1 + Math.sin(this.elapsed * 4) * 0.025, 1 - Math.sin(this.elapsed * 4) * 0.025);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, balloon.radius);
    ctx.bezierCurveTo(12, balloon.radius + 18, -12, balloon.radius + 30, 0, balloon.radius + 46);
    ctx.stroke();
    ctx.shadowColor = '#ff9fb2';
    ctx.shadowBlur = 24;
    const gradient = ctx.createRadialGradient(-8, -10, 3, 0, 0, balloon.radius);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.35, '#ffb3c5');
    gradient.addColorStop(1, '#d95c8a');
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.arc(0, 0, balloon.radius, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = colorWithAlpha('#d95c8a', 0.8);
    ctx.beginPath(); ctx.moveTo(-5, balloon.radius - 2); ctx.lineTo(5, balloon.radius - 2); ctx.lineTo(0, balloon.radius + 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
