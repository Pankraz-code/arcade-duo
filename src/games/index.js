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
    targetScore: 7,
    targetOptions: [5, 7, 11],
    description: 'Bewege deinen Schläger, erzeuge Schwung und schieße den Puck an deinem Gegner vorbei ins Tor.',
    GameClass: AirHockeyGame,
    touchMode: 'drag',
    controlTip: 'Auf Touch-Geräten: Schläger auf der eigenen Hälfte ziehen',
    players: [
      { short: 'WASD', summary: 'WASD · Schläger bewegen', detail: 'W A S D zum Bewegen', keys: ['W', 'A', 'S', 'D'] },
      { short: 'PFEILTASTEN', summary: 'Pfeiltasten · Schläger bewegen', detail: 'Pfeiltasten zum Bewegen', keys: ['↑', '←', '↓', '→'] },
    ],
  },
  {
    id: 'table-tennis',
    number: '02',
    name: 'Tischtennis',
    accent: '#62e6f5',
    ratio: '1100 / 620',
    targetScore: 7,
    targetOptions: [5, 7, 11],
    description: 'Halte den Ball im Spiel. Treffpunkt und Schlägerbewegung bestimmen Winkel und Tempo.',
    GameClass: TableTennisGame,
    touchMode: 'drag',
    controlTip: 'Auf Touch-Geräten: auf der eigenen Seite auf und ab ziehen',
    players: [
      { short: 'W / S', summary: 'W / S · Auf und ab', detail: 'W und S zum Bewegen', keys: ['W', 'S'] },
      { short: '↑ / ↓', summary: 'Pfeiltasten · Auf und ab', detail: '↑ und ↓ zum Bewegen', keys: ['↑', '↓'] },
    ],
  },
  {
    id: 'ring-rush',
    number: '03',
    name: 'Ring Rush',
    accent: '#9486ff',
    ratio: '1000 / 650',
    targetScore: 5,
    targetOptions: [3, 5, 7],
    description: 'Stoße deinen Gegner aus dem Ring. Der Dash gibt dir kurz extra Tempo und mehr Impuls.',
    GameClass: RingRushGame,
    touchMode: 'joystick',
    controlTip: 'Auf Touch-Geräten: Joysticks bewegen und DASH antippen',
    players: [
      { short: 'WASD + F', summary: 'WASD bewegen · F für Dash', detail: 'WASD bewegen · F = Dash', keys: ['W', 'A', 'S', 'D', 'F'] },
      { short: 'PFEILE + ENTER', summary: 'Pfeile bewegen · Enter für Dash', detail: 'Pfeile bewegen · Enter = Dash', keys: ['↑', '←', '↓', '→', '↵'] },
    ],
  },
];

export function getGame(id) {
  return GAMES.find((game) => game.id === id);
}
