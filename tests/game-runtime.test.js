import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../src/games/index.js';

const gradient = { addColorStop() {} };
const context = new Proxy({
  createLinearGradient: () => gradient,
  createRadialGradient: () => gradient,
}, {
  get(target, property) {
    if (property in target) return target[property];
    return () => {};
  },
  set(target, property, value) {
    target[property] = value;
    return true;
  },
});

globalThis.window = { devicePixelRatio: 1 };
globalThis.ResizeObserver = class {
  observe() {}
  disconnect() {}
};

function createCanvas(rectangle = { width: 1000, height: 620 }) {
  return {
    width: 0,
    height: 0,
    getContext: () => context,
    getBoundingClientRect: () => ({ ...rectangle, left: 0, top: 0 }),
    addEventListener() {},
    removeEventListener() {},
    setPointerCapture() {},
    focus() {},
  };
}

function createInput() {
  return {
    axis: () => ({ x: 0, y: 0, magnitude: 0 }),
    isDown: () => false,
    consume: () => false,
    reset() {},
  };
}

function createGame(metadata, { vertical = false, rectangle } = {}) {
  return new metadata.GameClass({
    canvas: createCanvas(rectangle),
    input: createInput(),
    audio: { play() {} },
    targetScore: metadata.targetScore,
    reducedMotion: false,
    vertical,
  });
}

function advanceToPlaying(game) {
  game.startMatch();
  for (let step = 0; step < 361; step += 1) game.update(1 / 120);
  assert.equal(game.match.state, 'playing');
}

for (const metadata of GAMES) {
  test(`${metadata.name} initializes, advances and renders without runtime errors`, () => {
    const game = createGame(metadata);
    advanceToPlaying(game);
    for (let step = 0; step < 120; step += 1) game.update(1 / 120);
    game.render();
    assert.ok(Number.isFinite(game.match.roundTimer));
    assert.ok(game.canvas.width > 0);
    assert.ok(game.canvas.height > 0);
    game.destroy();
  });
}

test('Air Hockey detects a goal and awards the opponent', () => {
  const game = createGame(getGameById('air-hockey'));
  advanceToPlaying(game);
  game.puck.x = game.table.left - 17;
  game.puck.y = game.table.centerY;
  game.puck.vx = -500;
  game.puck.vy = 0;
  game.updatePlaying(1 / 120);
  assert.deepEqual(game.match.scores, [0, 1]);
  assert.equal(game.match.state, 'roundOver');
  game.render();
  game.destroy();
});

test('Table Tennis detects a missed paddle and awards the opponent', () => {
  const game = createGame(getGameById('table-tennis'));
  advanceToPlaying(game);
  game.ball.x = 35;
  game.ball.y = game.table.centerY;
  game.ball.vx = -500;
  game.ball.vy = 0;
  game.updatePlaying(1 / 120);
  assert.deepEqual(game.match.scores, [0, 1]);
  assert.equal(game.match.state, 'roundOver');
  game.render();
  game.destroy();
});

test('Ring Rush detects a ring out and triggers a touch dash', () => {
  const game = createGame(getGameById('ring-rush'));
  advanceToPlaying(game);
  game.queueDash(0);
  game.update(1 / 120);
  assert.ok(game.players[0].dashCooldown > 0);
  assert.ok(game.players[0].dashTime > 0);
  game.players[0].x = game.arena.x + game.arena.radius + 20;
  game.players[0].y = game.arena.y;
  game.players[1].x = game.arena.x;
  game.players[1].y = game.arena.y;
  game.updatePlaying(1 / 120);
  assert.deepEqual(game.match.scores, [0, 1]);
  assert.equal(game.match.state, 'roundOver');
  game.render();
  game.destroy();
});

for (const metadata of GAMES) {
  test(`${metadata.name} maps camera side to player two and charging side to player one`, () => {
    const dimensions = {
      'air-hockey': { width: 620, height: 1000 },
      'table-tennis': { width: 620, height: 1100 },
      'ring-rush': { width: 650, height: 1000 },
    };
    const rectangle = dimensions[metadata.id];
    const game = createGame(metadata, { vertical: true, rectangle });
    const top = game.pointFromEvent({ clientX: rectangle.width / 2, clientY: 0 });
    const bottom = game.pointFromEvent({ clientX: rectangle.width / 2, clientY: rectangle.height });
    assert.ok(top.x > game.width / 2);
    assert.ok(bottom.x < game.width / 2);
    closeTo(top.y, game.height / 2);
    closeTo(bottom.y, game.height / 2);
    game.render();
    game.destroy();
  });
}

test('Air Hockey places the mallet directly at the finger without follow-up delay', () => {
  const game = createGame(getGameById('air-hockey'), { vertical: true, rectangle: { width: 620, height: 1000 } });
  advanceToPlaying(game);
  const first = game.pointFromEvent({ clientX: 310, clientY: 800 });
  game.handlePointerDown(7, first, { timeStamp: 1000 });
  closeTo(game.mallets[0].x, 200);
  const moved = game.pointFromEvent({ clientX: 350, clientY: 760 });
  game.handlePointerMove(7, moved, { timeStamp: 1016 });
  closeTo(game.mallets[0].x, 240);
  closeTo(game.mallets[0].y, 350);
  game.moveMallet(game.mallets[0], 0, 1 / 120);
  closeTo(game.mallets[0].x, 240);
  closeTo(game.mallets[0].y, 350);
  game.handlePointerUp(7);
  assert.equal(game.mallets[0].vx, 0);
  assert.equal(game.mallets[0].vy, 0);
  game.destroy();
});

test('Table Tennis places the paddle directly at the finger without follow-up delay', () => {
  const game = createGame(getGameById('table-tennis'), { vertical: true, rectangle: { width: 620, height: 1100 } });
  advanceToPlaying(game);
  const first = game.pointFromEvent({ clientX: 310, clientY: 900 });
  game.handlePointerDown(8, first, { timeStamp: 1000 });
  closeTo(game.paddles[0].y, 310);
  const moved = game.pointFromEvent({ clientX: 400, clientY: 850 });
  game.handlePointerMove(8, moved, { timeStamp: 1016 });
  closeTo(game.paddles[0].y, 400);
  game.movePaddle(game.paddles[0], 0, 1 / 120);
  closeTo(game.paddles[0].y, 400);
  game.handlePointerUp(8);
  assert.equal(game.paddles[0].vy, 0);
  game.destroy();
});

test('Ring Rush transforms vertical joystick input and stops immediately on release', () => {
  const game = createGame(getGameById('ring-rush'), { vertical: true, rectangle: { width: 650, height: 1000 } });
  advanceToPlaying(game);
  game.setTouchAxis(0, 1, 0);
  closeTo(game.touchAxes[0].x, 0);
  closeTo(game.touchAxes[0].y, 1);
  game.update(1 / 120);
  assert.ok(game.players[0].vy > 0);
  game.setTouchAxis(0, 0, 0);
  game.update(1 / 120);
  assert.equal(game.players[0].vx, 0);
  assert.equal(game.players[0].vy, 0);
  game.destroy();
});

function closeTo(actual, expected, tolerance = 0.0001) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
}

function getGameById(id) {
  const metadata = GAMES.find((game) => game.id === id);
  assert.ok(metadata, `Missing game ${id}`);
  return metadata;
}
