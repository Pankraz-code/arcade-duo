import { BaseGame } from '../core/base-game.js';
import { colorWithAlpha, drawLabel, roundedRectPath } from '../core/canvas.js';
import { Trail } from '../core/effects.js';
import { clamp, damp, normalize, randomRange, TAU } from '../core/math.js';
import { limitSpeed, resolveCirclePair } from '../core/physics.js';

const COLORS = ['#c8ff5a', '#9486ff'];
const ARENA = { x: 500, y: 325, radius: 250 };

export class RingRushGame extends BaseGame {
  constructor(options) {
    super({ ...options, width: 1000, height: 650, targetScore: options.targetScore ?? 5 });
    this.colors = COLORS;
    this.arena = { ...ARENA };
    this.players = [this.createPlayer(0), this.createPlayer(1)];
    this.elapsed = 0;
    this.roundTime = 0;
    this.lastHitSound = -1;
    this.ringFlash = 0;
    this.ringFlashColor = '#ffffff';
    this.resetRound();
  }

  createPlayer(player) {
    return {
      x: ARENA.x + (player === 0 ? -115 : 115),
      y: ARENA.y,
      vx: 0,
      vy: 0,
      radius: 34,
      invMass: 1,
      player,
      facingX: player === 0 ? 1 : -1,
      facingY: 0,
      dashCooldown: 0,
      dashTime: 0,
      touchActive: false,
      trail: new Trail(11),
    };
  }

  resetRound() {
    this.arena.radius = ARENA.radius;
    this.roundTime = 0;
    this.ringFlash = 0;
    this.players.forEach((player, index) => {
      player.x = ARENA.x + (index === 0 ? -115 : 115);
      player.y = ARENA.y;
      player.vx = 0;
      player.vy = 0;
      player.facingX = index === 0 ? 1 : -1;
      player.facingY = 0;
      player.dashCooldown = 0;
      player.dashTime = 0;
      player.touchActive = false;
      player.trail.clear();
    });
    this.touchDash = [false, false];
  }

  updatePlaying(dt) {
    this.roundTime += dt;
    const shrinkProgress = clamp((this.roundTime - 10) / 8, 0, 1);
    this.arena.radius = ARENA.radius - shrinkProgress * 72;

    for (const player of this.players) {
      this.movePlayer(player, dt);
    }

    const [first, second] = this.players;
    const collision = resolveCirclePair(first, second, 1.12);
    if (collision.hit) {
      if (first.dashTime > 0 && second.dashTime <= 0) {
        second.vx += collision.normal.x * 155;
        second.vy += collision.normal.y * 155;
      }
      if (second.dashTime > 0 && first.dashTime <= 0) {
        first.vx -= collision.normal.x * 155;
        first.vy -= collision.normal.y * 155;
      }
      limitSpeed(first, 900);
      limitSpeed(second, 900);
      if (collision.impact > 32) this.onPlayerHit(collision);
    }

    const firstDistance = Math.hypot(first.x - this.arena.x, first.y - this.arena.y);
    const secondDistance = Math.hypot(second.x - this.arena.x, second.y - this.arena.y);
    const firstOut = firstDistance > this.arena.radius + 10;
    const secondOut = secondDistance > this.arena.radius + 10;

    if (firstOut && secondOut) {
      this.drawRound('Doppelter Rauswurf · Runde wird wiederholt');
    } else if (firstOut) {
      this.onRingOut(1, first);
    } else if (secondOut) {
      this.onRingOut(0, second);
    }
  }

  movePlayer(player, dt) {
    const keyboard = player.player === 0
      ? this.readAxis('KeyW', 'KeyS', 'KeyA', 'KeyD')
      : this.readAxis('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
    const touch = this.touchAxes[player.player];
    const touchActive = Math.hypot(touch.x, touch.y) > 0.05;
    const combined = normalize(keyboard.x + touch.x, keyboard.y + touch.y);
    const strength = Math.min(1, combined.magnitude);
    const axis = { x: combined.x * strength, y: combined.y * strength };

    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.dashTime = Math.max(0, player.dashTime - dt);

    if (strength > 0.12) {
      const response = touchActive ? 60 : 18;
      player.facingX = damp(player.facingX, combined.x, response, dt);
      player.facingY = damp(player.facingY, combined.y, response, dt);
      const facing = normalize(player.facingX, player.facingY);
      player.facingX = facing.x;
      player.facingY = facing.y;
    }

    const dashPressed = player.player === 0
      ? this.input.consume('KeyF', 'Space')
      : this.input.consume('Enter', 'NumpadEnter', 'Slash');
    if (dashPressed || this.consumeTouchDash(player.player)) {
      this.tryDash(player, axis, strength);
    }

    const directTouch = touchActive && keyboard.magnitude === 0 && player.dashTime <= 0;
    if (directTouch) {
      player.vx = damp(player.vx, axis.x * 345, 120, dt);
      player.vy = damp(player.vy, axis.y * 345, 120, dt);
    } else {
      const acceleration = player.dashTime > 0 ? 620 : 1380;
      player.vx += axis.x * acceleration * dt;
      player.vy += axis.y * acceleration * dt;
      const friction = Math.exp(-(strength > 0.05 ? 2.5 : 5.4) * dt);
      player.vx *= friction;
      player.vy *= friction;
    }
    if (!touchActive && player.touchActive && keyboard.magnitude === 0 && player.dashTime <= 0) {
      player.vx = 0;
      player.vy = 0;
    }
    player.touchActive = touchActive;
    limitSpeed(player, player.dashTime > 0 ? 800 : 345);
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.trail.push(player.x, player.y);
  }

  tryDash(player, axis, strength) {
    if (player.dashCooldown > 0 || this.match.state !== 'playing') return;
    const direction = strength > 0.12
      ? normalize(axis.x, axis.y)
      : normalize(player.facingX, player.facingY);
    player.vx += direction.x * 510;
    player.vy += direction.y * 510;
    player.facingX = direction.x;
    player.facingY = direction.y;
    player.dashTime = 0.22;
    player.dashCooldown = 1.2;
    limitSpeed(player, 820);
    this.audio.play('dash');
    this.effects.emit(player.x - direction.x * 28, player.y - direction.y * 28, {
      color: COLORS[player.player],
      count: 18,
      speed: 280,
      life: 0.45,
      size: 5,
      angle: Math.atan2(-direction.y, -direction.x),
      spread: Math.PI * 0.55,
    });
    this.effects.shockwave(player.x, player.y, { color: COLORS[player.player], radius: 72, life: 0.3, width: 3 });
    this.addShake(4);
  }

  onPlayerHit(collision) {
    if (this.elapsed - this.lastHitSound > 0.07) {
      this.audio.play('hit');
      this.lastHitSound = this.elapsed;
    }
    const strength = clamp(collision.impact / 650, 0.25, 1);
    const color = strength > 0.75 ? '#ffffff' : '#b7aaff';
    this.effects.emit(collision.x, collision.y, { color, count: Math.round(10 + strength * 18), speed: 220 + strength * 260, life: 0.55, size: 5 });
    this.effects.shockwave(collision.x, collision.y, { color, radius: 75 + strength * 55, life: 0.35, width: 4 });
    this.addShake(5 + strength * 9);
  }

  onRingOut(winner, loser) {
    const color = COLORS[winner];
    this.ringFlash = 1;
    this.ringFlashColor = color;
    this.effects.emit(loser.x, loser.y, { color, count: 36, speed: 410, life: 0.9, size: 5 });
    this.effects.shockwave(loser.x, loser.y, { color, radius: 180, life: 0.55, width: 5 });
    this.awardPoint(winner, `Rauswurf! Punkt für Spieler ${winner + 1}`);
  }

  updateVisuals(dt) {
    this.elapsed += dt;
    this.ringFlash = Math.max(0, this.ringFlash - dt * 1.5);
  }

  drawArena(ctx) {
    const background = ctx.createRadialGradient(500, 325, 40, 500, 325, 650);
    background.addColorStop(0, '#191426');
    background.addColorStop(1, '#080b10');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.strokeStyle = 'rgba(148, 134, 255, 0.035)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= this.width; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y <= this.height; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 45;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#0d0b15';
    ctx.beginPath();
    ctx.arc(this.arena.x, this.arena.y, this.arena.radius + 24, 0, TAU);
    ctx.fill();
    ctx.restore();

    const floor = ctx.createRadialGradient(440, 260, 20, this.arena.x, this.arena.y, this.arena.radius);
    floor.addColorStop(0, '#211b35');
    floor.addColorStop(0.65, '#141222');
    floor.addColorStop(1, '#0d1120');
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.arc(this.arena.x, this.arena.y, this.arena.radius, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.arena.x, this.arena.y, this.arena.radius, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = 'rgba(148, 134, 255, 0.055)';
    ctx.lineWidth = 1;
    for (let x = 250; x <= 750; x += 42) {
      ctx.beginPath();
      ctx.moveTo(x, 50);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 75; y <= 575; y += 42) {
      ctx.beginPath();
      ctx.moveTo(220, y);
      ctx.lineTo(780, y);
      ctx.stroke();
    }
    for (let index = 0; index < 12; index += 1) {
      const angle = index / 12 * TAU;
      ctx.beginPath();
      ctx.moveTo(this.arena.x, this.arena.y);
      ctx.lineTo(this.arena.x + Math.cos(angle) * this.arena.radius, this.arena.y + Math.sin(angle) * this.arena.radius);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.setLineDash([5, 10]);
    ctx.strokeStyle = 'rgba(148, 134, 255, 0.13)';
    ctx.lineWidth = 1.5;
    for (const ratio of [0.33, 0.66]) {
      ctx.beginPath();
      ctx.arc(this.arena.x, this.arena.y, this.arena.radius * ratio, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    const ringGradient = ctx.createLinearGradient(this.arena.x - this.arena.radius, 0, this.arena.x + this.arena.radius, 0);
    ringGradient.addColorStop(0, '#c8ff5a');
    ringGradient.addColorStop(0.48, '#697cbd');
    ringGradient.addColorStop(1, '#9486ff');
    ctx.save();
    ctx.shadowColor = this.ringFlash > 0 ? this.ringFlashColor : '#9486ff';
    ctx.shadowBlur = 18 + this.ringFlash * 35;
    ctx.strokeStyle = ringGradient;
    ctx.lineWidth = 5 + this.ringFlash * 3;
    ctx.beginPath();
    ctx.arc(this.arena.x, this.arena.y, this.arena.radius, 0, TAU);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.lineWidth = 2;
    for (let index = 0; index < 32; index += 1) {
      const angle = index / 32 * TAU;
      ctx.strokeStyle = index % 2 === 0 ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.arc(this.arena.x, this.arena.y, this.arena.radius + 10, angle, angle + 0.055);
      ctx.stroke();
    }
    ctx.restore();

    drawLabel(ctx, 'RING', this.arena.x, this.arena.y - 18, { color: 'rgba(255, 255, 255, 0.045)', size: 42, family: 'Arial Black, sans-serif', weight: 900 });
    drawLabel(ctx, 'RUSH', this.arena.x, this.arena.y + 24, { color: 'rgba(255, 255, 255, 0.035)', size: 42, family: 'Arial Black, sans-serif', weight: 900 });

    if (this.roundTime > 8 && this.match.state === 'playing') {
      const warningAlpha = 0.45 + Math.sin(this.elapsed * 7) * 0.25;
      drawLabel(ctx, this.roundTime < 10 ? 'RING VERENGT SICH GLEICH' : 'RING VERENGT SICH', this.arena.x, 42, { color: `rgba(255, 123, 110, ${warningAlpha})`, size: 12 });
    }
  }

  drawDirectionArrow(ctx, player, color) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(Math.atan2(player.facingY, player.facingX));
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = colorWithAlpha(color, 0.62);
    ctx.fillStyle = colorWithAlpha(color, 0.8);
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.lineTo(112, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(136, 0);
    ctx.lineTo(104, -23);
    ctx.lineTo(104, 23);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawPlayer(ctx, player) {
    const color = COLORS[player.player];
    this.drawDirectionArrow(ctx, player, color);
    const speed = Math.hypot(player.vx, player.vy);
    player.trail.render(ctx, color, 18);

    if (speed > 80) {
      const direction = normalize(player.vx, player.vy);
      ctx.save();
      ctx.strokeStyle = colorWithAlpha(color, Math.min(0.35, speed / 1600));
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const offset of [-14, 14]) {
        ctx.beginPath();
        ctx.moveTo(player.x - direction.x * 45 - direction.y * offset, player.y - direction.y * 45 + direction.x * offset);
        ctx.lineTo(player.x - direction.x * (65 + speed * 0.025) - direction.y * offset, player.y - direction.y * (65 + speed * 0.025) + direction.x * offset);
        ctx.stroke();
      }
      ctx.restore();
    }

    const cooldownProgress = 1 - player.dashCooldown / 1.2;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 46, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = colorWithAlpha(color, player.dashCooldown === 0 ? 0.9 : 0.45);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(player.x, player.y, 46, -Math.PI / 2, -Math.PI / 2 + TAU * cooldownProgress);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(Math.atan2(player.facingY, player.facingX));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    roundedRectPath(ctx, -27, -25 + 9, 60, 60, 17);
    ctx.fill();

    if (player.dashTime > 0) {
      const flame = ctx.createLinearGradient(-65, 0, -25, 0);
      flame.addColorStop(0, colorWithAlpha(color, 0));
      flame.addColorStop(1, colorWithAlpha(color, 0.85));
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-28, -17);
      ctx.lineTo(-65 - randomRange(0, 15), 0);
      ctx.lineTo(-28, 17);
      ctx.closePath();
      ctx.fill();
    }

    ctx.shadowColor = colorWithAlpha(color, 0.5);
    ctx.shadowBlur = 22;
    const bodyGradient = ctx.createLinearGradient(-30, -30, 30, 30);
    bodyGradient.addColorStop(0, player.player === 0 ? '#efffd0' : '#e5e0ff');
    bodyGradient.addColorStop(0.25, color);
    bodyGradient.addColorStop(1, player.player === 0 ? '#5c7428' : '#493d7d');
    roundedRectPath(ctx, -31, -31, 62, 62, 17);
    ctx.fillStyle = bodyGradient;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#11151a';
    roundedRectPath(ctx, 5, -19, 17, 38, 8);
    ctx.fill();
    ctx.fillStyle = '#f5fff2';
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 8;
    for (const y of [-10, 10]) {
      ctx.beginPath();
      ctx.arc(15, y, 3.5, 0, TAU);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (const y of [-20, 20]) {
      roundedRectPath(ctx, -20, y - 3, 18, 6, 3);
      ctx.fill();
    }
    ctx.restore();

    drawLabel(ctx, `P${player.player + 1}`, player.x, player.y + 62, { color: colorWithAlpha(color, 0.85), size: 10 });
    if (player.dashCooldown === 0 && this.match.state === 'playing') {
      drawLabel(ctx, 'DASH BEREIT', player.x, player.y - 59, { color: colorWithAlpha(color, 0.55), size: 7 });
    }
  }

  renderGame(ctx) {
    this.drawArena(ctx);
    this.drawPlayer(ctx, this.players[0]);
    this.drawPlayer(ctx, this.players[1]);
    this.effects.render(ctx);
  }
}
