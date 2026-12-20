import test from 'node:test';
import assert from 'node:assert/strict';
import { Joystick } from '../src/core/joystick.js';

function createElement() {
  const knob = { style: {} };
  return {
    knob,
    querySelector: () => knob,
    addEventListener() {},
    removeEventListener() {},
    setPointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
  };
}

test('rotated joystick keeps the knob under the finger and preserves screen input direction', () => {
  const element = createElement();
  const changes = [];
  const joystick = new Joystick(element, (x, y) => changes.push({ x, y }), { rotated: true });
  joystick.onPointerDown({
    pointerId: 1,
    pointerType: 'touch',
    clientX: 50,
    clientY: 20,
    preventDefault() {},
  });
  assert.equal(changes.length, 1);
  assert.equal(changes[0].x, 0);
  assert.ok(changes[0].y < 0);
  assert.match(element.knob.style.transform, /\+ 30px\)/);
  joystick.onPointerUp({ pointerId: 1, preventDefault() {} });
  assert.deepEqual(changes.at(-1), { x: 0, y: 0 });
  assert.equal(element.knob.style.transform, 'translate(-50%, -50%)');
});

test('changing rotation resets active joystick input', () => {
  const element = createElement();
  const changes = [];
  const joystick = new Joystick(element, (x, y) => changes.push({ x, y }));
  joystick.setRotated(true);
  assert.equal(joystick.rotated, true);
  assert.deepEqual(changes.at(-1), { x: 0, y: 0 });
  joystick.setRotated(false);
  assert.equal(joystick.rotated, false);
});
