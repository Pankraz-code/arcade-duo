import { AirHockeyGame } from './air-hockey.js';
import { TableTennisGame } from './table-tennis.js';
import { RingRushGame } from './ring-rush.js';

export const GAMES = [
  {
    id: 'air-hockey',
    number: '01',
    name: 'Air Hockey',
    accent: '#c8ff5a',
    ratio: '1000 / 620',
    verticalRatio: '620 / 1000',
    targetScore: 7,
    targetOptions: [5, 7, 11],
    description: 'Bewege deinen Schläger, erzeuge Schwung und schieße den Puck an deinem Gegner vorbei ins Tor.',
    GameClass: AirHockeyGame,
    touchMode: 'drag',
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
    id: 'table-tennis',
    number: '02',
    name: 'Tischtennis',
    accent: '#62e6f5',
    ratio: '1100 / 620',
    verticalRatio: '620 / 1100',
    targetScore: 7,
    targetOptions: [5, 7, 11],
    description: 'Halte den Ball im Spiel. Treffpunkt und Schlägerbewegung bestimmen Winkel und Tempo.',
    GameClass: TableTennisGame,
    touchMode: 'drag',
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
    id: 'ring-rush',
    number: '03',
    name: 'Ring Rush',
    accent: '#9486ff',
    ratio: '1000 / 650',
    verticalRatio: '650 / 1000',
    targetScore: 5,
    targetOptions: [3, 5, 7],
    description: 'Stoße deinen Gegner aus dem Ring. Der Dash gibt dir kurz extra Tempo und mehr Impuls.',
    GameClass: RingRushGame,
    touchMode: 'joystick',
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
];

export function getGame(id) {
  return GAMES.find((game) => game.id === id);
}
