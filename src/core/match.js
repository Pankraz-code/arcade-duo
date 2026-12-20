const ACTIVE_STATES = new Set(['countdown', 'playing', 'roundOver']);

export class Match {
  constructor(targetScore = 7) {
    this.countdownDuration = 3;
    this.roundCountdownDuration = 2;
    this.roundDelay = 1.6;
    this.state = 'ready';
    this.scores = [0, 0];
    this.round = 1;
    this.winner = null;
    this.message = '';
    this.countdown = 0;
    this.countdownValue = null;
    this.roundTimer = 0;
    this.pausedFrom = null;
    this.configure(targetScore);
  }

  configure(targetScore) {
    if (!Number.isInteger(targetScore) || targetScore < 1 || targetScore > 99) {
      throw new RangeError('targetScore must be an integer between 1 and 99');
    }
    if (this.state !== 'ready' && this.state !== 'matchOver') return false;
    this.targetScore = targetScore;
    return true;
  }

  start() {
    this.scores = [0, 0];
    this.round = 1;
    this.winner = null;
    this.message = '';
    this.roundTimer = 0;
    this.pausedFrom = null;
    this.state = 'countdown';
    this.countdown = this.countdownDuration;
    this.countdownValue = Math.ceil(this.countdown);
  }

  update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return [];
    const events = [];

    if (this.state === 'countdown') {
      const previousValue = this.countdownValue;
      this.countdown = Math.max(0, this.countdown - dt);
      if (this.countdown === 0) {
        this.state = 'playing';
        this.countdownValue = null;
        events.push({ type: 'go' });
      } else {
        this.countdownValue = Math.ceil(this.countdown);
        if (this.countdownValue !== previousValue) {
          events.push({ type: 'countdown', value: this.countdownValue });
        }
      }
    } else if (this.state === 'roundOver') {
      this.roundTimer = Math.max(0, this.roundTimer - dt);
      if (this.roundTimer === 0) {
        this.round += 1;
        this.message = '';
        this.state = 'countdown';
        this.countdown = this.roundCountdownDuration;
        this.countdownValue = Math.ceil(this.countdown);
        events.push({ type: 'roundStart', round: this.round });
        events.push({ type: 'countdown', value: this.countdownValue });
      }
    }

    return events;
  }

  awardPoint(player, message = '', continuous = false) {
    if (this.state !== 'playing') return null;
    if (player !== 0 && player !== 1) throw new RangeError('player must be 0 or 1');

    this.scores[player] += 1;
    this.message = message;
    if (this.scores[player] >= this.targetScore) {
      this.state = 'matchOver';
      this.winner = player;
      this.roundTimer = 0;
      return { type: 'matchOver', player, score: this.scores[player] };
    }

    if (continuous) return { type: 'score', player, score: this.scores[player], continuous: true };
    this.state = 'roundOver';
    this.roundTimer = this.roundDelay;
    return { type: 'score', player, score: this.scores[player] };
  }

  drawRound(message = 'Runde wird wiederholt') {
    if (this.state !== 'playing') return null;
    this.state = 'roundOver';
    this.roundTimer = this.roundDelay;
    this.message = message;
    return { type: 'draw' };
  }

  pause() {
    if (!ACTIVE_STATES.has(this.state)) return false;
    this.pausedFrom = this.state;
    this.state = 'paused';
    return true;
  }

  resume() {
    if (this.state !== 'paused' || !this.pausedFrom) return false;
    this.state = this.pausedFrom;
    this.pausedFrom = null;
    return true;
  }

  getSnapshot() {
    return {
      state: this.state,
      scores: [...this.scores],
      targetScore: this.targetScore,
      round: this.round,
      winner: this.winner,
      message: this.message,
      countdownValue: this.countdownValue,
      roundTimer: this.roundTimer,
    };
  }
}
