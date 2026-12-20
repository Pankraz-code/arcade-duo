import { AirHockeyGame } from './air-hockey.js';
import { TableTennisGame } from './table-tennis.js';
import { RingRushGame } from './ring-rush.js';
import { LaserDuelGame } from './laser-duel.js';
import { CoinClashGame } from './coin-clash.js';
import { ReflexClashGame } from './reflex-clash.js';
import { PrecisionPulseGame } from './precision-pulse.js';
import { SnakeDuelGame } from './snake-duel.js';
import { BalloonVolleyGame } from './balloon-volley.js';
import { FourWinsGame } from './four-wins.js';

export const GAMES = [
  {
    id: 'air-hockey', number: '01', name: 'Air Hockey', accent: '#c8ff5a', featured: true,
    ratio: '1000 / 620', verticalRatio: '620 / 1000', targetScore: 7, targetOptions: [5, 7, 11],
    description: 'Bewege deinen Schläger, erzeuge Schwung und schieße den Puck an deinem Gegner vorbei ins Tor.',
    GameClass: AirHockeyGame, touchMode: 'drag',
    controlTip: 'Auf Touch-Geräten: Schläger auf der eigenen Hälfte ziehen',
    mobileControlTip: 'Spieler 2 oben · Spieler 1 unten · direkter Touch ohne Glättung',
    landscapeControlTip: 'Vollbild-Querformat · Spieler 1 links · Spieler 2 rechts',
    players: [
      { short: 'WASD', summary: 'WASD · Schläger bewegen', detail: 'W A S D zum Bewegen', keys: ['W', 'A', 'S', 'D'] },
      { short: 'PFEILTASTEN', summary: 'Pfeiltasten · Schläger bewegen', detail: 'Pfeiltasten zum Bewegen', keys: ['↑', '←', '↓', '→'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / TOUCH', summary: 'Unten am Ladeanschluss · direkt ziehen', detail: 'Unten: eigene Hälfte berühren und direkt ziehen', keys: [] },
      { short: 'OBEN / TOUCH', summary: 'Oben an der Kamera · direkt ziehen', detail: 'Oben: eigene Hälfte berühren und direkt ziehen', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / TOUCH', summary: 'Links · Schläger direkt ziehen', detail: 'Links: eigene Hälfte berühren und direkt ziehen', keys: [] },
      { short: 'RECHTS / TOUCH', summary: 'Rechts · Schläger direkt ziehen', detail: 'Rechts: eigene Hälfte berühren und direkt ziehen', keys: [] },
    ],
  },
  {
    id: 'table-tennis', number: '02', name: 'Tischtennis', accent: '#62e6f5', featured: true,
    ratio: '1100 / 620', verticalRatio: '620 / 1100', targetScore: 7, targetOptions: [5, 7, 11],
    description: 'Halte den Ball im Spiel. Treffpunkt und Schlägerbewegung bestimmen Winkel und Tempo.',
    GameClass: TableTennisGame, touchMode: 'drag',
    controlTip: 'Auf Touch-Geräten: auf der eigenen Seite auf und ab ziehen',
    mobileControlTip: 'Spieler 2 oben · Spieler 1 unten · Schläger folgt direkt dem Finger',
    landscapeControlTip: 'Vollbild-Querformat · Spieler 1 links · Spieler 2 rechts',
    players: [
      { short: 'W / S', summary: 'W / S · Auf und ab', detail: 'W und S zum Bewegen', keys: ['W', 'S'] },
      { short: '↑ / ↓', summary: 'Pfeiltasten · Auf und ab', detail: '↑ und ↓ zum Bewegen', keys: ['↑', '↓'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / TOUCH', summary: 'Unten am Ladeanschluss · horizontal ziehen', detail: 'Unten: Schläger horizontal direkt führen', keys: [] },
      { short: 'OBEN / TOUCH', summary: 'Oben an der Kamera · horizontal ziehen', detail: 'Oben: Schläger horizontal direkt führen', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / TOUCH', summary: 'Links · Schläger auf und ab ziehen', detail: 'Links: Schläger auf und ab direkt führen', keys: [] },
      { short: 'RECHTS / TOUCH', summary: 'Rechts · Schläger auf und ab ziehen', detail: 'Rechts: Schläger auf und ab direkt führen', keys: [] },
    ],
  },
  {
    id: 'ring-rush', number: '03', name: 'Ring Rush', accent: '#9486ff', featured: true,
    ratio: '1000 / 650', verticalRatio: '650 / 1000', targetScore: 5, targetOptions: [3, 5, 7],
    description: 'Stoße deinen Gegner aus dem Ring. Der Dash gibt dir kurz extra Tempo und mehr Impuls.',
    GameClass: RingRushGame, touchMode: 'joystick',
    controlTip: 'Auf Touch-Geräten: Joysticks bewegen und DASH antippen',
    mobileControlTip: 'Spieler 2 oben mit gedrehtem Joystick · Spieler 1 unten',
    landscapeControlTip: 'Vollbild-Querformat · Joysticks in den unteren Ecken',
    players: [
      { short: 'WASD + F', summary: 'WASD bewegen · F für Dash', detail: 'WASD bewegen · F = Dash', keys: ['W', 'A', 'S', 'D', 'F'] },
      { short: 'PFEILE + ENTER', summary: 'Pfeile bewegen · Enter für Dash', detail: 'Pfeile bewegen · Enter = Dash', keys: ['↑', '←', '↓', '→', '↵'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / STICK', summary: 'Unten: Joystick + DASH', detail: 'Unten: Joystick bewegen · DASH antippen', keys: [] },
      { short: 'OBEN / STICK', summary: 'Oben: gedrehter Joystick + DASH', detail: 'Oben: gedrehten Joystick + DASH nutzen', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / STICK', summary: 'Links unten: Joystick + DASH', detail: 'Links unten: Joystick bewegen · DASH antippen', keys: [] },
      { short: 'RECHTS / STICK', summary: 'Rechts unten: Joystick + DASH', detail: 'Rechts unten: Joystick bewegen · DASH antippen', keys: [] },
    ],
  },
  {
    id: 'laser-duel', number: '04', name: 'Laser Duel', accent: '#62e6f5', featured: false,
    ratio: '1000 / 620', verticalRatio: '620 / 1000', targetScore: 5, targetOptions: [3, 5, 7],
    description: 'Weiche den Laserstrahlen aus. Deine Schiffe feuern automatisch und leicht versetzt auf den Gegner.',
    GameClass: LaserDuelGame, touchMode: 'drag', icon: 'icon-laser', cardTag: 'ACTION', cardDuration: '2–4 MIN', cardSkill: 'AUSWEICHEN',
    controlTip: 'Schiff direkt bewegen · automatisches Feuer', mobileControlTip: 'Oben und unten ausweichen · automatisches Feuer',
    landscapeControlTip: 'Links und rechts ausweichen · automatisches Feuer',
    touchHelp: 'Schiff auf der eigenen Hälfte direkt ziehen. Das Feuer läuft automatisch.',
    players: [
      { short: 'WASD', summary: 'WASD · Ausweichen', detail: 'WASD bewegen · automatisches Feuer', keys: ['W', 'A', 'S', 'D'] },
      { short: 'PFEILE', summary: 'Pfeile · Ausweichen', detail: 'Pfeiltasten bewegen · automatisches Feuer', keys: ['↑', '←', '↓', '→'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / TOUCH', summary: 'Unten: Schiff direkt bewegen', detail: 'Unten: Schiff ziehen · Feuer automatisch', keys: [] },
      { short: 'OBEN / TOUCH', summary: 'Oben: Schiff direkt bewegen', detail: 'Oben: Schiff ziehen · Feuer automatisch', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / TOUCH', summary: 'Links: Schiff direkt bewegen', detail: 'Links: Schiff ziehen · Feuer automatisch', keys: [] },
      { short: 'RECHTS / TOUCH', summary: 'Rechts: Schiff direkt bewegen', detail: 'Rechts: Schiff ziehen · Feuer automatisch', keys: [] },
    ],
  },
  {
    id: 'coin-clash', number: '05', name: 'Coin Clash', accent: '#ffd166', featured: false,
    ratio: '1000 / 620', verticalRatio: '620 / 1000', targetScore: 10, targetOptions: [5, 10, 15],
    description: 'Sammle mehr goldene Münzen als dein Gegenüber. Neue Münzen erscheinen sofort nach jeder Einsammlung.',
    GameClass: CoinClashGame, touchMode: 'drag', icon: 'icon-coin', cardTag: 'SAMMELN', cardDuration: '2–3 MIN', cardSkill: 'FLINKHEIT',
    controlTip: 'Figur direkt bewegen und Münzen einsammeln', mobileControlTip: 'Oben und unten Münzen sammeln',
    landscapeControlTip: 'Links und rechts Münzen sammeln', touchHelp: 'Figur auf der eigenen Hälfte ziehen und über Münzen fahren.',
    players: [
      { short: 'WASD', summary: 'WASD · Münzen sammeln', detail: 'WASD bewegen und Münzen einsammeln', keys: ['W', 'A', 'S', 'D'] },
      { short: 'PFEILE', summary: 'Pfeile · Münzen sammeln', detail: 'Pfeiltasten bewegen und Münzen einsammeln', keys: ['↑', '←', '↓', '→'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / TOUCH', summary: 'Unten: Münzen sammeln', detail: 'Unten: Figur direkt über Münzen ziehen', keys: [] },
      { short: 'OBEN / TOUCH', summary: 'Oben: Münzen sammeln', detail: 'Oben: Figur direkt über Münzen ziehen', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / TOUCH', summary: 'Links: Münzen sammeln', detail: 'Links: Figur direkt über Münzen ziehen', keys: [] },
      { short: 'RECHTS / TOUCH', summary: 'Rechts: Münzen sammeln', detail: 'Rechts: Figur direkt über Münzen ziehen', keys: [] },
    ],
  },
  {
    id: 'reflex-clash', number: '06', name: 'Reflex Clash', accent: '#ff7b6e', featured: false,
    ratio: '1000 / 620', verticalRatio: '620 / 1000', targetScore: 5, targetOptions: [3, 5, 7],
    description: 'Warte auf JETZT und reagiere sofort. Wer zu früh drückt, schenkt dem Gegner den Punkt.',
    GameClass: ReflexClashGame, touchMode: 'drag', icon: 'icon-bolt', cardTag: 'REFLEX', cardDuration: '1–3 MIN', cardSkill: 'REAKTION',
    controlTip: 'Auf JETZT mit F oder Enter reagieren', mobileControlTip: 'Auf JETZT auf der eigenen Hälfte tippen',
    landscapeControlTip: 'Auf JETZT links oder rechts tippen', touchHelp: 'Sobald JETZT erscheint, auf der eigenen Hälfte tippen. Fehlstart gibt einen Punkt ab.',
    players: [
      { short: 'F / SPACE', summary: 'F oder Space · reagieren', detail: 'F oder Space sobald JETZT erscheint', keys: ['F', 'SPACE'] },
      { short: 'ENTER', summary: 'Enter · reagieren', detail: 'Enter sobald JETZT erscheint', keys: ['ENTER'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / TAP', summary: 'Unten: auf JETZT tippen', detail: 'Unten: bei JETZT auf die eigene Hälfte tippen', keys: [] },
      { short: 'OBEN / TAP', summary: 'Oben: auf JETZT tippen', detail: 'Oben: bei JETZT auf die eigene Hälfte tippen', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / TAP', summary: 'Links: auf JETZT tippen', detail: 'Links: bei JETZT auf die eigene Hälfte tippen', keys: [] },
      { short: 'RECHTS / TAP', summary: 'Rechts: auf JETZT tippen', detail: 'Rechts: bei JETZT auf die eigene Hälfte tippen', keys: [] },
    ],
  },
  {
    id: 'precision-pulse', number: '07', name: 'Precision Pulse', accent: '#c8ff5a', featured: false,
    ratio: '1000 / 620', verticalRatio: '620 / 1000', targetScore: 5, targetOptions: [3, 5, 7],
    description: 'Stoppe den rasenden Marker in der Zielmitte. Nach einem Versuch pro Spieler gewinnt die bessere Genauigkeit.',
    GameClass: PrecisionPulseGame, touchMode: 'drag', icon: 'icon-pulse', cardTag: 'PRECISION', cardDuration: '2–3 MIN', cardSkill: 'TIMING',
    controlTip: 'Marker mit F oder Enter in der Mitte stoppen', mobileControlTip: 'Marker auf der eigenen Hälfte stoppen',
    landscapeControlTip: 'Marker links oder rechts stoppen', touchHelp: 'Jeder Spieler stoppt einmal. Tippe auf der eigenen Hälfte, wenn der Marker in der Mitte ist.',
    players: [
      { short: 'F / SPACE', summary: 'F oder Space · stoppen', detail: 'F oder Space zum Stoppen des Markers', keys: ['F', 'SPACE'] },
      { short: 'ENTER', summary: 'Enter · stoppen', detail: 'Enter zum Stoppen des Markers', keys: ['ENTER'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / TAP', summary: 'Unten: Marker stoppen', detail: 'Unten: einmal auf die eigene Hälfte tippen', keys: [] },
      { short: 'OBEN / TAP', summary: 'Oben: Marker stoppen', detail: 'Oben: einmal auf die eigene Hälfte tippen', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / TAP', summary: 'Links: Marker stoppen', detail: 'Links: einmal auf die eigene Hälfte tippen', keys: [] },
      { short: 'RECHTS / TAP', summary: 'Rechts: Marker stoppen', detail: 'Rechts: einmal auf die eigene Hälfte tippen', keys: [] },
    ],
  },
  {
    id: 'snake-duel', number: '08', name: 'Snake Duel', accent: '#7dff9b', featured: false,
    ratio: '960 / 640', verticalRatio: '640 / 960', targetScore: 5, targetOptions: [3, 5, 7],
    description: 'Sammle Futter, werde länger und vermeide Wände, dich selbst und die Schlange deines Gegners.',
    GameClass: SnakeDuelGame, touchMode: 'drag', icon: 'icon-snake', cardTag: 'RETRO', cardDuration: '2–5 MIN', cardSkill: 'STRATEGIE',
    controlTip: 'Richtung mit WASD oder Pfeilen ändern', mobileControlTip: 'Auf der eigenen Hälfte wischen',
    landscapeControlTip: 'Links oder rechts wischen', touchHelp: 'Auf der eigenen Hälfte in die neue Richtung wischen.',
    players: [
      { short: 'WASD', summary: 'WASD · Richtung', detail: 'WASD zum Ändern der Richtung', keys: ['W', 'A', 'S', 'D'] },
      { short: 'PFEILE', summary: 'Pfeile · Richtung', detail: 'Pfeiltasten zum Ändern der Richtung', keys: ['↑', '←', '↓', '→'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / SWIPE', summary: 'Unten: Richtung wischen', detail: 'Unten: auf der eigenen Hälfte wischen', keys: [] },
      { short: 'OBEN / SWIPE', summary: 'Oben: Richtung wischen', detail: 'Oben: auf der eigenen Hälfte wischen', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / SWIPE', summary: 'Links: Richtung wischen', detail: 'Links: auf der eigenen Hälfte wischen', keys: [] },
      { short: 'RECHTS / SWIPE', summary: 'Rechts: Richtung wischen', detail: 'Rechts: auf der eigenen Hälfte wischen', keys: [] },
    ],
  },
  {
    id: 'balloon-volley', number: '09', name: 'Balloon Volley', accent: '#ff9fb2', featured: false,
    ratio: '1100 / 620', verticalRatio: '620 / 1100', targetScore: 7, targetOptions: [5, 7, 11],
    description: 'Halte den Ballon mit Gravitation über dem Netz. Landet er auf deiner Seite, punktet der Gegner.',
    GameClass: BalloonVolleyGame, touchMode: 'drag', icon: 'icon-balloon', cardTag: 'PHYSIK', cardDuration: '2–4 MIN', cardSkill: 'BALLGEFÜHL',
    controlTip: 'Schläger auf und ab bewegen', mobileControlTip: 'Oben und unten den Schläger direkt führen',
    landscapeControlTip: 'Links und rechts den Schläger direkt führen', touchHelp: 'Schläger auf der eigenen Seite direkt ziehen und den Ballon hochhalten.',
    players: [
      { short: 'W / S', summary: 'W / S · Schläger', detail: 'W und S zum Bewegen des Schlägers', keys: ['W', 'S'] },
      { short: '↑ / ↓', summary: 'Pfeile · Schläger', detail: '↑ und ↓ zum Bewegen des Schlägers', keys: ['↑', '↓'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / TOUCH', summary: 'Unten: Schläger direkt führen', detail: 'Unten: Schläger horizontal direkt führen', keys: [] },
      { short: 'OBEN / TOUCH', summary: 'Oben: Schläger direkt führen', detail: 'Oben: Schläger horizontal direkt führen', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / TOUCH', summary: 'Links: Schläger direkt führen', detail: 'Links: Schläger auf und ab direkt führen', keys: [] },
      { short: 'RECHTS / TOUCH', summary: 'Rechts: Schläger direkt führen', detail: 'Rechts: Schläger auf und ab direkt führen', keys: [] },
    ],
  },
  {
    id: 'four-wins', number: '10', name: 'Vier Gewinnt', accent: '#62e6f5', featured: false,
    ratio: '1000 / 700', verticalRatio: '700 / 1000', targetScore: 3, targetOptions: [1, 3, 5],
    description: 'Setzt abwechselnd eure Scheiben ein. Wer zuerst vier in einer Reihe verbindet, gewinnt die Runde.',
    GameClass: FourWinsGame, touchMode: 'drag', icon: 'icon-grid', cardTag: 'STRATEGIE', cardDuration: '2–5 MIN', cardSkill: 'PLANUNG',
    controlTip: 'Abwechselnd eine Spalte wählen und Scheibe werfen', mobileControlTip: 'Abwechselnd Spalte antippen',
    landscapeControlTip: 'Abwechselnd Spalte antippen', touchHelp: 'Der aktive Spieler tippt eine Spalte an. Vier verbundene Scheiben gewinnen.',
    players: [
      { short: 'A/D + F', summary: 'A/D Spalte · F werfen', detail: 'A und D wählen die Spalte · F wirft', keys: ['A', 'D', 'F'] },
      { short: '←/→ + ENTER', summary: 'Pfeile Spalte · Enter werfen', detail: '← und → wählen die Spalte · Enter wirft', keys: ['←', '→', 'ENTER'] },
    ],
    mobilePlayers: [
      { short: 'UNTEN / ZUG', summary: 'Unten: bei eigenem Zug tippen', detail: 'Unten: bei eigenem Zug eine Spalte antippen', keys: [] },
      { short: 'OBEN / ZUG', summary: 'Oben: bei eigenem Zug tippen', detail: 'Oben: bei eigenem Zug eine Spalte antippen', keys: [] },
    ],
    landscapePlayers: [
      { short: 'LINKS / ZUG', summary: 'Links: bei eigenem Zug tippen', detail: 'Links: bei eigenem Zug eine Spalte antippen', keys: [] },
      { short: 'RECHTS / ZUG', summary: 'Rechts: bei eigenem Zug tippen', detail: 'Rechts: bei eigenem Zug eine Spalte antippen', keys: [] },
    ],
  },
];

export function getGame(id) {
  return GAMES.find((game) => game.id === id);
}
