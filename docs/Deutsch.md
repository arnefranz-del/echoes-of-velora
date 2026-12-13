# Echoes of Velora

**Zwei Katzen. Eine Stadt. Zweihundert Jahre.**

[Spielen](https://echoes-of-velora.kitchen-build.workers.dev/play/) · [Projektseite](https://echoes-of-velora.kitchen-build.workers.dev/) · [Spielszenen ansehen](https://echoes-of-velora.kitchen-build.workers.dev/media/velora.mp4) · [Quellcode](https://github.com/arnefranz-del/echoes-of-velora)

Eine getigerte Katze erwacht 1926 in einer Uhrmacherwerkstatt. Draußen spiegelt sich ein blaugrauer Kater im Wasser. Er lebt in Velora im Jahr 2126. Was unter den Pfoten der einen Katze klein anfängt, kann für die andere zweihundert Jahre später ein ganzer Weg sein.

![Blick über die Dächer von 2126](../public/media/future.webp)

## Die erste Reise

Wähle **Neue Reise**. Lauf durchs offene Fenster und such das erste Wasserbecken. Miau einmal am Rand. Die Sternwarte in der Ferne bleibt dein Ziel. Der Weg führt über den Kupfermarkt, durch die Glasgärten und zur Sternenhöhe. Du kannst nach dem Ende weiter erkunden.

- Mit **W A S D** oder den Pfeiltasten läufst du, mit **X** schleichst du und mit **Umschalt** rennst du. **Leertaste** lässt dich springen.
- Zieh die Maus zum Umsehen. **Q** und **C** drehen die Kamera, das Mausrad zoomt. **Pos 1** richtet den Blick neu aus.
- **E** bewegt Gegenstände, nimmt besondere Dinge auf oder wechselt am Becken die Zeit. **F** hilft beim Schnuppern, **M** beim Miauen. Mit **R** wechselst du die Ruhehaltung.
- **J** öffnet das Journal mit Karte und Hinweisen. **Esc** pausiert. Die **Rücktaste** bringt dich zum letzten sicheren Ruheplatz.
- Für ein Porträt setzt du dich mit **R** hin und öffnest mit **P** den Fotomodus. Dreh die Kamera vor die Katze und wähle **Blick zur Kamera**. **H** blendet die Anzeige aus. **Enter** speichert ein PNG.
- Nach dem Ende gibt es im Fotomodus **Zu zweit**. Bleib dafür auf einer ebenen, freien Fläche stehen oder sitzen. Beim zweiten Klick kehrt die Kamera zum Einzelporträt zurück.
- Auf dem Touchscreen steuerst du links, siehst dich durch Ziehen um und zoomst mit zwei Fingern. Im Querformat hast du mehr Platz. [Alle Eingaben einschließlich Gamepad](input.md)

Unter **Einstellungen** findest du drei Grafikstufen, Sprunghilfe, Orientierung, reduzierte Bewegung, Empfindlichkeit, vertikale Blickrichtung, Touch-Bedienung sowie Gesamtlautstärke, Musik, Umgebung, Effekte und Stummschaltung. Deutsch ist voreingestellt. Auf Wunsch kannst du auf Englisch spielen.

## Dein Spielstand

Das Spiel merkt sich den Fortschritt im Browser und führt nach Möglichkeit eine vorherige Fassung mit. Nutze im Pausenmenü den Export, wenn du den Browser wechselst oder die lokalen Daten löschen willst. Bei blockiertem Speicher kannst du während der Sitzung weiterspielen und eine Kopie sichern. Die Website liest die Epoche und die Zahl der Funde für das Sternbild. Das kleine Rätsel auf der Website hat einen eigenen Zustand.

## Für die Entwicklung

Mit Git, Node.js 24 und npm kannst du die [Schritte in der README](../README.md#run-locally) übernehmen. Spiel und Website laufen ohne eigene Installation beim Spieler. Du brauchst einen Browser mit WebGL 2. Die Spielwelt besteht aus miteinander verbundenen Dachwegen mit gestalteten Grenzen. Es gibt vier Haupträtsel, zwei optionale Aufgaben, zehn Becken und 15 Funde.

[Aufbau](architecture.md) · [Prüfungen](testing.md) · [Grenzen](limitations.md) · [Veröffentlichung](deployment.md) · [Showcase-Paket](showcase/README.md) · [Quellen und Rechte](assets.md)

Konzept und Projektleitung von Arne Franz. Entwicklung mit OpenAI Codex. Die KI-Unterstützung fand während der Entwicklung statt. Beim Spielen ist kein Modellaufruf nötig. Für eigenen Quellcode und Dokumentation gilt die [MIT-Lizenz](../LICENSE). Die [Nachweise](../THIRD_PARTY_NOTICES.md) führen die Rechte an Grafiken, Aufnahmen, Schriftarten und fremden Bibliotheken getrennt auf.

