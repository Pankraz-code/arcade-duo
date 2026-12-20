import { BaseGame } from '../core/base-game.js';
import { colorWithAlpha, drawLabel, roundedRectPath } from '../core/canvas.js';
import { Trail } from '../core/effects.js';
import { clamp, damp, randomRange, TAU } from '../core/math.js';
import { computePaddleBounce, limitSpeed } from '../core/physics.js';

const TABLE = { left: 80, right: 1020, top: 70, bottom: 550, centerX: 550, centerY: 310 };
const COLORS = ['#c8ff5a', '#9486ff'];

export class TableTennisGame extends BaseGame {
  constructor(options) {
    super({ ...options, width: 1100, height: 620, targetScore: options.targetScore ?? 7 });
    this.table = TABLE;
    this.colors = COLORS;
    this.paddles = [this.createPaddle(0), this.createPaddle(1)];
    this.ball = { x: 550, y: 310, vx: 0, vy: 0, radius: 10 };
    this.trail = new Trail(18);
    this.pointerPlayers = new Map();
    this.pointerTargets = [null, null];
    this.pointerSamples = [null, null];
    this.serveDirection = Math.random() < 0.5 ? -1 : 1;
    this.elapsed = 0;
    this.lastWallSound = -1;
    this.rally = 0;
    this.rallyPulse = 0;
    this.scoreFlash = [0, 0];
    this.resetRound();
  }

  createPaddle(player) {
    return {
      x: player === 0 ? 130 : 970,
      y: TABLE.centerY,
      vy: 0,
      width: 18,
      height: 116,
      player,
    };
  }

  resetRound() {
    for (const paddle of this.paddles) {
      paddle.y = TABLE.centerY;
      paddle.vy = 0;
    }
    this.ball.x = TABLE.centerX;
    this.ball.y = TABLE.centerY;
    this.serveDirection *= -1;
    this.ball.vx = this.serveDirection * 430;
    this.ball.vy = randomRange(-210, 210);
    this.trail.clear();
    this.pointerPlayers.clear();
    this.pointerTargets = [null, null];
    this.pointerSamples = [null, null];
    this.rally = 0;
    this.rallyPulse = 0;
  }

  handlePointerDown(pointerId, point, event) {
    const player = point.x < this.width / 2 ? 0 : 1;
    this.pointerPlayers.set(pointerId, player);
    this.movePointerPaddle(player, point, event);
  }

  handlePointerMove(pointerId, point, event) {
    const player = this.pointerPlayers.get(pointerId);
    if (player !== undefined) this.movePointerPaddle(player, point, event);
  }

  movePointerPaddle(player, point, event) {
    const paddle = this.paddles[player];
    const previous = this.pointerSamples[player];
    const timestamp = event?.timeStamp ?? performance.now();
    paddle.y = clamp(point.y, this.table.top + paddle.height / 2, this.table.bottom - paddle.height / 2);
    if (previous) {
      const elapsed = clamp((timestamp - previous.time) / 1000, 1 / 240, 0.05);
      paddle.vy = clamp((paddle.y - previous.y) / elapsed, -1400, 1400);
    } else {
      paddle.vy = 0;
    }
    this.pointerTargets[player] = paddle.y;
    this.pointerSamples[player] = { y: paddle.y, time: timestamp };
  }

  handlePointerUp(pointerId) {
    const player = this.pointerPlayers.get(pointerId);
    this.pointerPlayers.delete(pointerId);
    if (player === undefined) return;
    const stillActive = [...this.pointerPlayers.values()].includes(player);
    if (!stillActive) {
      this.pointerTargets[player] = null;
      this.pointerSamples[player] = null;
      this.paddles[player].vy = 0;
    }
  }

  movePaddle(paddle, player, dt) {
    const axis = player === 0
      ? this.readAxis('KeyW', 'KeyS', 'KeyA', 'KeyD')
      : this.readAxis('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
    const direction = axis.y;
    if (direction === 0 && this.pointerTargets[player] !== null) {
      paddle.y = this.pointerTargets[player];
      paddle.vy = damp(paddle.vy, 0, 38, dt);
      return;
    }

    if (direction !== 0) {
      this.pointerTargets[player] = null;
      this.pointerSamples[player] = null;
    }
    paddle.vy = damp(paddle.vy, direction * 610, 23, dt);
    paddle.y += paddle.vy * dt;
    const minimumY = this.table.top + paddle.height / 2;
    const maximumY = this.table.bottom - paddle.height / 2;
    const y = clamp(paddle.y, minimumY, maximumY);
    if (y !== paddle.y) paddle.vy = 0;
    paddle.y = y;
  }

  updatePlaying(dt) {
    this.movePaddle(this.paddles[0], 0, dt);
    this.movePaddle(this.paddles[1], 1, dt);

    const ball = this.ball;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    this.trail.push(ball.x, ball.y);

    if (ball.y - ball.radius < this.table.top) {
      ball.y = this.table.top + ball.radius;
      ball.vy = Math.abs(ball.vy) * 0.98;
      this.onWallHit(ball.x, this.table.top);
    } else if (ball.y + ball.radius > this.table.bottom) {
      ball.y = this.table.bottom - ball.radius;
      ball.vy = -Math.abs(ball.vy) * 0.98;
      this.onWallHit(ball.x, this.table.bottom);
    }

    this.checkPaddleCollision(this.paddles[0], 0);
    this.checkPaddleCollision(this.paddles[1], 1);

    if (ball.x < 34) {
      this.onScore(1);
      return;
    }
    if (ball.x > this.width - 34) {
      this.onScore(0);
    }
  }

  checkPaddleCollision(paddle, player) {
    const ball = this.ball;
    const withinY = Math.abs(ball.y - paddle.y) <= paddle.height / 2 + ball.radius;
    if (!withinY) return;

    if (player === 0 && ball.vx < 0) {
      const faceX = paddle.x + paddle.width / 2;
      if (ball.x - ball.radius <= faceX && ball.x + ball.radius >= paddle.x - paddle.width / 2) {
        ball.x = faceX + ball.radius;
        this.bounceFromPaddle(paddle, player, 1);
      }
    } else if (player === 1 && ball.vx > 0) {
      const faceX = paddle.x - paddle.width / 2;
      if (ball.x + ball.radius >= faceX && ball.x - ball.radius <= paddle.x + paddle.width / 2) {
        ball.x = faceX - ball.radius;
        this.bounceFromPaddle(paddle, player, -1);
      }
    }
  }

  bounceFromPaddle(paddle, player, direction) {
    const ball = this.ball;
    const currentSpeed = Math.hypot(ball.vx, ball.vy);
    const speed = clamp(currentSpeed * 1.055 + 8, 440, 1080);
    const bounce = computePaddleBounce({
      ballY: ball.y,
      paddleY: paddle.y,
      paddleHeight: paddle.height,
      speed,
      direction,
      paddleVelocity: paddle.vy,
    });
    ball.vx = bounce.vx;
    ball.vy = bounce.vy;
    limitSpeed(ball, 1120);
    this.rally += 1;
    this.rallyPulse = 1;
    this.audio.play('paddle');
    this.effects.emit(ball.x, ball.y, {
      color: COLORS[player],
      count: 10 + Math.min(this.rally, 8),
      speed: 190,
      life: 0.42,
      size: 3.5,
      angle: direction === 1 ? 0 : Math.PI,
      spread: Math.PI * 0.7,
    });
    this.effects.shockwave(ball.x, ball.y, { color: COLORS[player], radius: 52, life: 0.28, width: 2 });
    this.addShake(2.5 + Math.min(this.rally * 0.25, 4));
  }

  onWallHit(x, y) {
    if (this.elapsed - this.lastWallSound > 0.05) {
      this.audio.play('wall');
      this.lastWallSound = this.elapsed;
    }
    this.effects.emit(x, y, { color: '#62e6f5', count: 5, speed: 100, life: 0.28, size: 2.5 });
  }

  onScore(player) {
    this.scoreFlash[player] = 1;
    this.effects.emit(this.ball.x, this.ball.y, { color: COLORS[player], count: 30, speed: 350, life: 0.8, size: 4.5 });
    this.effects.shockwave(this.ball.x, this.ball.y, { color: COLORS[player], radius: 150, life: 0.5, width: 4 });
    this.awardPoint(player, `Punkt für Spieler ${player + 1} · nächste Runde`);
  }

  updateVisuals(dt) {
    this.elapsed += dt;
    this.rallyPulse = Math.max(0, this.rallyPulse - dt * 3.5);
    this.scoreFlash[0] = Math.max(0, this.scoreFlash[0] - dt * 1.8);
    this.scoreFlash[1] = Math.max(0, this.scoreFlash[1] - dt * 1.8);
  }

  drawTable(ctx) {
    const background = ctx.createRadialGradient(550, 300, 30, 550, 310, 700);
    background.addColorStop(0, '#102024');
    background.addColorStop(1, '#080b10');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 35;
    ctx.shadowOffsetY = 18;
    roundedRectPath(ctx, 38, 32, 1024, 556, 34);
    ctx.fillStyle = '#0d1519';
    ctx.fill();
    ctx.restore();
    roundedRectPath(ctx, 38, 32, 1024, 556, 34);
    ctx.strokeStyle = '#29413f';
    ctx.lineWidth = 2;
    ctx.stroke();

    const leftGlow = ctx.createLinearGradient(this.table.left, 0, this.table.centerX, 0);
    leftGlow.addColorStop(0, 'rgba(200, 255, 90, 0.075)');
    leftGlow.addColorStop(1, 'rgba(200, 255, 90, 0)');
    const rightGlow = ctx.createLinearGradient(this.table.right, 0, this.table.centerX, 0);
    rightGlow.addColorStop(0, 'rgba(148, 134, 255, 0.08)');
    rightGlow.addColorStop(1, 'rgba(148, 134, 255, 0)');
    roundedRectPath(ctx, this.table.left, this.table.top, this.table.right - this.table.left, this.table.bottom - this.table.top, 18);
    ctx.fillStyle = '#102125';
    ctx.fill();
    ctx.fillStyle = leftGlow;
    ctx.fill();
    ctx.fillStyle = rightGlow;
    ctx.fill();

    ctx.save();
    roundedRectPath(ctx, this.table.left, this.table.top, this.table.right - this.table.left, this.table.bottom - this.table.top, 18);
    ctx.clip();
    ctx.strokeStyle = 'rgba(98, 230, 245, 0.028)';
    ctx.lineWidth = 1;
    for (let x = this.table.left; x < this.table.right; x += 47) {
      ctx.beginPath();
      ctx.moveTo(x, this.table.top);
      ctx.lineTo(x, this.table.bottom);
      ctx.stroke();
    }
    for (let y = this.table.top; y < this.table.bottom; y += 47) {
      ctx.beginPath();
      ctx.moveTo(this.table.left, y);
      ctx.lineTo(this.table.right, y);
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(220, 245, 240, 0.28)';
    ctx.lineWidth = 2;
    roundedRectPath(ctx, this.table.left, this.table.top, this.table.right - this.table.left, this.table.bottom - this.table.top, 18);
    ctx.stroke();
    ctx.save();
    ctx.setLineDash([7, 11]);
    ctx.strokeStyle = 'rgba(220, 245, 240, 0.09)';
    ctx.beginPath();
    ctx.moveTo(this.table.left + 15, this.table.centerY);
    ctx.lineTo(this.table.right - 15, this.table.centerY);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(98, 230, 245, 0.35)';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = 'rgba(185, 235, 232, 0.42)';
    ctx.lineWidth = 4;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(this.table.centerX, this.table.top - 15);
    ctx.lineTo(this.table.centerX, this.table.bottom + 15);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#0b1114';
    ctx.strokeStyle = 'rgba(98, 230, 245, 0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.table.centerX, this.table.centerY, 15, 0, TAU);
    ctx.fill();
    ctx.stroke();

    drawLabel(ctx, 'P1', 260, 310, { color: 'rgba(200, 255, 90, 0.04)', size: 110, family: 'Arial Black, sans-serif', weight: 900 });
    drawLabel(ctx, 'P2', 840, 310, { color: 'rgba(148, 134, 255, 0.045)', size: 110, family: 'Arial Black, sans-serif', weight: 900 });

    if (this.rally > 1 && this.match.state === 'playing') {
      const alpha = 0.45 + this.rallyPulse * 0.45;
      drawLabel(ctx, `RALLY  ${String(this.rally).padStart(2, '0')}`, 550, 100, { color: `rgba(210, 240, 236, ${alpha})`, size: 12 });
      const bars = Math.min(12, Math.ceil(Math.hypot(this.ball.vx, this.ball.vy) / 90));
      for (let index = 0; index < 12; index += 1) {
        ctx.fillStyle = index < bars ? `rgba(98, 230, 245, ${0.25 + index * 0.035})` : 'rgba(255, 255, 255, 0.05)';
        ctx.fillRect(505 + index * 8, 522, 4, 8);
      }
    }

    for (let player = 0; player < 2; player += 1) {
      if (this.scoreFlash[player] <= 0) continue;
      const x = player === 0 ? 42 : this.width - 54;
      ctx.save();
      ctx.shadowColor = COLORS[player];
      ctx.shadowBlur = 35 * this.scoreFlash[player];
      roundedRectPath(ctx, x, 190, 12, 240, 6);
      ctx.fillStyle = colorWithAlpha(COLORS[player], this.scoreFlash[player] * 0.8);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPaddle(ctx, paddle) {
    const color = COLORS[paddle.player];
    const direction = paddle.player === 0 ? -1 : 1;
    ctx.save();
    ctx.translate(paddle.x, paddle.y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    roundedRectPath(ctx, -paddle.width / 2 + 5, -paddle.height / 2 + 8, paddle.width, paddle.height, 8);
    ctx.fill();
    ctx.shadowColor = colorWithAlpha(color, 0.55);
    ctx.shadowBlur = 18;
    roundedRectPath(ctx, direction === -1 ? -34 : 12, -8, 22, 16, 6);
    ctx.fillStyle = colorWithAlpha(color, 0.65);
    ctx.fill();
    const gradient = ctx.createLinearGradient(-paddle.width / 2, 0, paddle.width / 2, 0);
    gradient.addColorStop(0, colorWithAlpha(color, 0.65));
    gradient.addColorStop(0.5, color);
    gradient.addColorStop(1, colorWithAlpha(color, 0.7));
    roundedRectPath(ctx, -paddle.width / 2, -paddle.height / 2, paddle.width, paddle.height, 8);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    for (const y of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(direction === -1 ? -29 : 17, y);
      ctx.lineTo(direction === -1 ? -17 : 29, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawBall(ctx) {
    const ball = this.ball;
    this.trail.render(ctx, '#b9f6ff', 8);
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(3, 6, ball.radius, ball.radius * 0.65, 0, 0, TAU);
    ctx.fill();
    ctx.shadowColor = '#d8fbff';
    ctx.shadowBlur = 18;
    const gradient = ctx.createRadialGradient(-3, -4, 1, 0, 0, ball.radius);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.65, '#e8fdff');
    gradient.addColorStop(1, '#8bd7df');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, ball.radius, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  renderGame(ctx) {
    this.drawTable(ctx);
    this.drawPaddle(ctx, this.paddles[0]);
    this.drawPaddle(ctx, this.paddles[1]);
    this.drawBall(ctx);
    this.effects.render(ctx);
  }

  destroy() {
    this.pointerPlayers.clear();
    super.destroy();
  }
}
