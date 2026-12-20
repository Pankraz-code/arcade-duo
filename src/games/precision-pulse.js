import { BaseGame } from '../core/base-game.js';
import { colorWithAlpha, drawLabel, roundedRectPath } from '../core/canvas.js';
import { clamp, randomRange, TAU } from '../core/math.js';

const COLORS = ['#c8ff5a', '#9486ff'];
const BAR = { x: 150, y: 290, width: 700, height: 42 };

export class PrecisionPulseGame extends BaseGame {
  constructor(options) {
    super({ ...options, width: 1000, height: 620, targetScore: options.targetScore ?? 5 });
    this.elapsed = 0;
    this.resetRound();
  }

  resetRound() {
    this.targetCenter = randomRange(0.25, 0.75);
    this.targetWidth = 0.12;
    this.markerPosition = 0;
    this.actionClock = 0;
    this.speed = randomRange(0.65, 1.05);
    this.presses = [null, null];
    this.winner = null;
    this.resultText = '';
  }

  consumeAction(player) {
    return player === 0
      ? this.input.consume('KeyF', 'Space')
      : this.input.consume('Enter', 'NumpadEnter');
  }

  handlePointerDown(pointerId, point) {
    this.onAction(point.x < this.width / 2 ? 0 : 1);
  }

  updatePlaying(dt) {
    this.actionClock += dt;
    this.markerPosition = (Math.sin(this.actionClock * TAU * this.speed - Math.PI / 2) + 1) / 2;
    for (const player of [0, 1]) {
      if (this.consumeAction(player)) this.onAction(player);
      if (this.match.state !== 'playing') return;
    }
    if (this.actionClock > 4) this.finishRound();
  }

  onAction(player) {
    if (this.match.state !== 'playing' || this.presses[player]) return;
    const accuracy = Math.abs(this.markerPosition - this.targetCenter);
    this.presses[player] = { accuracy, value: this.markerPosition };
    this.audio.play('click');
    this.effects.emit(BAR.x + this.markerPosition * BAR.width, BAR.y + BAR.height / 2, {
      color: COLORS[player], count: 14, speed: 180, life: 0.45, size: 4,
    });
    if (this.presses.every(Boolean)) this.finishRound();
  }

  finishRound() {
    if (this.match.state !== 'playing') return;
    if (this.presses.every((press) => press === null)) {
      this.resultText = 'Keine Eingabe';
      this.drawRound('Keine Eingabe · Runde wird wiederholt');
      return;
    }
    const accuracies = this.presses.map((press) => press ? press.accuracy : Number.POSITIVE_INFINITY);
    if (Math.abs(accuracies[0] - accuracies[1]) < 0.000001) {
      this.resultText = 'Exakt gleich';
      this.drawRound('Exakt gleich · Runde wird wiederholt');
      return;
    }
    this.winner = accuracies[0] < accuracies[1] ? 0 : 1;
    const accuracy = accuracies[this.winner];
    const score = Math.round(clamp(1 - accuracy / 0.5, 0, 1) * 100);
    this.resultText = `${score}% Treffergenauigkeit`;
    this.awardPoint(this.winner, this.resultText);
  }

  updateVisuals(dt) {
    this.elapsed += dt;
  }

  renderGame(ctx) {
    const background = ctx.createRadialGradient(500, 310, 30, 500, 310, 650);
    background.addColorStop(0, '#17202a');
    background.addColorStop(1, '#080b10');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);
    drawLabel(ctx, 'PRECISION PULSE', 500, 82, { color: '#eef4ea', size: 38, family: 'Arial Black, sans-serif', weight: 900 });
    drawLabel(ctx, 'STOPPE IN DER MITTE', 500, 125, { color: 'rgba(255, 255, 255, 0.35)', size: 11 });
    if (this.resultText) drawLabel(ctx, this.resultText, 500, 195, { color: this.winner === null ? '#ff7b6e' : COLORS[this.winner], size: 24 });

    roundedRectPath(ctx, BAR.x, BAR.y, BAR.width, BAR.height, 12);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.055)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const zoneX = BAR.x + (this.targetCenter - this.targetWidth / 2) * BAR.width;
    roundedRectPath(ctx, zoneX, BAR.y, this.targetWidth * BAR.width, BAR.height, 10);
    ctx.fillStyle = 'rgba(200, 255, 90, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(200, 255, 90, 0.65)';
    ctx.stroke();
    const centerX = BAR.x + this.targetCenter * BAR.width;
    ctx.strokeStyle = '#c8ff5a';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(centerX, BAR.y - 12); ctx.lineTo(centerX, BAR.y + BAR.height + 12); ctx.stroke();

    const markerX = BAR.x + this.markerPosition * BAR.width;
    ctx.save();
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(markerX, BAR.y - 28); ctx.lineTo(markerX, BAR.y + BAR.height + 28); ctx.stroke();
    ctx.restore();

    this.presses.forEach((press, player) => {
      const x = player === 0 ? 300 : 700;
      const color = COLORS[player];
      roundedRectPath(ctx, x - 150, 425, 300, 82, 14);
      ctx.fillStyle = colorWithAlpha(color, press ? 0.12 : 0.035);
      ctx.fill();
      ctx.strokeStyle = colorWithAlpha(color, press ? 0.55 : 0.16);
      ctx.lineWidth = 2;
      ctx.stroke();
      drawLabel(ctx, `SPIELER ${player + 1}`, x, 450, { color, size: 10 });
      const value = press ? `${Math.round(clamp(1 - press.accuracy / 0.5, 0, 1) * 100)}%` : 'BEREIT';
      drawLabel(ctx, value, x, 480, { color: press ? '#ffffff' : 'rgba(255, 255, 255, 0.3)', size: 22, family: 'monospace', weight: 700 });
      if (press) {
        const pressX = BAR.x + press.value * BAR.width;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(pressX, BAR.y + BAR.height + 34 + player * 12);
        ctx.lineTo(pressX - 8, BAR.y + BAR.height + 20 + player * 12);
        ctx.lineTo(pressX + 8, BAR.y + BAR.height + 20 + player * 12);
        ctx.closePath();
        ctx.fill();
      }
    });
    drawLabel(ctx, 'F / SPACE  ·  ENTER  ·  ODER EIGENE HÄLFTE TIPPEN', 500, 560, { color: 'rgba(255, 255, 255, 0.3)', size: 10 });
    this.effects.render(ctx);
  }
}
