# Arcade Duo

Ein hochwertiges, lokales 2-Spieler-Game-Center für den Browser. Zwei Spieler teilen sich einen Bildschirm und spielen **zehn verschiedene Arcade-Spiele** – ohne Login, Installation, externe Assets oder Game-Server.

## Spiele

### Air Hockey

Klassisches Puck-Duell mit impulsbasierten Schlägerkollisionen, Banden, Toren, Tempoverlust und visuellen Treffer-Effekten. Der Puck hat einen deutlich vergrößerten Radius von 24 Einheiten. Beide Schläger bleiben zuverlässig in ihrer eigenen Tabellenhälfte.

### Tischtennis

Schnelle Ballwechsel mit winkelabhängigen Rückschlägen. Der Treffpunkt auf dem Schläger und dessen Eigenbewegung beeinflussen die Flugbahn; mit jeder Rückkehr steigt das Tempo bis zur festgelegten Obergrenze.

### Ring Rush

Ein Sumo-Arcade-Duell mit Beschleunigung, Reibung, Dash-Cooldowns und Impuls-Kollisionen. Ziel ist es, den Gegner über die Ringkante zu befördern. Nach zehn Sekunden verengt sich der Ring, damit auch defensive Runden ein Ende finden. Ein großer leuchtender Pfeil zeigt stets die aktuelle Fahrtrichtung.

### Laser Duel

Automatisch feuernde Schiffe, leichte Zielstreuung und kontinuierliche Trefferwertung. Bewegung und Ausweichen erfolgen mit Tastatur oder direktem Touch.

### Coin Clash

Ein kontinuierliches Münzduell bis standardmäßig 10 Punkte. Gesammelte Münzen spawnen sofort an neuen Positionen nach.

### Reflex Clash

Reaktion auf ein zufälliges Startsignal inklusive Fehlstart-Erkennung und gemessener Reaktionszeit in Millisekunden.

### Precision Pulse

Ein oszillierender Marker wird pro Spieler genau einmal gestoppt. Die Nähe zur Zielmitte entscheidet die Runde.

### Snake Duel

Zwei Schlangen im gemeinsamen Grid mit Futter, Wachstum, steigendem Tempo und gleichzeitiger Crash-Auswertung.

### Balloon Volley

Ballon-Volleyball mit Gravitation, Auftrieb durch Schlägerkontakte und seitlichen Punktzonen.

### Vier Gewinnt

Rundenbasiertes Strategiespiel für zwei Personen mit Tastatur oder Touch, alternierenden Startspielern und Gewinnlinien-Animation.

## Funktionen

- Zehn vollständig spielbare Arcade-Spiele mit eigener Physik, Regeln und Wertung
- Lokaler Multiplayer für zwei Personen an einem Gerät
- Tastatur-, Maus- und Multi-Touch-Steuerung
- Direkte 1:1-Touch-Steuerung ohne Nachlauf oder Glättung
- Hochkant-Gegenüber-Modus mit Spieler 2 an der Kamera und Spieler 1 am Ladeanschluss
- Separater Countdown, Punkte, Runden und Siegerbildschirm für jedes Match
- Einstellbare Spielernamen und Matchlänge
- Pause per `Esc` oder `P`, automatisches Pausieren bei Tab-Wechsel und geöffneter Hilfe
- Direkt startbare Revanche
- Synthetisierte Web-Audio-Effekte ohne Audiodateien, dauerhaft stummschaltbar
- Responsive Canvas-Darstellung mit High-DPI-Unterstützung
- Partikel, Trails, Shockwaves und dezente Screen-Shakes
- Berücksichtigung von `prefers-reduced-motion`
- Speicherung von Namen und Sound-Einstellung lokal im Browser
- Keine Runtime-Abhängigkeiten und kein Build-Schritt

## Schnellstart

Vorausgesetzt wird Node.js 18 oder neuer.

```bash
npm run dev
```

Danach [http://127.0.0.1:4173](http://127.0.0.1:4173) öffnen. Ein anderer Port kann über die Umgebungsvariable `PORT` gesetzt werden:

```bash
PORT=8080 npm run dev
```

Der mitgelieferte Server bindet ausschließlich an `127.0.0.1` und dient nur der lokalen Entwicklung. Für die Bereitstellung auf einem statischen Hosting können `index.html`, `styles.css`, `assets/` und `src/` unverändert hochgeladen werden. Ein Node-Server ist im Betrieb nicht erforderlich.

## Steuerung

| Spiel | Spieler 1 | Spieler 2 | Touch |
| --- | --- | --- | --- |
| Air Hockey | `W` `A` `S` `D` | Pfeiltasten | Schläger auf der eigenen Hälfte ziehen |
| Tischtennis | `W` / `S` | `↑` / `↓` | Auf der eigenen Seite auf und ab ziehen |
| Ring Rush | `W` `A` `S` `D`, Dash mit `F` oder `Leertaste` | Pfeiltasten, Dash mit `Enter` | Zwei Joysticks und DASH-Buttons |
| Laser Duel | `W` `A` `S` `D` | Pfeiltasten | Schiff ziehen, automatisches Feuer |
| Coin Clash | `W` `A` `S` `D` | Pfeiltasten | Figur über Münzen ziehen |
| Reflex Clash | `F` oder `Leertaste` | `Enter` | Bei JETZT auf der eigenen Hälfte tippen |
| Precision Pulse | `F` oder `Leertaste` | `Enter` | Einmal auf der eigenen Hälfte tippen |
| Snake Duel | `W` `A` `S` `D` | Pfeiltasten | Auf der eigenen Hälfte wischen |
| Balloon Volley | `W` / `S` | `↑` / `↓` | Schläger auf der eigenen Seite ziehen |
| Vier Gewinnt | `A` / `D` + `F` | `←` / `→` + `Enter` | Bei eigenem Zug eine Spalte antippen |

### Handy im Gegenüber-Modus

Auf Phone-Geräten im Hochformat wird das Spielfeld automatisch hochkant ausgerichtet. **Spieler 2 sitzt oben an der Kamera, Spieler 1 unten am Ladeanschluss.** Punktanzeigen und Controls sind den jeweiligen Geräteseiten zugeordnet. Air Hockey und Tischtennis folgen jedem Finger ohne Glättung direkt 1:1. Bei Ring Rush liegt der obere Joystick für Spieler 2 um 180° gedreht oben, der Joystick für Spieler 1 unten; beide reagieren ohne spürbare Anlaufzeit und stoppen beim Loslassen sofort. Beim Drehen des Geräts wechselt die Anwendung automatisch zwischen Hoch- und Querformat. Die PC-Steuerung bleibt unverändert.

### Großes Handy-Querformat nach dem Start

Beim Antippen von **Match starten** oder **Revanche** auf Phone-Größen fordert die App Fullscreen und – sofern der Browser dies unterstützt – eine Sperre im Querformat an. Das Canvas füllt anschließend den gesamten verfügbaren Bildschirm; Punktstände und Ring-Rush-Controls liegen kompakt an den Rändern. Unterstützt der Browser die automatische Drehung nicht, erscheint ein Hinweis, das Handy seitlich zu halten. Sobald das Querformat erreicht ist, gilt ebenfalls das vollflächige Layout. Über **Spielauswahl** oder **Beenden** werden Fullscreen und Orientation Lock wieder gelöst. Auf dem PC – auch auf touchfähigen Laptops – werden weder Fullscreen noch die Display-Ausrichtung verändert.

Allgemein:

- `Esc` oder `P`: Match pausieren beziehungsweise fortsetzen
- Hilfe öffnen: laufendes Match wird automatisch pausiert
- Namen und Matchlänge lassen sich vor dem ersten Aufschlag anpassen
- Air Hockey und Tischtennis: standardmäßig bis 5, 7 oder 11 Punkte
- Ring Rush, Laser Duel, Reflex Clash, Precision Pulse und Snake Duel: standardmäßig bis 3, 5 oder 7 Punkte
- Coin Clash: bis 5, 10 oder 15 Münzen; Balloon Volley: bis 5, 7 oder 11 Punkte
- Vier Gewinnt: bis 1, 3 oder 5 Rundengewinne

## Qualitätssicherung

```bash
npm test
npm run check
```

Die Test-Suite deckt Match-Zustände, Countdowns, Rundenwechsel, Siege, Pausen, Unentschieden, Vektormathematik, Kollisionen, Geschwindigkeitslimits, Schlägerbegrenzungen und Rückschlagwinkel ab. Laufzeit-Smoke-Tests initialisieren und rendern außerdem alle zehn Spiele und prüfen deren zentrale Regeln: Tore und Rauswürfe, Laser-Treffer, Münzen, Fehlstarts, Präzisionswertung, Snake-Wachstum und Crashes, Ballonpunkte sowie Vier-Gewinnt-Züge und Gewinnlinien. Zusätzlich abgesichert sind die Handy-Koordinaten, direkte Touch-Positionen, kontinuierliche Punktwertung und der sofortige Joystick-Stopp.

Das Check-Skript prüft die JavaScript-Syntax, doppelte und fehlende HTML-IDs, lokale Dateiverweise sowie die strukturelle Klammerbalance des CSS.

Zusätzlich wurde der lokale HTTP-Server mit `GET`-Anfragen für HTML, CSS, JavaScript und SVG sowie mit einem 404-Fall getestet.

## Projektstruktur

```text
assets/                 Favicon
scripts/check.mjs       Struktur- und Syntaxprüfungen
src/core/               Match-Logik, Physik, Input, Audio, Canvas und Effekte
src/games/              Die zehn Spiele, Direktsteuerung und ihr Katalog
src/main.js             Navigation, HUD, Dialoge, Touch und Spiel-Loop
tests/                  Unit- und Laufzeit-Smoke-Tests
index.html              zugängliche Anwendungsschale
server.mjs              lokaler Static-Server
styles.css              responsives Arcade-Design
```

## Technische Architektur

- **Fester Zeiten-Schritt:** Die Spielphysik läuft mit 120 Updates pro Sekunde und ist damit nicht von der Bildwiederholrate abhängig.
- **Getrennte Match-Logik:** Punkte, Countdowns, Pausen und Runden sind ohne DOM testbar.
- **Canvas 2D:** Alle Spiele und Effekte werden lokal gezeichnet; es werden keine Bild- oder Audio-Ressourcen nachgeladen.
- **Pointer Events:** Maus, Stift und mehrere gleichzeitige Touch-Kontakte verwenden dieselbe Eingablogik.
- **Web Audio:** Kurze Oszillator- und Noise-Effekte werden erst nach einer Nutzerinteraktion gestartet.
- **Statische Auslieferung:** Native ES-Module benötigen HTTP statt eines direkten `file://`-Aufrufs.

Aktuelle Desktop- und Mobile-Browser mit Canvas 2D, ES-Modulen, Pointer Events und `ResizeObserver` werden unterstützt.
