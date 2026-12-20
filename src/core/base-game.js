import { Match } from './match.js';
import { ParticleSystem } from './effects.js';

export class BaseGame {
  constructor({ canvas, input, audio, onEvent = () => {}, width, height, targetScore = 7, reducedMotion = false, vertical = false }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.audio = audio;
    this.onEvent = onEvent;
    this.width = width;
    this.height = height;
    this.match = new Match(targetScore);
    this.effects = new ParticleSystem(!reducedMotion);
    this.touchAxes = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    this.touchDash = [false, false];
    this.activePointers = new Map();
    this.vertical = vertical;
    this.view = { scale: 1, offsetX: 0, offsetY: 0, dpr: 1, vertical };
    this.shake = 0;
    this.reducedMotion = reducedMotion;

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerUp);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
  }

  resize() {
    const rectangle = this.canvas.getBoundingClientRect();
    if (rectangle.width === 0 || rectangle.height === 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(rectangle.width * dpr);
    const pixelHeight = Math.round(rectangle.height * dpr);
    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }
    const scale = this.vertical
      ? Math.min(rectangle.width / this.height, rectangle.height / this.width)
      : Math.min(rectangle.width / this.width, rectangle.height / this.height);
    this.view = {
      scale,
      dpr,
      vertical: this.vertical,
      offsetX: this.vertical
        ? rectangle.width / 2 - this.height * scale / 2
        : (rectangle.width - this.width * scale) / 2,
      offsetY: this.vertical
        ? rectangle.height / 2 + this.width * scale / 2
        : (rectangle.height - this.height * scale) / 2,
    };
  }

  pointFromEvent(event) {
    const rectangle = this.canvas.getBoundingClientRect();
    const pointerX = event.clientX - rectangle.left;
    const pointerY = event.clientY - rectangle.top;
    if (this.view.vertical) {
      return {
        x: (this.view.offsetY - pointerY) / this.view.scale,
        y: (pointerX - this.view.offsetX) / this.view.scale,
      };
    }
    return {
      x: (pointerX - this.view.offsetX) / this.view.scale,
      y: (pointerY - this.view.offsetY) / this.view.scale,
    };
  }

  onPointerDown(event) {
    if (this.match.state !== 'playing') return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    this.canvas.focus({ preventScroll: true });
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {}
    const point = this.pointFromEvent(event);
    this.activePointers.set(event.pointerId, point);
    this.handlePointerDown(event.pointerId, point, event);
  }

  onPointerMove(event) {
    if (!this.activePointers.has(event.pointerId)) return;
    event.preventDefault();
    const point = this.pointFromEvent(event);
    this.activePointers.set(event.pointerId, point);
    this.handlePointerMove(event.pointerId, point, event);
  }

  onPointerUp(event) {
    if (!this.activePointers.has(event.pointerId)) return;
    const point = this.pointFromEvent(event);
    this.handlePointerUp(event.pointerId, point, event);
    this.activePointers.delete(event.pointerId);
  }

  handlePointerDown(pointerId, point, event) {
    this.handlePointerMove(pointerId, point, event);
  }

  handlePointerMove() {}

  handlePointerUp() {}

  setVertical(vertical) {
    const next = Boolean(vertical);
    if (this.vertical !== next) {
      this.vertical = next;
      this.activePointers.clear();
      this.pointerPlayers?.clear();
      if (this.pointerTargets) this.pointerTargets = [null, null];
      if (this.pointerSamples) this.pointerSamples = [null, null];
      this.touchAxes = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    }
    this.resize();
  }

  readAxis(up, down, left, right) {
    const axis = this.input.axis(up, down, left, right);
    if (!this.vertical) return axis;
    return { x: -axis.y, y: axis.x, magnitude: axis.magnitude };
  }

  setTouchAxis(player, x, y) {
    if (player !== 0 && player !== 1) return;
    const magnitude = Math.hypot(x, y);
    const scale = magnitude > 1 ? 1 / magnitude : 1;
    const normalized = { x: x * scale, y: y * scale };
    this.touchAxes[player] = this.vertical
      ? { x: -normalized.y, y: normalized.x }
      : normalized;
  }

  queueDash(player) {
    if ((player === 0 || player === 1) && this.match.state === 'playing') {
      this.touchDash[player] = true;
    }
  }

  consumeTouchDash(player) {
    const queued = this.touchDash[player];
    this.touchDash[player] = false;
    return queued;
  }

  startMatch() {
    this.match.start();
    this.effects.clear();
    this.activePointers.clear();
    this.touchAxes = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
    this.touchDash = [false, false];
    this.shake = 0;
    this.resetRound();
    this.audio.play('countdown');
    this.emit('start');
    this.emitState();
  }

  configureTarget(targetScore) {
    const configured = this.match.configure(targetScore);
    if (configured) this.emitState();
    return configured;
  }

  update(dt) {
    if (this.match.state === 'paused') return;
    const events = this.match.update(dt);
    for (const event of events) {
      if (event.type === 'roundStart') {
        this.effects.clear();
        this.resetRound();
      }
      if (event.type === 'countdown') this.audio.play('countdown');
      if (event.type === 'go') this.audio.play('go');
      this.emit(event.type, event);
    }
    if (events.length > 0) this.emitState();
    if (this.match.state === 'playing') this.updatePlaying(dt);
    this.updateVisuals(dt);
    this.effects.update(dt);
    this.shake = Math.max(0, this.shake - dt * 34);
  }

  updateVisuals() {}

  updatePlaying() {}

  resetRound() {}

  renderGame() {}

  awardPoint(player, message = '', continuous = false) {
    const event = this.match.awardPoint(player, message, continuous);
    if (!event) return false;
    this.audio.play(event.type === 'matchOver' ? 'win' : 'score');
    this.addShake(event.type === 'matchOver' ? 18 : continuous ? 3 : 11);
    this.emit(event.type, { ...event, message });
    this.emitState();
    return true;
  }

  drawRound(message) {
    const event = this.match.drawRound(message);
    if (!event) return false;
    this.audio.play('draw');
    this.emit('draw', { message });
    this.emitState();
    return true;
  }

  pause() {
    if (!this.match.pause()) return false;
    this.audio.play('click');
    this.input.reset();
    this.emitState();
    return true;
  }

  resume() {
    if (!this.match.resume()) return false;
    this.audio.play('click');
    this.emitState();
    return true;
  }

  addShake(amount) {
    if (!this.reducedMotion) this.shake = Math.max(this.shake, amount);
  }

  emit(type, payload = {}) {
    this.onEvent({ type, ...payload });
  }

  emitState() {
    this.emit('state', { snapshot: this.match.getSnapshot() });
  }

  render() {
    const ctx = this.ctx;
    const { dpr, scale, offsetX, offsetY, vertical } = this.view;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#080b10';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (vertical) ctx.setTransform(0, -dpr * scale, dpr * scale, 0, dpr * offsetX, dpr * offsetY);
    else ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offsetX, dpr * offsetY);
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.renderGame(ctx);
    ctx.restore();
  }

  destroy() {
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.activePointers.clear();
  }
}
