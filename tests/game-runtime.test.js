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

function createCanvas() {
  return {
    width: 0,
    height: 0,
    getContext: () => context,
    getBoundingClientRect: () => ({ width: 1000, height: 620, left: 0, top: 0 }),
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

function createGame(metadata) {
  return new metadata.GameClass({
    canvas: createCanvas(),
    input: createInput(),
    audio: { play() {} },
    targetScore: metadata.targetScore,
    reducedMotion: false,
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

function getGameById(id) {
  const metadata = GAMES.find((game) => game.id === id);
  assert.ok(metadata, `Missing game ${id}`);
  return metadata;
}
