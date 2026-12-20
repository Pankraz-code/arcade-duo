import { BaseGame } from '../core/base-game.js';
import { colorWithAlpha, roundedRectPath } from '../core/canvas.js';
import { TAU } from '../core/math.js';

const COLORS = ['#c8ff5a', '#9486ff'];
const COLS = 24;
const ROWS = 16;
const CELL = 36;
const LEFT = 48;
const TOP = 32;

function sameCell(a, b) {
  return a.x === b.x && a.y === b.y;
}

export class SnakeDuelGame extends BaseGame {
  constructor(options) {
    super({ ...options, width: 960, height: 640, targetScore: options.targetScore ?? 5 });
    this.snakes = [this.createSnake(0), this.createSnake(1)];
    this.pointerSwipes = new Map();
    this.elapsed = 0;
    this.resetRound();
  }

  createSnake(player) {
    return { player, body: [], direction: { x: player === 0 ? 1 : -1, y: 0 }, pending: null };
  }

  resetRound() {
    this.snakes[0].body = [{ x: 5, y: 4 }, { x: 4, y: 4 }, { x: 3, y: 4 }];
    this.snakes[1].body = [{ x: 18, y: 11 }, { x: 19, y: 11 }, { x: 20, y: 11 }];
    this.snakes[0].direction = { x: 1, y: 0 };
    this.snakes[1].direction = { x: -1, y: 0 };
    this.snakes.forEach((snake) => { snake.pending = null; });
    this.food = { x: 12, y: 8 };
    this.accumulator = 0;
    this.stepDuration = 0.14;
    this.pointerSwipes.clear();
  }

  handlePointerDown(pointerId, point) {
    this.pointerSwipes.set(pointerId, { player: point.x < this.width / 2 ? 0 : 1, x: point.x, y: point.y });
  }

  handlePointerMove(pointerId, point) {
    const swipe = this.pointerSwipes.get(pointerId);
    if (!swipe) return;
    const dx = point.x - swipe.x;
    const dy = point.y - swipe.y;
    if (Math.hypot(dx, dy) < 28) return;
    this.setDirection(swipe.player, Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) });
    swipe.x = point.x;
    swipe.y = point.y;
  }

  handlePointerUp(pointerId) {
    this.pointerSwipes.delete(pointerId);
  }

  setDirection(player, direction) {
    if (this.match.state !== 'playing' || !direction.x && !direction.y) return;
    const snake = this.snakes[player];
    if (direction.x === -snake.direction.x && direction.y === -snake.direction.y) return;
    snake.pending = direction;
  }

  readDirections() {
    this.snakes.forEach((snake, player) => {
      const axis = player === 0
        ? this.readAxis('KeyW', 'KeyS', 'KeyA', 'KeyD')
        : this.readAxis('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
      if (axis.magnitude < 0.5) return;
      this.setDirection(player, Math.abs(axis.x) > Math.abs(axis.y) ? { x: Math.sign(axis.x), y: 0 } : { x: 0, y: Math.sign(axis.y) });
    });
  }

  updatePlaying(dt) {
    this.readDirections();
    this.accumulator += dt;
    while (this.accumulator >= this.stepDuration && this.match.state === 'playing') {
      this.accumulator -= this.stepDuration;
      this.stepSnakes();
    }
  }

  stepSnakes() {
    this.snakes.forEach((snake) => {
      if (snake.pending) snake.direction = snake.pending;
      snake.pending = null;
    });
    const heads = this.snakes.map((snake) => ({
      x: snake.body[0].x + snake.direction.x,
      y: snake.body[0].y + snake.direction.y,
    }));
    const eating = heads.map((head) => sameCell(head, this.food));
    const crashes = heads.map((head, player) => {
      if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) return true;
      const snake = this.snakes[player];
      const ownBody = snake.body.slice(0, eating[player] ? snake.body.length : snake.body.length - 1);
      if (ownBody.some((segment) => sameCell(segment, head))) return true;
      return this.snakes[1 - player].body.some((segment) => sameCell(segment, head));
    });
    if (sameCell(heads[0], heads[1])) {
      crashes[0] = true;
      crashes[1] = true;
    }

    if (crashes.some(Boolean)) {
      if (crashes[0] && crashes[1]) {
        this.drawRound('Doppelter Crash · Runde wird wiederholt');
      } else {
        const winner = crashes[0] ? 1 : 0;
        this.awardPoint(winner, `Crash! Punkt für Spieler ${winner + 1}`);
      }
      return;
    }

    this.snakes.forEach((snake, player) => {
      snake.body.unshift(heads[player]);
      if (!eating[player]) snake.body.pop();
    });
    if (eating.some(Boolean)) {
      const player = eating[0] ? 0 : 1;
      const center = this.cellCenter(this.food);
      this.audio.play('hit');
      this.effects.emit(center.x, center.y, { color: COLORS[player], count: 18, speed: 210, life: 0.5, size: 4 });
      this.stepDuration = Math.max(0.075, this.stepDuration - 0.002);
      this.spawnFood();
    }
  }

  spawnFood() {
    const occupied = new Set(this.snakes.flatMap((snake) => snake.body.map((segment) => `${segment.x},${segment.y}`)));
    const available = [];
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        if (!occupied.has(`${x},${y}`)) available.push({ x, y });
      }
    }
    if (available.length === 0) {
      this.drawRound('Gitter voll · Runde wird wiederholt');
      return;
    }
    this.food = available[Math.floor(Math.random() * available.length)];
  }

  cellCenter(cell) {
    return { x: LEFT + cell.x * CELL + CELL / 2, y: TOP + cell.y * CELL + CELL / 2 };
  }

  updateVisuals(dt) {
    this.elapsed += dt;
  }

  renderGame(ctx) {
    ctx.fillStyle = '#080d12';
    ctx.fillRect(0, 0, this.width, this.height);
    roundedRectPath(ctx, LEFT - 10, TOP - 10, COLS * CELL + 20, ROWS * CELL + 20, 18);
    ctx.fillStyle = '#101a1f';
    ctx.fill();
    ctx.strokeStyle = 'rgba(98, 230, 245, 0.2)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= COLS; x += 1) {
      ctx.beginPath(); ctx.moveTo(LEFT + x * CELL, TOP); ctx.lineTo(LEFT + x * CELL, TOP + ROWS * CELL); ctx.stroke();
    }
    for (let y = 0; y <= ROWS; y += 1) {
      ctx.beginPath(); ctx.moveTo(LEFT, TOP + y * CELL); ctx.lineTo(LEFT + COLS * CELL, TOP + y * CELL); ctx.stroke();
    }
    ctx.restore();
    this.drawFood(ctx);
    this.snakes.forEach((snake) => this.drawSnake(ctx, snake));
    this.effects.render(ctx);
  }

  drawFood(ctx) {
    const center = this.cellCenter(this.food);
    const pulse = 1 + Math.sin(this.elapsed * 5) * 0.08;
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = '#ff7b6e';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#ff7b6e';
    ctx.beginPath(); ctx.arc(0, 2, 11, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c8ff5a';
    ctx.beginPath(); ctx.ellipse(6, -10, 7, 3, -0.5, 0, TAU); ctx.fill();
    ctx.restore();
  }

  drawSnake(ctx, snake) {
    const color = COLORS[snake.player];
    for (let index = snake.body.length - 1; index >= 0; index -= 1) {
      const segment = snake.body[index];
      const center = this.cellCenter(segment);
      const alpha = 0.45 + (1 - index / snake.body.length) * 0.55;
      roundedRectPath(ctx, center.x - CELL * 0.38, center.y - CELL * 0.38, CELL * 0.76, CELL * 0.76, 9);
      ctx.fillStyle = colorWithAlpha(color, alpha);
      ctx.fill();
      if (index === 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    const head = this.cellCenter(snake.body[0]);
    const direction = snake.direction;
    const perpendicular = { x: -direction.y, y: direction.x };
    ctx.fillStyle = '#101510';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(head.x + direction.x * 7 + perpendicular.x * side * 7, head.y + direction.y * 7 + perpendicular.y * side * 7, 3, 0, TAU);
      ctx.fill();
    }
  }

  destroy() {
    this.pointerSwipes.clear();
    super.destroy();
  }
}
