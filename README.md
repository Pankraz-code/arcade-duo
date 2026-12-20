# Arcade Duo

Ein hochwertiges, lokales 2-Spieler-Game-Center für den Browser. Zwei Spieler teilen sich einen Bildschirm und spielen **Air Hockey**, **Tischtennis** oder **Ring Rush** – ohne Login, Installation, externe Assets oder Game-Server.

## Spiele

### Air Hockey

Klassisches Puck-Duell mit impulsbasierten Schlägerkollisionen, Banden, Toren, Tempoverlust und visuellen Treffer-Effekten. Beide Schläger bleiben zuverlässig in ihrer eigenen Tabellenhälfte.

### Tischtennis

Schnelle Ballwechsel mit winkelabhängigen Rückschlägen. Der Treffpunkt auf dem Schläger und dessen Eigenbewegung beeinflussen die Flugbahn; mit jeder Rückkehr steigt das Tempo bis zur festgelegten Obergrenze.

### Ring Rush

Ein Sumo-Arcade-Duell mit Beschleunigung, Reibung, Dash-Cooldowns und Impuls-Kollisionen. Ziel ist es, den Gegner über die Ringkante zu befördern. Nach zehn Sekunden verengt sich der Ring, damit auch defensive Runden ein Ende finden.

## Funktionen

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

### Handy im Gegenüber-Modus

Auf Phone-Geräten im Hochformat wird das Spielfeld automatisch hochkant ausgerichtet. **Spieler 2 sitzt oben an der Kamera, Spieler 1 unten am Ladeanschluss.** Punktanzeigen und Controls sind den jeweiligen Geräteseiten zugeordnet. Air Hockey und Tischtennis folgen jedem Finger ohne Glättung direkt 1:1. Bei Ring Rush liegt der obere Joystick für Spieler 2 um 180° gedreht oben, der Joystick für Spieler 1 unten; beide reagieren ohne spürbare Anlaufzeit und stoppen beim Loslassen sofort. Beim Drehen des Geräts wechselt die Anwendung automatisch zwischen Hoch- und Querformat. Die PC-Steuerung bleibt unverändert.

### Großes Handy-Querformat nach dem Start

Beim Antippen von **Match starten** oder **Revanche** auf Phone-Größen fordert die App Fullscreen und – sofern der Browser dies unterstützt – eine Sperre im Querformat an. Das Canvas füllt anschließend den gesamten verfügbaren Bildschirm; Punktstände und Ring-Rush-Controls liegen kompakt an den Rändern. Unterstützt der Browser die automatische Drehung nicht, erscheint ein Hinweis, das Handy seitlich zu halten. Sobald das Querformat erreicht ist, gilt ebenfalls das vollflächige Layout. Über **Spielauswahl** oder **Beenden** werden Fullscreen und Orientation Lock wieder gelöst. Auf dem PC – auch auf touchfähigen Laptops – werden weder Fullscreen noch die Display-Ausrichtung verändert.

Allgemein:

- `Esc` oder `P`: Match pausieren beziehungsweise fortsetzen
- Hilfe öffnen: laufendes Match wird automatisch pausiert
- Namen und Matchlänge lassen sich vor dem ersten Aufschlag anpassen
- Air Hockey und Tischtennis: standardmäßig bis 5, 7 oder 11 Punkte
- Ring Rush: standardmäßig bis 3, 5 oder 7 Rauswürfe

## Qualitätssicherung

```bash
npm test
npm run check
```

Die Test-Suite deckt Match-Zustände, Countdowns, Rundenwechsel, Siege, Pausen, Unentschieden, Vektormathematik, Kollisionen, Geschwindigkeitslimits, Schlägerbegrenzungen und Rückschlagwinkel ab. Laufzeit-Smoke-Tests initialisieren und rendern außerdem alle drei Spiele, prüfen Tor- beziehungsweise Rauswurferkennung, die Umrechnung der oberen und unteren Handyseite sowie die direkte Touch-Position ohne Nachlauf und den sofortigen Joystick-Stopp.

Das Check-Skript prüft die JavaScript-Syntax, doppelte und fehlende HTML-IDs, lokale Dateiverweise sowie die strukturelle Klammerbalance des CSS.

Zusätzlich wurde der lokale HTTP-Server mit `GET`-Anfragen für HTML, CSS, JavaScript und SVG sowie mit einem 404-Fall getestet.

## Projektstruktur

```text
assets/                 Favicon
scripts/check.mjs       Struktur- und Syntaxprüfungen
src/core/               Match-Logik, Physik, Input, Audio, Canvas und Effekte
src/games/              Die drei Spiele und ihr Katalog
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
