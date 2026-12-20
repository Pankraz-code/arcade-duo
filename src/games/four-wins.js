import { BaseGame } from '../core/base-game.js';
import { colorWithAlpha, drawLabel, roundedRectPath } from '../core/canvas.js';
import { clamp, TAU } from '../core/math.js';

const COLORS = ['#c8ff5a', '#9486ff'];
const COLS = 7;
const ROWS = 6;
const CELL = 88;
const LEFT = 192;
const TOP = 110;

export class FourWinsGame extends BaseGame {
  constructor(options) {
    super({ ...options, width: 1000, height: 700, targetScore: options.targetScore ?? 3 });
    this.resetRound();
  }

  resetRound() {
    this.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    this.currentPlayer = (this.match.round - 1) % 2;
    this.hoverColumns = [3, 3];
    this.winnerLine = [];
    this.moves = 0;
  }

  handlePointerDown(pointerId, point) {
    const column = Math.floor((point.x - LEFT) / CELL);
    if (column < 0 || column >= COLS || point.y < TOP - 35 || point.y > TOP + ROWS * CELL + 25) return;
    this.hoverColumns[this.currentPlayer] = column;
    this.dropDisc(this.currentPlayer, column);
  }

  updatePlaying() {
    if (this.currentPlayer === 0) {
      if (this.input.consume('KeyA')) this.moveHover(0, -1);
      if (this.input.consume('KeyD')) this.moveHover(0, 1);
      if (this.input.consume('KeyF', 'Space')) this.dropDisc(0, this.hoverColumns[0]);
    } else {
      if (this.input.consume('ArrowLeft')) this.moveHover(1, -1);
      if (this.input.consume('ArrowRight')) this.moveHover(1, 1);
      if (this.input.consume('Enter', 'NumpadEnter')) this.dropDisc(1, this.hoverColumns[1]);
    }
  }

  moveHover(player, direction) {
    if (this.match.state !== 'playing') return;
    this.hoverColumns[player] = clamp(this.hoverColumns[player] + direction, 0, COLS - 1);
    this.audio.play('click');
  }

  dropDisc(player, column) {
    if (this.match.state !== 'playing') return;
    let row = ROWS - 1;
    while (row >= 0 && this.board[row][column] !== null) row -= 1;
    if (row < 0) {
      this.audio.play('wall');
      return;
    }
    this.board[row][column] = player;
    this.moves += 1;
    const center = this.cellCenter(row, column);
    this.audio.play('paddle');
    this.effects.emit(center.x, center.y, { color: COLORS[player], count: 12, speed: 160, life: 0.4, size: 4 });
    const line = this.checkWin(row, column, player);
    if (line.length >= 4) {
      this.winnerLine = line;
      this.awardPoint(player, `Vier in einer Reihe! Punkt für Spieler ${player + 1}`);
      return;
    }
    if (this.moves === COLS * ROWS) {
      this.drawRound('Brett voll · Unentschieden');
      return;
    }
    this.currentPlayer = 1 - this.currentPlayer;
  }

  checkWin(row, column, player) {
    const directions = [{ row: 0, column: 1 }, { row: 1, column: 0 }, { row: 1, column: 1 }, { row: 1, column: -1 }];
    for (const direction of directions) {
      const line = [{ row, column }];
      for (const sign of [-1, 1]) {
        let currentRow = row + direction.row * sign;
        let currentColumn = column + direction.column * sign;
        while (currentRow >= 0 && currentRow < ROWS && currentColumn >= 0 && currentColumn < COLS && this.board[currentRow][currentColumn] === player) {
          line.push({ row: currentRow, column: currentColumn });
          currentRow += direction.row * sign;
          currentColumn += direction.column * sign;
        }
      }
      if (line.length >= 4) {
        line.sort((a, b) => direction.row !== 0
          ? (a.row - b.row) * direction.row
          : (a.column - b.column) * direction.column);
        return line;
      }
    }
    return [];
  }

  cellCenter(row, column) {
    return { x: LEFT + column * CELL + CELL / 2, y: TOP + row * CELL + CELL / 2 };
  }

  renderGame(ctx) {
    const background = ctx.createRadialGradient(500, 350, 30, 500, 350, 650);
    background.addColorStop(0, '#14232d');
    background.addColorStop(1, '#080b10');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);
    drawLabel(ctx, 'VIER GEWINNT', 500, 42, { color: '#eef4ea', size: 30, family: 'Arial Black, sans-serif', weight: 900 });
    roundedRectPath(ctx, LEFT - 14, TOP - 14, COLS * CELL + 28, ROWS * CELL + 28, 24);
    ctx.fillStyle = '#142b3a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(98, 230, 245, 0.35)';
    ctx.lineWidth = 3;
    ctx.stroke();

    for (let row = 0; row < ROWS; row += 1) {
      for (let column = 0; column < COLS; column += 1) {
        const center = this.cellCenter(row, column);
        const player = this.board[row][column];
        if (player === null) {
          ctx.fillStyle = '#080d12';
          ctx.beginPath(); ctx.arc(center.x, center.y, 31, 0, TAU); ctx.fill();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          const winning = this.winnerLine.some((cell) => cell.row === row && cell.column === column);
          this.drawDisc(ctx, center.x, center.y, player, 1, winning);
        }
      }
    }

    if (this.match.state === 'playing') {
      const column = this.hoverColumns[this.currentPlayer];
      const x = LEFT + column * CELL + CELL / 2;
      this.drawDisc(ctx, x, 72, this.currentPlayer, 0.65, false);
      ctx.fillStyle = COLORS[this.currentPlayer];
      ctx.beginPath(); ctx.moveTo(x, 94); ctx.lineTo(x - 9, 82); ctx.lineTo(x + 9, 82); ctx.closePath(); ctx.fill();
      drawLabel(ctx, `SPIELER ${this.currentPlayer + 1} IST AM ZUG`, 500, 678, { color: COLORS[this.currentPlayer], size: 12 });
    } else if (this.winnerLine.length > 0) {
      ctx.save();
      ctx.strokeStyle = '#ffffff';
      ctx.shadowColor = COLORS[this.match.winner];
      ctx.shadowBlur = 20;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      this.winnerLine.forEach((cell, index) => {
        const center = this.cellCenter(cell.row, cell.column);
        if (index === 0) ctx.moveTo(center.x, center.y);
        else ctx.lineTo(center.x, center.y);
      });
      ctx.stroke();
      ctx.restore();
    }
    this.effects.render(ctx);
  }

  drawDisc(ctx, x, y, player, alpha = 1, winning = false) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = winning ? '#ffffff' : COLORS[player];
    ctx.shadowBlur = winning ? 28 : 14;
    const gradient = ctx.createRadialGradient(x - 10, y - 12, 3, x, y, 32);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.25, COLORS[player]);
    gradient.addColorStop(1, player === 0 ? '#4f651f' : '#41366f');
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.arc(x, y, 31, 0, TAU); ctx.fill();
    ctx.strokeStyle = colorWithAlpha('#ffffff', 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}
