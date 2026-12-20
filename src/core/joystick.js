export class Joystick {
  constructor(element, onChange, { rotated = false } = {}) {
    this.element = element;
    this.knob = element.querySelector('.joystick-knob');
    this.onChange = onChange;
    this.rotated = rotated;
    this.pointerId = null;
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onContextMenu = (event) => event.preventDefault();
    element.addEventListener('pointerdown', this.onPointerDown);
    element.addEventListener('pointermove', this.onPointerMove);
    element.addEventListener('pointerup', this.onPointerUp);
    element.addEventListener('pointercancel', this.onPointerUp);
    element.addEventListener('contextmenu', this.onContextMenu);
  }

  onPointerDown(event) {
    if (this.pointerId !== null) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    this.pointerId = event.pointerId;
    try {
      this.element.setPointerCapture(event.pointerId);
    } catch {}
    this.update(event);
  }

  onPointerMove(event) {
    if (event.pointerId !== this.pointerId) return;
    event.preventDefault();
    this.update(event);
  }

  onPointerUp(event) {
    if (event.pointerId !== this.pointerId) return;
    event.preventDefault();
    this.pointerId = null;
    this.reset();
  }

  update(event) {
    const rectangle = this.element.getBoundingClientRect();
    const centerX = rectangle.left + rectangle.width / 2;
    const centerY = rectangle.top + rectangle.height / 2;
    const maximum = rectangle.width * 0.31;
    let x = event.clientX - centerX;
    let y = event.clientY - centerY;
    const distance = Math.hypot(x, y);
    if (distance > maximum) {
      x = x / distance * maximum;
      y = y / distance * maximum;
    }
    const knobX = this.rotated ? -x : x;
    const knobY = this.rotated ? -y : y;
    this.knob.style.transform = `translate(calc(-50% + ${knobX}px), calc(-50% + ${knobY}px))`;
    this.onChange(x / maximum, y / maximum);
  }

  setRotated(rotated) {
    this.rotated = Boolean(rotated);
    this.reset();
  }

  reset() {
    this.pointerId = null;
    this.knob.style.transform = 'translate(-50%, -50%)';
    this.onChange(0, 0);
  }

  destroy() {
    this.element.removeEventListener('pointerdown', this.onPointerDown);
    this.element.removeEventListener('pointermove', this.onPointerMove);
    this.element.removeEventListener('pointerup', this.onPointerUp);
    this.element.removeEventListener('pointercancel', this.onPointerUp);
    this.element.removeEventListener('contextmenu', this.onContextMenu);
  }
}
