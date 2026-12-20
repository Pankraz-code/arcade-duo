import { AudioEngine } from './core/audio.js';
import { Input } from './core/input.js';
import { Joystick } from './core/joystick.js';
import { isPhoneDevice, isPhoneViewport, requestLandscapeOrientation } from './core/orientation.js';
import { GAMES, getGame } from './games/index.js';

const FIXED_STEP = 1 / 120;
const STORAGE_NAMES = 'arcade-duo-names';
const STORAGE_SOUND = 'arcade-duo-sound';

function byId(id) {
  return document.getElementById(id);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  })[character]);
}

function isTypingTarget(target) {
  return target instanceof HTMLElement && (target.matches('input, textarea, select') || target.isContentEditable);
}

function readStorage(key, fallback = null) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function hexToRgb(hex) {
  const value = Number.parseInt(hex.slice(1), 16);
  return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
}

class ArcadeApp {
  constructor() {
    this.elements = {
      home: byId('home-screen'),
      game: byId('game-screen'),
      canvas: byId('game-canvas'),
      canvasShell: byId('canvas-shell'),
      overlay: byId('game-overlay'),
      roundMessage: byId('round-message'),
      toast: byId('game-toast'),
      gameTitle: byId('game-title'),
      gameKicker: byId('game-kicker'),
      pause: byId('pause-button'),
      matchLabel: byId('match-label'),
      roundLabel: byId('round-label'),
      scores: [byId('player-one-score'), byId('player-two-score')],
      names: [byId('player-one-name'), byId('player-two-name')],
      legends: [byId('legend-one-name'), byId('legend-two-name')],
      playerControls: [byId('player-one-controls'), byId('player-two-controls')],
      legendControls: [byId('legend-one-controls'), byId('legend-two-controls')],
      keyGroups: [byId('legend-one-keys'), byId('legend-two-keys')],
      controlTip: byId('control-tip'),
      touchControls: byId('touch-controls'),
      rotateHint: byId('rotate-hint'),
      sound: byId('sound-toggle'),
      help: byId('help-dialog'),
    };

    this.input = new Input();
    this.audio = new AudioEngine(readStorage(STORAGE_SOUND, 'true') !== 'false');
    this.playerNames = this.loadPlayerNames();
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
    this.touchDevice = navigator.maxTouchPoints > 0 || coarsePointer;
    this.phoneDevice = isPhoneDevice(this.touchDevice, coarsePointer, navigator.userAgent);
    this.verticalLayout = this.shouldUseVerticalLayout();
    this.viewportFrame = null;
    this.mobileFullscreen = false;
    this.mobileLandscapeActive = false;
    this.landscapeRequestId = 0;
    this.rotateHintTimer = null;
    this.activeGame = null;
    this.activeMetadata = null;
    this.accumulator = 0;
    this.lastFrame = performance.now();
    this.uiKey = '';
    this.previousScores = [0, 0];
    this.toastTimer = null;
    this.scrollToGames = false;
    this.joysticks = [];

    document.body.classList.toggle('touch-device', this.touchDevice);
    document.body.classList.toggle('phone-device', this.phoneDevice);
    this.renderAdditionalGames();
    this.renderHelpGrid();
    this.bindInterface();
    this.bindJoysticks();
    this.updateSoundButton();
    this.updatePlayerNames(false);
    this.route();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  renderAdditionalGames() {
    const grid = byId('game-grid');
    grid.querySelectorAll('.catalog-dynamic').forEach((card) => card.remove());
    const cards = GAMES.filter((game) => !game.featured).map((game) => `
      <article class="game-card catalog-dynamic" style="--card-accent: ${game.accent}; --card-rgb: ${hexToRgb(game.accent)}">
        <div class="game-card-visual">
          <span class="game-number">${game.number}</span><span class="game-tag">${escapeHtml(game.cardTag)}</span>
          <div class="catalog-emblem"><span class="catalog-orbit"></span><svg class="icon catalog-emblem-icon"><use href="#${game.icon}"></use></svg></div>
        </div>
        <div class="game-card-body">
          <div class="game-card-title"><h3>${escapeHtml(game.name)}</h3><span class="game-arrow"><svg class="icon"><use href="#icon-arrow"></use></svg></span></div>
          <p>${escapeHtml(game.description)}</p>
          <div class="game-card-meta"><span><svg class="icon"><use href="#icon-clock"></use></svg>${escapeHtml(game.cardDuration)}</span><span><svg class="icon"><use href="#icon-target"></use></svg>${escapeHtml(game.cardSkill)}</span></div>
          <button class="card-play" data-game="${game.id}"><span>Spiel starten</span><svg class="icon"><use href="#icon-arrow"></use></svg></button>
        </div>
      </article>
    `).join('');
    grid.insertAdjacentHTML('beforeend', cards);
  }

  renderHelpGrid() {
    byId('help-grid').innerHTML = GAMES.map((game) => `
      <section class="help-game">
        <span class="help-number">${game.number}</span><h3 style="color: ${game.accent}">${escapeHtml(game.name)}</h3>
        <p>${escapeHtml(game.description)}</p>
        <dl>
          <div><dt>Spieler 1</dt><dd>${game.players[0].keys.map((key) => `<kbd>${escapeHtml(key)}</kbd>`).join('')}</dd></div>
          <div><dt>Spieler 2</dt><dd>${game.players[1].keys.map((key) => `<kbd>${escapeHtml(key)}</kbd>`).join('')}</dd></div>
        </dl>
        <small>${escapeHtml(game.touchHelp ?? game.controlTip)}</small>
      </section>
    `).join('');
  }

  loadPlayerNames() {
    const fallback = ['Spieler 1', 'Spieler 2'];
    try {
      const stored = JSON.parse(readStorage(STORAGE_NAMES, 'null'));
      if (!Array.isArray(stored)) return fallback;
      return fallback.map((name, index) => typeof stored[index] === 'string' && stored[index].trim() ? stored[index].trim().slice(0, 12) : name);
    } catch {
      return fallback;
    }
  }

  bindInterface() {
    document.querySelectorAll('[data-game]').forEach((button) => {
      button.addEventListener('click', () => {
        this.audio.unlock();
        this.audio.play('click');
        this.navigateToGame(button.dataset.game);
      });
    });
    document.querySelector('[data-action="home"]').addEventListener('click', () => this.goHome(false));
    byId('how-it-works-button').addEventListener('click', () => {
      byId('how-it-works').scrollIntoView({ behavior: this.reducedMotion ? 'auto' : 'smooth' });
    });
    byId('game-back').addEventListener('click', () => {
      this.audio.play('click');
      this.goHome(true);
    });
    this.elements.pause.addEventListener('click', () => this.togglePause());
    this.elements.sound.addEventListener('click', () => {
      const enabled = !this.audio.enabled;
      if (!enabled) this.audio.play('click');
      this.audio.setEnabled(enabled);
      if (enabled) this.audio.play('click');
      writeStorage(STORAGE_SOUND, String(enabled));
      this.updateSoundButton();
    });

    for (const id of ['help-open', 'footer-help']) {
      byId(id).addEventListener('click', () => this.showHelp());
    }
    byId('help-close').addEventListener('click', () => this.elements.help.close());
    this.elements.help.addEventListener('click', (event) => {
      if (event.target === this.elements.help) this.elements.help.close();
    });
    this.elements.help.addEventListener('close', () => {
      document.body.classList.remove('modal-open');
      this.input.enabled = Boolean(this.activeGame);
      this.input.reset();
    });

    this.elements.overlay.addEventListener('click', (event) => this.onOverlayClick(event));
    this.elements.overlay.addEventListener('input', (event) => {
      const input = event.target.closest('[data-player-name]');
      if (!input) return;
      const player = Number(input.dataset.playerName);
      const fallback = `Spieler ${player + 1}`;
      this.playerNames[player] = input.value.trim().slice(0, 12) || fallback;
      this.updatePlayerNames();
    });
    this.elements.overlay.addEventListener('focusout', (event) => {
      const input = event.target.closest('[data-player-name]');
      if (!input) return;
      const player = Number(input.dataset.playerName);
      input.value = this.playerNames[player];
    });

    window.addEventListener('hashchange', () => this.route());
    window.addEventListener('resize', () => this.onViewportChange());
    window.addEventListener('orientationchange', () => this.onViewportChange());
    window.addEventListener('keydown', (event) => this.onGlobalKeyDown(event));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.activeGame) this.activeGame.pause();
    });
    this.elements.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    byId('rotate-hint-close').addEventListener('click', () => {
      this.elements.rotateHint.hidden = true;
    });
  }

  bindJoysticks() {
    this.joysticks = [0, 1].map((player) => new Joystick(byId(player === 0 ? 'joystick-one' : 'joystick-two'), (x, y) => {
      this.activeGame?.setTouchAxis(player, x, y);
    }));
    for (const player of [0, 1]) {
      const button = byId(player === 0 ? 'dash-one' : 'dash-two');
      button.addEventListener('pointerdown', (event) => {
        event.preventDefault();
        this.audio.unlock();
        this.activeGame?.queueDash(player);
      });
      button.addEventListener('click', (event) => {
        if (event.detail === 0) this.activeGame?.queueDash(player);
      });
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    }
  }

  onGlobalKeyDown(event) {
    if (isTypingTarget(event.target) || this.elements.help.open || !this.activeGame) return;
    if (event.code !== 'Escape' && event.code !== 'KeyP') return;
    const state = this.activeGame.match.state;
    if (event.code === 'Escape' && (state === 'ready' || state === 'matchOver')) {
      event.preventDefault();
      this.goHome(true);
      return;
    }
    if (['countdown', 'playing', 'roundOver', 'paused'].includes(state)) {
      event.preventDefault();
      if (!event.repeat) this.togglePause();
    }
  }

  onOverlayClick(event) {
    const targetButton = event.target.closest('[data-target]');
    if (targetButton && this.activeGame) {
      this.audio.play('click');
      this.activeGame.configureTarget(Number(targetButton.dataset.target));
      return;
    }
    const button = event.target.closest('[data-overlay-action]');
    if (!button || !this.activeGame) return;
    const action = button.dataset.overlayAction;
    this.audio.unlock();
    this.audio.play('click');
    if (action === 'start' || action === 'restart') {
      this.enterMobileLandscape();
      this.activeGame.startMatch();
      this.elements.canvas.focus({ preventScroll: true });
    } else if (action === 'resume') {
      this.activeGame.resume();
      this.elements.canvas.focus({ preventScroll: true });
    } else if (action === 'home') {
      this.goHome(true);
    }
  }

  navigateToGame(id) {
    if (!getGame(id)) return;
    const hash = `#/spiel/${id}`;
    if (window.location.hash === hash) this.route();
    else window.location.hash = hash;
  }

  goHome(showGames = false) {
    this.scrollToGames = showGames;
    if (window.location.hash === '#/' || window.location.hash === '') this.route();
    else window.location.hash = '#/';
  }

  route() {
    const match = window.location.hash.match(/^#\/spiel\/([a-z-]+)$/);
    const metadata = match ? getGame(match[1]) : null;
    if (metadata) this.showGame(metadata);
    else this.showHome();
  }

  showHome() {
    this.exitMobileLandscape();
    const hadActiveGame = Boolean(this.activeGame);
    if (this.activeGame) {
      this.activeGame.destroy();
      this.activeGame = null;
      this.activeMetadata = null;
    }
    this.input.enabled = false;
    this.input.reset();
    this.accumulator = 0;
    this.joysticks.forEach((joystick) => joystick.reset());
    this.elements.game.hidden = true;
    this.elements.home.hidden = false;
    this.elements.game.classList.remove('mobile-versus', 'joystick-game');
    this.elements.canvasShell.classList.remove('vertical-game');
    this.elements.overlay.innerHTML = '';
    this.elements.roundMessage.hidden = true;
    this.elements.toast.hidden = true;
    document.title = 'Arcade Duo — Zwei Spieler. Ein Bildschirm.';
    this.uiKey = '';
    if (hadActiveGame) {
      requestAnimationFrame(() => {
        if (this.scrollToGames) byId('games').scrollIntoView({ behavior: this.reducedMotion ? 'auto' : 'smooth' });
        else window.scrollTo({ top: 0, behavior: 'auto' });
        this.scrollToGames = false;
      });
    }
  }

  showGame(metadata) {
    if (this.activeGame) this.activeGame.destroy();
    this.activeMetadata = metadata;
    this.verticalLayout = this.shouldUseVerticalLayout();
    this.elements.home.hidden = true;
    this.elements.game.hidden = false;
    this.elements.game.style.setProperty('--game-accent', metadata.accent);
    this.elements.gameTitle.textContent = metadata.name;
    this.elements.gameKicker.textContent = `ARCADE DUO / ${metadata.number}`;
    this.elements.canvas.setAttribute('aria-label', `${metadata.name}: Spielbereich für zwei Spieler`);
    this.elements.touchControls.hidden = !(this.touchDevice && metadata.touchMode === 'joystick');
    this.elements.scores.forEach((score) => { score.textContent = '0'; });
    this.previousScores = [0, 0];
    this.uiKey = '';
    this.accumulator = 0;
    this.updatePlayerNames(false);

    this.activeGame = new metadata.GameClass({
      canvas: this.elements.canvas,
      input: this.input,
      audio: this.audio,
      targetScore: metadata.targetScore,
      reducedMotion: this.reducedMotion,
      vertical: this.verticalLayout,
      onEvent: (event) => this.onGameEvent(event),
    });
    this.input.enabled = true;
    this.input.reset();
    this.joysticks.forEach((joystick) => joystick.reset());
    this.applyGameOrientation(false);
    document.title = `${metadata.name} — Arcade Duo`;
    this.syncUI(true);
    window.scrollTo({ top: 0, behavior: this.reducedMotion ? 'auto' : 'smooth' });
  }

  async enterMobileLandscape() {
    if (!isPhoneViewport(this.phoneDevice, window.innerWidth, window.innerHeight)) return;
    const requestId = ++this.landscapeRequestId;
    const hadFullscreen = Boolean(document.fullscreenElement);
    this.mobileLandscapeActive = true;
    this.elements.game.classList.add('mobile-match-active');
    document.body.classList.add('mobile-match-active');
    this.elements.rotateHint.hidden = true;
    clearTimeout(this.rotateHintTimer);
    const result = await requestLandscapeOrientation(document, window.screen);
    if (requestId !== this.landscapeRequestId || !this.mobileLandscapeActive) {
      if (result.fullscreen && !hadFullscreen && document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        try {
          const exit = document.exitFullscreen();
          exit?.catch?.(() => {});
        } catch {}
      }
      return;
    }
    this.mobileFullscreen = result.fullscreen && (this.mobileFullscreen || !hadFullscreen);
    this.onViewportChange();
    this.scheduleRotateHint();
  }

  exitMobileLandscape() {
    const wasActive = this.mobileLandscapeActive;
    this.landscapeRequestId += 1;
    this.mobileLandscapeActive = false;
    clearTimeout(this.rotateHintTimer);
    this.rotateHintTimer = null;
    this.elements.rotateHint.hidden = true;
    this.elements.game.classList.remove('mobile-match-active');
    document.body.classList.remove('mobile-match-active');
    if (this.mobileFullscreen && document.fullscreenElement && typeof document.exitFullscreen === 'function') {
      try {
        const exit = document.exitFullscreen();
        exit?.catch?.(() => {});
      } catch {}
    }
    if (wasActive) {
      try {
        const unlock = window.screen.orientation?.unlock?.();
        unlock?.catch?.(() => {});
      } catch {}
    }
    this.mobileFullscreen = false;
  }

  scheduleRotateHint() {
    clearTimeout(this.rotateHintTimer);
    this.rotateHintTimer = setTimeout(() => {
      if (document.body.classList.contains('mobile-match-active') && window.innerHeight > window.innerWidth) {
        this.elements.rotateHint.hidden = false;
      }
    }, 700);
  }

  shouldUseVerticalLayout() {
    return this.phoneDevice && window.innerWidth <= 820 && window.innerHeight > window.innerWidth;
  }

  onViewportChange() {
    if (this.viewportFrame) return;
    this.viewportFrame = requestAnimationFrame(() => {
      this.viewportFrame = null;
      if (window.innerWidth >= window.innerHeight) this.elements.rotateHint.hidden = true;
      const vertical = this.shouldUseVerticalLayout();
      if (vertical !== this.verticalLayout) {
        this.verticalLayout = vertical;
        if (this.activeMetadata) this.applyGameOrientation();
      } else {
        this.activeGame?.resize();
      }
    });
  }

  applyGameOrientation(refreshOverlay = true) {
    if (!this.activeMetadata) return;
    const metadata = this.activeMetadata;
    const vertical = this.verticalLayout;
    this.elements.game.classList.toggle('mobile-versus', vertical);
    this.elements.game.classList.toggle('joystick-game', metadata.touchMode === 'joystick');
    this.elements.canvasShell.classList.toggle('vertical-game', vertical);
    this.elements.canvasShell.style.setProperty('--game-ratio', vertical ? metadata.verticalRatio : metadata.ratio);
    this.elements.controlTip.querySelector('span').textContent = this.getActiveControlTip();
    this.activeGame?.setVertical(vertical);
    this.joysticks.forEach((joystick, player) => joystick.setRotated(vertical && player === 1));
    this.updateControlLegend();
    if (refreshOverlay) this.syncUI(true);
  }

  getActiveControlTip() {
    if (!this.activeMetadata) return '';
    if (!this.phoneDevice) return this.activeMetadata.controlTip;
    return this.verticalLayout ? this.activeMetadata.mobileControlTip : this.activeMetadata.landscapeControlTip;
  }

  getActiveControls() {
    if (!this.activeMetadata) return [];
    if (!this.phoneDevice) return this.activeMetadata.players;
    return this.verticalLayout ? this.activeMetadata.mobilePlayers : this.activeMetadata.landscapePlayers;
  }

  updateControlLegend() {
    this.getActiveControls().forEach((controls, player) => {
      this.elements.playerControls[player].textContent = controls.short;
      this.elements.legendControls[player].textContent = controls.summary;
      const group = this.elements.keyGroups[player];
      group.innerHTML = '';
      controls.keys.forEach((key) => {
        const keyboardKey = document.createElement('kbd');
        keyboardKey.textContent = key;
        group.append(keyboardKey);
      });
    });
  }

  updatePlayerNames(store = true) {
    this.playerNames = this.playerNames.map((name, index) => name.trim().slice(0, 12) || `Spieler ${index + 1}`);
    this.playerNames.forEach((name, player) => {
      this.elements.names[player].textContent = name;
      this.elements.legends[player].textContent = name;
    });
    if (store) writeStorage(STORAGE_NAMES, JSON.stringify(this.playerNames));
  }

  updateSoundButton() {
    const enabled = this.audio.enabled;
    this.elements.sound.innerHTML = `<svg class="icon"><use href="#icon-${enabled ? 'sound' : 'muted'}"></use></svg>`;
    this.elements.sound.setAttribute('aria-label', enabled ? 'Ton ausschalten' : 'Ton einschalten');
    this.elements.sound.style.color = enabled ? 'var(--lime)' : '';
  }

  showHelp() {
    this.audio.play('click');
    this.activeGame?.pause();
    this.input.reset();
    this.input.enabled = false;
    document.body.classList.add('modal-open');
    if (typeof this.elements.help.showModal === 'function') this.elements.help.showModal();
    else this.elements.help.setAttribute('open', '');
  }

  togglePause() {
    if (!this.activeGame) return;
    if (this.activeGame.match.state === 'paused') {
      this.activeGame.resume();
      this.elements.canvas.focus({ preventScroll: true });
    } else {
      this.activeGame.pause();
    }
  }

  onGameEvent(event) {
    if (event.type === 'go') this.showToast('LOS!');
    if (event.type === 'state' || event.type === 'start') this.syncUI();
  }

  showToast(text) {
    clearTimeout(this.toastTimer);
    const toast = this.elements.toast;
    toast.textContent = text;
    toast.hidden = false;
    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');
    this.toastTimer = setTimeout(() => {
      toast.hidden = true;
      toast.classList.remove('show');
    }, 720);
  }

  formatMessage(message) {
    return message
      .split('Spieler 1').join(this.playerNames[0])
      .split('Spieler 2').join(this.playerNames[1]);
  }

  syncUI(force = false) {
    if (!this.activeGame || !this.activeMetadata) return;
    const snapshot = this.activeGame.match.getSnapshot();
    const key = JSON.stringify([snapshot.state, snapshot.scores, snapshot.targetScore, snapshot.round, snapshot.winner, snapshot.countdownValue, snapshot.message]);
    if (!force && key === this.uiKey) return;
    const previousKey = this.uiKey;
    this.uiKey = key;

    snapshot.scores.forEach((score, player) => {
      const element = this.elements.scores[player];
      element.textContent = String(score);
      if (!force && score !== this.previousScores[player]) {
        element.classList.remove('pop');
        void element.offsetWidth;
        element.classList.add('pop');
      }
    });
    this.previousScores = [...snapshot.scores];
    this.elements.matchLabel.textContent = `FIRST TO ${snapshot.targetScore}`;
    this.elements.roundLabel.textContent = `RUNDE ${snapshot.round}`;

    const canPause = ['countdown', 'playing', 'roundOver', 'paused'].includes(snapshot.state);
    this.elements.pause.disabled = !canPause;
    this.elements.pause.querySelector('span').textContent = snapshot.state === 'paused' ? 'Weiter' : 'Pause';
    this.elements.pause.querySelector('use').setAttribute('href', snapshot.state === 'paused' ? '#icon-play' : '#icon-pause');
    this.elements.pause.setAttribute('aria-label', snapshot.state === 'paused' ? 'Spiel fortsetzen' : 'Spiel pausieren');

    const showRoundMessage = snapshot.state === 'roundOver' && snapshot.message;
    this.elements.roundMessage.hidden = !showRoundMessage;
    if (showRoundMessage) this.elements.roundMessage.textContent = this.formatMessage(snapshot.message);

    if (snapshot.state === 'ready') this.renderReadyOverlay(snapshot);
    else if (snapshot.state === 'countdown') this.renderCountdownOverlay(snapshot);
    else if (snapshot.state === 'paused') this.renderPauseOverlay(snapshot);
    else if (snapshot.state === 'matchOver') this.renderMatchOverOverlay(snapshot);
    else {
      this.elements.overlay.className = 'game-overlay';
      this.elements.overlay.innerHTML = '';
    }

    if (!force && previousKey && snapshot.state === 'playing' && !snapshot.message) {
      this.elements.roundMessage.hidden = true;
    }
  }

  renderReadyOverlay(snapshot) {
    const metadata = this.activeMetadata;
    const controls = this.getActiveControls();
    const placementNote = !this.phoneDevice
      ? ''
      : this.verticalLayout
        ? '<div class="mobile-placement-note"><strong>SPIELER 2</strong> oben an der Kamera · <strong>SPIELER 1</strong> unten am Ladeanschluss</div>'
        : '<div class="mobile-placement-note"><strong>SPIELER 1</strong> links · <strong>SPIELER 2</strong> rechts · nach dem Start großes Vollbild-Querformat</div>';
    const targetButtons = metadata.targetOptions.map((target) => `
      <button class="target-option ${target === snapshot.targetScore ? 'active' : ''}" data-target="${target}" aria-pressed="${target === snapshot.targetScore}">${target}</button>
    `).join('');
    this.elements.overlay.className = 'game-overlay';
    this.elements.overlay.innerHTML = `
      <div class="overlay-card">
        <span class="overlay-eyebrow">${metadata.name.toUpperCase()} / LOKALES MATCH</span>
        <h2>Bereit fürs Duell?</h2>
        <p>${metadata.description}</p>
        ${placementNote}
        <div class="match-setup">
          <div class="name-fields">
            <label class="name-field"><span>SPIELER 1</span><input data-player-name="0" value="${escapeHtml(this.playerNames[0])}" maxlength="12" autocomplete="off" /></label>
            <label class="name-field"><span>SPIELER 2</span><input data-player-name="1" value="${escapeHtml(this.playerNames[1])}" maxlength="12" autocomplete="off" /></label>
          </div>
          <div class="target-picker"><span>MATCH BIS</span><div class="target-options">${targetButtons}</div></div>
        </div>
        <div class="overlay-controls">
          <div class="overlay-control"><strong>SPIELER 1</strong><span>${controls[0].detail}</span></div>
          <div class="overlay-control"><strong>SPIELER 2</strong><span>${controls[1].detail}</span></div>
        </div>
        <div class="overlay-actions"><button class="button button-primary" data-overlay-action="start"><svg class="icon"><use href="#icon-play"></use></svg>Match starten<svg class="icon"><use href="#icon-arrow"></use></svg></button></div>
        <span class="overlay-note">${this.phoneDevice ? (this.verticalLayout ? 'Direkter Touch ohne Glättung · Gerät hochkant zwischen euch halten' : 'Vollbild-Querformat · direkter Touch ohne Glättung') : 'ESC pausiert · Auf Touch-Geräten direkt im Spielfeld steuern'}</span>
      </div>
    `;
  }

  renderCountdownOverlay(snapshot) {
    this.elements.overlay.className = 'game-overlay countdown';
    this.elements.overlay.innerHTML = `
      <div class="countdown-display">
        <span class="countdown-number">${snapshot.countdownValue ?? ''}</span>
        <span class="countdown-label">MACHT EUCH BEREIT</span>
      </div>
    `;
  }

  renderPauseOverlay(snapshot) {
    this.elements.overlay.className = 'game-overlay';
    this.elements.overlay.innerHTML = `
      <div class="overlay-card pause-card">
        <span class="overlay-icon"><svg class="icon"><use href="#icon-pause"></use></svg></span>
        <span class="overlay-eyebrow">MATCH UNTERBROCHEN</span>
        <h2>Kurz durchatmen.</h2>
        <p>Der aktuelle Spielstand bleibt genau hier stehen.</p>
        <div class="final-score"><span>${snapshot.scores[0]}</span><i>:</i><span>${snapshot.scores[1]}</span></div>
        <div class="overlay-actions">
          <button class="button button-primary" data-overlay-action="resume"><svg class="icon"><use href="#icon-play"></use></svg>Weiter</button>
          <button class="button button-ghost" data-overlay-action="restart">Neustart</button>
          <button class="button button-ghost" data-overlay-action="home">Beenden</button>
        </div>
        <span class="overlay-note">Mit ESC oder P geht es direkt weiter.</span>
      </div>
    `;
  }

  renderMatchOverOverlay(snapshot) {
    const winner = snapshot.winner ?? 0;
    const winnerName = escapeHtml(this.playerNames[winner]);
    this.elements.overlay.className = 'game-overlay';
    this.elements.overlay.innerHTML = `
      <div class="overlay-card winner-card">
        <span class="overlay-icon winner-trophy"><svg class="icon"><use href="#icon-trophy"></use></svg></span>
        <span class="overlay-eyebrow">MATCH BEENDET / ${this.activeMetadata.name.toUpperCase()}</span>
        <h2><span class="winner-name">${winnerName}</span> gewinnt!</h2>
        <p>Ein verdienter Sieg. Die Revanche wartet schon.</p>
        <div class="final-score"><span>${snapshot.scores[0]}</span><i>:</i><span>${snapshot.scores[1]}</span></div>
        <div class="overlay-actions">
          <button class="button button-primary" data-overlay-action="restart"><svg class="icon"><use href="#icon-play"></use></svg>Revanche</button>
          <button class="button button-ghost" data-overlay-action="home">Spielauswahl</button>
        </div>
        <span class="overlay-note">Tipp: Der Verlierer darf beim nächsten Match die Musik auswählen.</span>
      </div>
    `;
  }

  loop(now) {
    const frameTime = Math.min(0.05, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    if (this.activeGame) {
      if (this.activeGame.match.state === 'paused') {
        this.accumulator = 0;
        this.input.endFrame();
      } else {
        this.accumulator += frameTime;
        let steps = 0;
        while (this.accumulator >= FIXED_STEP && steps < 6) {
          this.activeGame.update(FIXED_STEP);
          this.input.endFrame();
          this.accumulator -= FIXED_STEP;
          steps += 1;
        }
        if (steps === 6) this.accumulator = 0;
      }
      this.activeGame.render();
      this.syncUI();
    } else {
      this.input.endFrame();
    }
    requestAnimationFrame(this.loop);
  }
}

new ArcadeApp();
