import test from 'node:test';
import assert from 'node:assert/strict';
import { clamp, damp, normalize } from '../src/core/math.js';
import { computePaddleBounce, limitSpeed, resolveCirclePair } from '../src/core/physics.js';

function closeTo(actual, expected, tolerance = 0.0001) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
}

test('clamp limits values to both boundaries', () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-2, 0, 10), 0);
  assert.equal(clamp(20, 0, 10), 10);
});

test('normalize handles zero and diagonal vectors', () => {
  assert.deepEqual(normalize(0, 0), { x: 0, y: 0, magnitude: 0 });
  const diagonal = normalize(3, 4);
  closeTo(diagonal.x, 0.6);
  closeTo(diagonal.y, 0.8);
  closeTo(diagonal.magnitude, 5);
});

test('damp approaches target without overshooting', () => {
  const value = damp(0, 100, 5, 0.1);
  assert.ok(value > 0 && value < 100);
  closeTo(value, 100 * (1 - Math.exp(-0.5)));
});

test('separated circles do not collide', () => {
  const a = { x: 0, y: 0, vx: 1, vy: 0, radius: 10 };
  const b = { x: 30, y: 0, vx: -1, vy: 0, radius: 10 };
  assert.equal(resolveCirclePair(a, b).hit, false);
  assert.equal(a.x, 0);
  assert.equal(b.x, 30);
});

test('equal mass circles exchange head-on velocity', () => {
  const a = { x: 0, y: 0, vx: 1, vy: 0, radius: 10, invMass: 1 };
  const b = { x: 15, y: 0, vx: -1, vy: 0, radius: 10, invMass: 1 };
  const collision = resolveCirclePair(a, b, 1);
  assert.equal(collision.hit, true);
  closeTo(collision.impact, 2);
  closeTo(a.vx, -1);
  closeTo(b.vx, 1);
  closeTo(a.x, -2.5);
  closeTo(b.x, 17.5);
});

test('infinite mass mallet moves only the puck', () => {
  const mallet = { x: 0, y: 0, vx: 2, vy: 0, radius: 20, invMass: 0 };
  const puck = { x: 35, y: 0, vx: 0, vy: 0, radius: 20, invMass: 1 };
  const collision = resolveCirclePair(mallet, puck, 1);
  assert.equal(collision.hit, true);
  closeTo(mallet.x, 0);
  closeTo(mallet.vx, 2);
  closeTo(puck.x, 40);
  closeTo(puck.vx, 4);
});

test('overlap correction does not add impulse to separating bodies', () => {
  const a = { x: 0, y: 0, vx: -1, vy: 0, radius: 10, invMass: 1 };
  const b = { x: 15, y: 0, vx: 1, vy: 0, radius: 10, invMass: 1 };
  const collision = resolveCirclePair(a, b, 1);
  assert.equal(collision.hit, true);
  assert.equal(collision.impact, 0);
  closeTo(a.vx, -1);
  closeTo(b.vx, 1);
  closeTo(a.x, -2.5);
  closeTo(b.x, 17.5);
});

test('speed limiter caps fast bodies and preserves slow bodies', () => {
  const fast = { vx: 30, vy: 40 };
  assert.equal(limitSpeed(fast, 25), 25);
  closeTo(fast.vx, 15);
  closeTo(fast.vy, 20);
  const slow = { vx: 3, vy: 4 };
  assert.equal(limitSpeed(slow, 25), 5);
  assert.deepEqual(slow, { vx: 3, vy: 4 });
});

test('center paddle hit travels straight with chosen direction', () => {
  const left = computePaddleBounce({ ballY: 100, paddleY: 100, paddleHeight: 100, speed: 500, direction: 1 });
  closeTo(left.vx, 500);
  closeTo(left.vy, 0);
  const right = computePaddleBounce({ ballY: 100, paddleY: 100, paddleHeight: 100, speed: 500, direction: -1 });
  closeTo(right.vx, -500);
});

test('paddle edge creates angle and clamps extreme offsets', () => {
  const edge = computePaddleBounce({ ballY: 140, paddleY: 100, paddleHeight: 100, speed: 500, direction: 1 });
  assert.ok(edge.vy > 0);
  assert.ok(edge.vx > 0);
  closeTo(edge.offset, 0.8);
  const extreme = computePaddleBounce({ ballY: 500, paddleY: 100, paddleHeight: 100, speed: 500, direction: 1 });
  assert.equal(extreme.offset, 1);
  closeTo(extreme.vy, Math.sin(Math.PI / 3) * 500);
});

test('paddle movement influences return angle', () => {
  const still = computePaddleBounce({ ballY: 100, paddleY: 100, paddleHeight: 100, speed: 500, direction: 1, paddleVelocity: 0 });
  const moving = computePaddleBounce({ ballY: 100, paddleY: 100, paddleHeight: 100, speed: 500, direction: 1, paddleVelocity: 300 });
  closeTo(still.vy, 0);
  closeTo(moving.vy, 66);
});
