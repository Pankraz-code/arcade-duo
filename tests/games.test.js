import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, getGame } from '../src/games/index.js';
import { constrainMalletToHalf } from '../src/games/air-hockey.js';

const table = { left: 54, right: 946, top: 48, bottom: 572, centerX: 500, centerY: 310 };

test('game catalog contains ten unique playable games', () => {
  assert.equal(GAMES.length, 10);
  assert.equal(new Set(GAMES.map((game) => game.id)).size, 10);
  assert.equal(GAMES.filter((game) => game.featured).length, 3);
  assert.equal(GAMES.filter((game) => !game.featured).length, 7);
  for (const game of GAMES) {
    assert.equal(typeof game.GameClass, 'function');
    assert.ok(game.targetOptions.includes(game.targetScore));
    assert.equal(game.players.length, 2);
    assert.equal(game.mobilePlayers.length, 2);
    assert.equal(game.landscapePlayers.length, 2);
    assert.ok(game.verticalRatio);
    assert.ok(game.mobileControlTip);
    assert.ok(game.landscapeControlTip);
    assert.equal(getGame(game.id), game);
  }
  assert.equal(getGame('missing-game'), undefined);
});

test('player one mallet cannot cross center or table boundaries', () => {
  const mallet = { x: 490, y: -20, vx: 100, vy: -100, radius: 38 };
  constrainMalletToHalf(mallet, 0, table);
  assert.equal(mallet.x, 452);
  assert.equal(mallet.y, 86);
  assert.equal(mallet.vx, 0);
  assert.equal(mallet.vy, 0);
});

test('player two mallet cannot cross center or table boundaries', () => {
  const mallet = { x: 510, y: 600, vx: -100, vy: 100, radius: 38 };
  constrainMalletToHalf(mallet, 1, table);
  assert.equal(mallet.x, 548);
  assert.equal(mallet.y, 534);
  assert.equal(mallet.vx, 0);
  assert.equal(mallet.vy, 0);
});

test('mallet constraint preserves valid position and velocity', () => {
  const mallet = { x: 200, y: 300, vx: 25, vy: -30, radius: 38 };
  constrainMalletToHalf(mallet, 0, table);
  assert.deepEqual(mallet, { x: 200, y: 300, vx: 25, vy: -30, radius: 38 });
});
