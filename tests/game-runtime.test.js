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
  game.puck.x = game.table.left - game.puck.radius;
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
      'laser-duel': { width: 620, height: 1000 },
      'coin-clash': { width: 620, height: 1000 },
      'reflex-clash': { width: 620, height: 1000 },
      'precision-pulse': { width: 620, height: 1000 },
      'snake-duel': { width: 640, height: 960 },
      'balloon-volley': { width: 620, height: 1100 },
      'four-wins': { width: 700, height: 1000 },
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

test('requested visual enlargements are active', () => {
  const air = createGame(getGameById('air-hockey'));
  const ring = createGame(getGameById('ring-rush'));
  assert.equal(air.puck.radius, 24);
  assert.equal(typeof ring.drawDirectionArrow, 'function');
  ring.render();
  air.destroy();
  ring.destroy();
});

test('Laser Duel scores continuous hits without stopping the action', () => {
  const game = createGame(getGameById('laser-duel'));
  advanceToPlaying(game);
  const target = game.players[1];
  target.invulnerable = 0;
  game.projectiles = [{ x: target.x, y: target.y, vx: 0, vy: 0, radius: 6, owner: 0, life: 1, color: '#c8ff5a' }];
  game.updatePlaying(1 / 120);
  assert.deepEqual(game.match.scores, [1, 0]);
  assert.equal(game.match.state, 'playing');
  game.destroy();
});

test('Coin Clash collects and respawns a coin continuously', () => {
  const game = createGame(getGameById('coin-clash'));
  advanceToPlaying(game);
  const player = game.players[0];
  game.coins = [{ x: player.x, y: player.y, radius: 14, player: 0, phase: 0 }];
  game.updatePlaying(1 / 120);
  assert.deepEqual(game.match.scores, [1, 0]);
  assert.equal(game.match.state, 'playing');
  assert.equal(game.coins.length, 1);
  game.destroy();
});

test('Reflex Clash penalizes a false start', () => {
  const game = createGame(getGameById('reflex-clash'));
  advanceToPlaying(game);
  game.phase = 'waiting';
  game.onAction(0);
  assert.equal(game.falseStart, 0);
  assert.deepEqual(game.match.scores, [0, 1]);
  assert.equal(game.match.state, 'roundOver');
  game.destroy();
});

test('Reflex Clash records the fastest reaction', () => {
  const game = createGame(getGameById('reflex-clash'));
  advanceToPlaying(game);
  game.phase = 'ready';
  game.reactionClock = 0.123;
  game.onAction(1);
  assert.equal(game.winner, 1);
  assert.equal(game.lastMessage, '123 ms');
  assert.deepEqual(game.match.scores, [0, 1]);
  game.destroy();
});

test('Reflex Clash handles a timeout without declaring a winner', () => {
  const game = createGame(getGameById('reflex-clash'));
  advanceToPlaying(game);
  game.phase = 'ready';
  game.reactionClock = 2.1;
  game.updatePlaying(1 / 120);
  assert.equal(game.winner, null);
  assert.equal(game.match.state, 'roundOver');
  game.render();
  game.destroy();
});

test('Precision Pulse awards the closer stop', () => {
  const game = createGame(getGameById('precision-pulse'));
  advanceToPlaying(game);
  game.markerPosition = game.targetCenter;
  game.onAction(0);
  game.markerPosition = game.targetCenter + 0.2;
  game.onAction(1);
  assert.equal(game.winner, 0);
  assert.deepEqual(game.match.scores, [1, 0]);
  assert.equal(game.match.state, 'roundOver');
  game.destroy();
});

test('Snake Duel grows when eating food', () => {
  const game = createGame(getGameById('snake-duel'));
  advanceToPlaying(game);
  game.snakes[0].body = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
  game.snakes[0].direction = { x: 1, y: 0 };
  game.snakes[0].pending = null;
  game.snakes[1].body = [{ x: 18, y: 11 }, { x: 19, y: 11 }, { x: 20, y: 11 }];
  game.snakes[1].direction = { x: -1, y: 0 };
  game.snakes[1].pending = null;
  game.food = { x: 6, y: 5 };
  game.stepSnakes();
  assert.equal(game.snakes[0].body.length, 4);
  assert.deepEqual(game.snakes[0].body[0], { x: 6, y: 5 });
  game.destroy();
});

test('Snake Duel awards a wall crash to the opponent', () => {
  const game = createGame(getGameById('snake-duel'));
  advanceToPlaying(game);
  game.snakes[0].body = [{ x: 0, y: 0 }];
  game.snakes[0].direction = { x: -1, y: 0 };
  game.snakes[0].pending = null;
  game.snakes[1].body = [{ x: 18, y: 11 }, { x: 19, y: 11 }, { x: 20, y: 11 }];
  game.snakes[1].direction = { x: -1, y: 0 };
  game.snakes[1].pending = null;
  game.stepSnakes();
  assert.deepEqual(game.match.scores, [0, 1]);
  assert.equal(game.match.state, 'roundOver');
  game.destroy();
});

test('Balloon Volley scores when the balloon reaches the floor', () => {
  const game = createGame(getGameById('balloon-volley'));
  advanceToPlaying(game);
  game.balloon.x = 200;
  game.balloon.y = 700;
  game.balloon.vx = 0;
  game.balloon.vy = 0;
  game.updatePlaying(1 / 120);
  assert.deepEqual(game.match.scores, [0, 1]);
  assert.equal(game.match.state, 'roundOver');
  game.destroy();
});

test('Balloon Volley paddle contact sends the balloon upward', () => {
  const game = createGame(getGameById('balloon-volley'));
  advanceToPlaying(game);
  const paddle = game.paddles[0];
  game.balloon.x = paddle.x;
  game.balloon.y = paddle.y;
  game.balloon.vx = -400;
  game.balloon.vy = 100;
  game.checkPaddleCollision(paddle, 0);
  assert.ok(game.balloon.vx > 0);
  assert.ok(game.balloon.vy < 0);
  assert.equal(game.rally, 1);
  game.destroy();
});

test('Vier Gewinnt alternates players and stacks discs', () => {
  const game = createGame(getGameById('four-wins'));
  advanceToPlaying(game);
  game.resetRound();
  game.dropDisc(0, 3);
  assert.equal(game.currentPlayer, 1);
  game.dropDisc(1, 3);
  assert.equal(game.board[5][3], 0);
  assert.equal(game.board[4][3], 1);
  assert.equal(game.currentPlayer, 0);
  game.destroy();
});

test('Vier Gewinnt detects a horizontal winning line', () => {
  const game = createGame(getGameById('four-wins'));
  advanceToPlaying(game);
  game.resetRound();
  game.board[5][0] = 0;
  game.board[5][1] = 0;
  game.board[5][2] = 0;
  game.moves = 3;
  game.dropDisc(0, 3);
  assert.equal(game.winnerLine.length, 4);
  assert.deepEqual(game.match.scores, [1, 0]);
  assert.equal(game.match.state, 'roundOver');
  game.destroy();
});

test('Vier Gewinnt detects vertical and diagonal winning lines', () => {
  const game = createGame(getGameById('four-wins'));
  for (let row = 0; row < 4; row += 1) game.board[row][0] = 0;
  assert.equal(game.checkWin(3, 0, 0).length, 4);
  game.resetRound();
  for (let index = 0; index < 4; index += 1) game.board[index][index] = 1;
  assert.equal(game.checkWin(3, 3, 1).length, 4);
  game.destroy();
});

test('shared DirectGame movement places new game bodies directly at the pointer', () => {
  const game = createGame(getGameById('laser-duel'));
  advanceToPlaying(game);
  game.handlePointerDown(99, { x: 200, y: 200 }, { timeStamp: 1000 });
  closeTo(game.players[0].x, 200);
  closeTo(game.players[0].y, 200);
  game.updateDirectBody(game.players[0], 0, 1 / 120, { x: 0, y: 0, magnitude: 0 });
  closeTo(game.players[0].x, 200);
  closeTo(game.players[0].y, 200);
  game.handlePointerUp(99);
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
