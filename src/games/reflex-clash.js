import { BaseGame } from '../core/base-game.js';
import { colorWithAlpha, drawLabel } from '../core/canvas.js';
import { randomRange, TAU } from '../core/math.js';

const COLORS = ['#c8ff5a', '#9486ff'];

export class ReflexClashGame extends BaseGame {
  constructor(options) {
    super({ ...options, width: 1000, height: 620, targetScore: options.targetScore ?? 5 });
    this.elapsed = 0;
    this.resetRound();
  }

  resetRound() {
    this.phase = 'waiting';
    this.timer = randomRange(1.4, 3.8);
    this.reactionClock = 0;
    this.winner = null;
    this.falseStart = null;
    this.lastMessage = '';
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
    if (this.phase === 'waiting') {
      this.timer -= dt;
      if (this.timer <= 0) {
        this.phase = 'ready';
        this.reactionClock = 0;
        this.audio.play('go');
      }
    }

    if (this.phase === 'waiting') {
      for (const player of [0, 1]) {
        if (this.consumeAction(player)) {
          this.onAction(player);
          return;
        }
      }
    } else if (this.phase === 'ready') {
      this.reactionClock += dt;
      for (const player of [0, 1]) {
        if (this.consumeAction(player)) {
          this.onAction(player);
          return;
        }
      }
      if (this.reactionClock > 2) {
        this.phase = 'finished';
        this.drawRound('Zu langsam · Runde wird wiederholt');
      }
    }
  }

  onAction(player) {
    if (this.match.state !== 'playing') return;
    if (this.phase === 'waiting') {
      this.falseStart = player;
      this.phase = 'finished';
      this.lastMessage = 'Zu früh!';
      this.awardPoint(1 - player, `Fehlstart von Spieler ${player + 1}`);
    } else if (this.phase === 'ready' && this.winner === null) {
      this.winner = player;
      this.phase = 'finished';
      const milliseconds = Math.round(this.reactionClock * 1000);
      this.lastMessage = `${milliseconds} ms`;
      this.effects.emit(player === 0 ? 250 : 750, 310, { color: COLORS[player], count: 28, speed: 330, life: 0.7, size: 5 });
      this.awardPoint(player, `Reaktion: ${milliseconds} ms`);
    }
  }

  updateVisuals(dt) {
    this.elapsed += dt;
  }

  renderGame(ctx) {
    const left = ctx.createLinearGradient(0, 0, 500, 0);
    left.addColorStop(0, '#1b2512');
    left.addColorStop(1, '#10150e');
    const right = ctx.createLinearGradient(500, 0, 1000, 0);
    right.addColorStop(0, '#11101d');
    right.addColorStop(1, '#1d1833');
    ctx.fillStyle = left;
    ctx.fillRect(0, 0, 500, this.height);
    ctx.fillStyle = right;
    ctx.fillRect(500, 0, 500, this.height);
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 12]);
    ctx.beginPath(); ctx.moveTo(500, 0); ctx.lineTo(500, this.height); ctx.stroke();
    ctx.restore();

    for (const player of [0, 1]) {
      const x = player === 0 ? 250 : 750;
      const active = this.phase === 'ready' || this.winner === player || this.falseStart === player;
      ctx.save();
      ctx.strokeStyle = colorWithAlpha(COLORS[player], active ? 0.65 : 0.16);
      ctx.lineWidth = active ? 5 : 2;
      ctx.shadowColor = COLORS[player];
      ctx.shadowBlur = active ? 25 : 0;
      ctx.beginPath(); ctx.arc(x, 310, 150 + (this.phase === 'ready' ? Math.sin(this.elapsed * 8) * 8 : 0), 0, TAU); ctx.stroke();
      ctx.restore();
      drawLabel(ctx, `P${player + 1}`, x, 455, { color: COLORS[player], size: 22, family: 'Arial Black, sans-serif', weight: 900 });
      drawLabel(ctx, player === 0 ? 'F / SPACE' : 'ENTER', x, 490, { color: 'rgba(255, 255, 255, 0.35)', size: 11 });
      drawLabel(ctx, 'ODER EIGENE HÄLFTE TIPPEN', x, 530, { color: 'rgba(255, 255, 255, 0.22)', size: 8 });
    }

    if (this.phase === 'waiting') {
      drawLabel(ctx, 'WARTEN …', 500, 285, { color: '#d7ded3', size: 62, family: 'Arial Black, sans-serif', weight: 900 });
      drawLabel(ctx, 'NICHT ZU FRÜH!', 500, 350, { color: 'rgba(255, 255, 255, 0.35)', size: 12 });
    } else if (this.phase === 'ready') {
      ctx.save();
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 35;
      drawLabel(ctx, 'JETZT!', 500, 310, { color: '#ffffff', size: 112, family: 'Arial Black, sans-serif', weight: 900 });
      ctx.restore();
    } else if (this.falseStart !== null) {
      drawLabel(ctx, 'FEHLSTART', 500, 285, { color: '#ff7b6e', size: 64, family: 'Arial Black, sans-serif', weight: 900 });
      drawLabel(ctx, this.lastMessage, 500, 350, { color: '#ffffff', size: 20 });
    } else if (this.winner === null) {
      drawLabel(ctx, 'ZU LANGSAM', 500, 285, { color: '#ff7b6e', size: 58, family: 'Arial Black, sans-serif', weight: 900 });
      drawLabel(ctx, 'Runde wird wiederholt', 500, 350, { color: '#ffffff', size: 18 });
    } else {
      drawLabel(ctx, `P${this.winner + 1} GEWINNT`, 500, 280, { color: COLORS[this.winner], size: 54, family: 'Arial Black, sans-serif', weight: 900 });
      drawLabel(ctx, this.lastMessage, 500, 350, { color: '#ffffff', size: 28, family: 'monospace', weight: 700 });
    }
    this.effects.render(ctx);
  }
}
