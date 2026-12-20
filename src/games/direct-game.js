import { BaseGame } from '../core/base-game.js';
import { clamp, damp } from '../core/math.js';

export class DirectGame extends BaseGame {
  constructor(options) {
    super(options);
    this.pointerPlayers = new Map();
    this.pointerTargets = [null, null];
    this.pointerSamples = [null, null];
  }

  resetPointers() {
    this.pointerPlayers.clear();
    this.pointerTargets = [null, null];
    this.pointerSamples = [null, null];
  }

  getPointerBody() {
    return null;
  }

  constrainPointerBody() {}

  playerForPoint(point) {
    return point.x < this.width / 2 ? 0 : 1;
  }

  handlePointerDown(pointerId, point, event) {
    const player = this.playerForPoint(point);
    this.pointerPlayers.set(pointerId, player);
    this.movePointer(player, point, event);
  }

  handlePointerMove(pointerId, point, event) {
    const player = this.pointerPlayers.get(pointerId);
    if (player !== undefined) this.movePointer(player, point, event);
  }

  handlePointerUp(pointerId) {
    const player = this.pointerPlayers.get(pointerId);
    this.pointerPlayers.delete(pointerId);
    if (player === undefined) return;
    if (![...this.pointerPlayers.values()].includes(player)) {
      this.pointerTargets[player] = null;
      this.pointerSamples[player] = null;
      this.onPointerRelease(player);
    }
  }

  onPointerRelease(player) {
    const body = this.getPointerBody(player);
    if (!body) return;
    body.vx = 0;
    body.vy = 0;
  }

  movePointer(player, point, event) {
    const body = this.getPointerBody(player);
    if (!body) return;
    const previous = this.pointerSamples[player];
    const timestamp = event?.timeStamp ?? performance.now();
    body.x = point.x;
    body.y = point.y;
    this.constrainPointerBody(body, player);
    if (previous) {
      const elapsed = clamp((timestamp - previous.time) / 1000, 1 / 240, 0.05);
      body.vx = clamp((body.x - previous.x) / elapsed, -1400, 1400);
      body.vy = clamp((body.y - previous.y) / elapsed, -1400, 1400);
    } else {
      body.vx = 0;
      body.vy = 0;
    }
    this.pointerTargets[player] = { x: body.x, y: body.y };
    this.pointerSamples[player] = { x: body.x, y: body.y, time: timestamp };
  }

  updateDirectBody(body, player, dt, axis, speed = 590) {
    if (axis.magnitude === 0 && this.pointerTargets[player]) {
      const target = this.pointerTargets[player];
      body.x = target.x;
      body.y = target.y;
      body.vx = damp(body.vx, 0, 38, dt);
      body.vy = damp(body.vy, 0, 38, dt);
      this.constrainPointerBody(body, player);
      return;
    }
    if (axis.magnitude > 0) {
      this.pointerTargets[player] = null;
      this.pointerSamples[player] = null;
    }
    body.vx = damp(body.vx, axis.x * speed, 20, dt);
    body.vy = damp(body.vy, axis.y * speed, 20, dt);
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    this.constrainPointerBody(body, player);
  }

  destroy() {
    this.pointerPlayers.clear();
    super.destroy();
  }
}
