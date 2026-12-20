import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/core/match.js';

function startPlaying(match) {
  match.start();
  const events = match.update(3);
  assert.equal(match.state, 'playing');
  assert.ok(events.some((event) => event.type === 'go'));
}

function finishRound(match) {
  const events = match.update(1.6);
  assert.ok(events.some((event) => event.type === 'roundStart'));
  match.update(2);
  assert.equal(match.state, 'playing');
}

test('new match is ready with zero scores', () => {
  const match = new Match(7);
  assert.equal(match.state, 'ready');
  assert.equal(match.targetScore, 7);
  assert.deepEqual(match.scores, [0, 0]);
  assert.equal(match.round, 1);
  assert.equal(match.winner, null);
});

test('target score is validated and locked during play', () => {
  const match = new Match(7);
  assert.throws(() => new Match(0), RangeError);
  assert.throws(() => new Match(2.5), RangeError);
  assert.throws(() => match.configure(100), RangeError);
  startPlaying(match);
  assert.equal(match.configure(11), false);
  assert.equal(match.targetScore, 7);
});

test('countdown emits each number and then go', () => {
  const match = new Match();
  match.start();
  assert.equal(match.state, 'countdown');
  assert.equal(match.countdownValue, 3);
  assert.deepEqual(match.update(1.01), [{ type: 'countdown', value: 2 }]);
  assert.deepEqual(match.update(1.01), [{ type: 'countdown', value: 1 }]);
  assert.deepEqual(match.update(1.01), [{ type: 'go' }]);
  assert.equal(match.state, 'playing');
  assert.equal(match.countdownValue, null);
});

test('point starts round delay and next round resets countdown', () => {
  const match = new Match(7);
  startPlaying(match);
  assert.deepEqual(match.awardPoint(0, 'Punkt'), { type: 'score', player: 0, score: 1 });
  assert.equal(match.state, 'roundOver');
  assert.deepEqual(match.scores, [1, 0]);
  assert.equal(match.awardPoint(1), null);
  finishRound(match);
  assert.equal(match.round, 2);
  assert.deepEqual(match.scores, [1, 0]);
});

test('continuous scoring keeps the action running between points', () => {
  const match = new Match(3);
  startPlaying(match);
  assert.deepEqual(match.awardPoint(0, 'Treffer', true), { type: 'score', player: 0, score: 1, continuous: true });
  assert.equal(match.state, 'playing');
  assert.equal(match.round, 1);
  assert.deepEqual(match.scores, [1, 0]);
});

test('continuous scoring still ends the match at the target', () => {
  const match = new Match(2);
  startPlaying(match);
  match.awardPoint(1, 'Treffer', true);
  assert.equal(match.state, 'playing');
  assert.deepEqual(match.awardPoint(1, 'Treffer', true), { type: 'matchOver', player: 1, score: 2 });
  assert.equal(match.state, 'matchOver');
  assert.equal(match.winner, 1);
});

test('reaching target ends match and declares winner', () => {
  const match = new Match(2);
  startPlaying(match);
  match.awardPoint(1);
  finishRound(match);
  assert.deepEqual(match.awardPoint(1), { type: 'matchOver', player: 1, score: 2 });
  assert.equal(match.state, 'matchOver');
  assert.equal(match.winner, 1);
  assert.deepEqual(match.scores, [0, 2]);
  assert.equal(match.awardPoint(0), null);
});

test('restart clears scores, winner and round', () => {
  const match = new Match(1);
  startPlaying(match);
  match.awardPoint(0);
  match.start();
  assert.equal(match.state, 'countdown');
  assert.equal(match.winner, null);
  assert.deepEqual(match.scores, [0, 0]);
  assert.equal(match.round, 1);
});

test('pause freezes countdown and play until resumed', () => {
  const match = new Match();
  assert.equal(match.pause(), false);
  match.start();
  assert.equal(match.pause(), true);
  assert.equal(match.state, 'paused');
  assert.deepEqual(match.update(10), []);
  assert.equal(match.countdown, 3);
  assert.equal(match.resume(), true);
  assert.equal(match.state, 'countdown');
  match.update(3);
  assert.equal(match.state, 'playing');
  match.pause();
  assert.equal(match.resume(), true);
  assert.equal(match.state, 'playing');
  assert.equal(match.resume(), false);
});

test('draw round awards no points and repeats with next round number', () => {
  const match = new Match();
  startPlaying(match);
  assert.deepEqual(match.drawRound('Beide draußen'), { type: 'draw' });
  assert.deepEqual(match.scores, [0, 0]);
  assert.equal(match.message, 'Beide draußen');
  finishRound(match);
  assert.equal(match.round, 2);
  assert.equal(match.message, '');
});

test('invalid player and invalid time are handled safely', () => {
  const match = new Match();
  startPlaying(match);
  assert.throws(() => match.awardPoint(2), RangeError);
  assert.deepEqual(match.update(-1), []);
  assert.deepEqual(match.update(Number.NaN), []);
});

test('snapshot cannot mutate internal scores', () => {
  const match = new Match();
  const snapshot = match.getSnapshot();
  snapshot.scores[0] = 99;
  assert.deepEqual(match.scores, [0, 0]);
});
