const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyP', 'Escape', 'Slash',
]);

function isTyping(target) {
  return target instanceof HTMLElement && (
    target.matches('input, textarea, select') || target.isContentEditable
  );
}

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.enabled = false;
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.reset = this.reset.bind(this);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp, { passive: false });
    window.addEventListener('blur', this.reset);
  }

  onKeyDown(event) {
    if (isTyping(event.target) || document.querySelector('dialog[open]')) return;
    const nativeButtonPress = event.target instanceof HTMLElement
      && event.target.closest('button, a')
      && (event.code === 'Enter' || event.code === 'Space');
    if (this.enabled && GAME_KEYS.has(event.code) && !nativeButtonPress) event.preventDefault();
    if (!this.keys.has(event.code) && !event.repeat) this.pressed.add(event.code);
    this.keys.add(event.code);
  }

  onKeyUp(event) {
    this.keys.delete(event.code);
  }

  isDown(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  consume(...codes) {
    const found = codes.some((code) => this.pressed.has(code));
    codes.forEach((code) => this.pressed.delete(code));
    return found;
  }

  axis(up, down, left, right) {
    const x = Number(this.isDown(right)) - Number(this.isDown(left));
    const y = Number(this.isDown(down)) - Number(this.isDown(up));
    const magnitude = Math.hypot(x, y);
    if (magnitude > 1) return { x: x / magnitude, y: y / magnitude, magnitude: 1 };
    return { x, y, magnitude };
  }

  endFrame() {
    this.pressed.clear();
  }

  reset() {
    this.keys.clear();
    this.pressed.clear();
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.reset);
  }
}
