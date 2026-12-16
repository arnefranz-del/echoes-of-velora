# Build a little more of Velora

[Auf Deutsch](#bau-an-velora-mit) · [Play](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=en) · [Current ideas and builds](https://github.com/arnefranz-del/echoes-of-velora/issues) · [Share yours](https://github.com/arnefranz-del/echoes-of-velora/issues/new/choose)

The first version had a question at its heart. What could one cat leave on a roof for another to find two hundred years later? We'd love to play your answer.

## Three places to start

These are invitations. None of these features has shipped or been promised for the next release. Check [open issues](https://github.com/arnefranz-del/echoes-of-velora/issues) and [pull requests](https://github.com/arnefranz-del/echoes-of-velora/pulls) before you start. If you have another idea, tell us about the moment you want to play. A sketch is welcome.

| Idea | First playable change | Where to start | How to check it |
| --- | --- | --- | --- |
| [A steadier shot](https://github.com/arnefranz-del/echoes-of-velora/issues/3) | Add an optional rule-of-thirds grid to photo mode. | [Photo tools](../src/ui/photo.ts) and [controls](../play/index.html) | Hide the controls. The grid disappears. Save a picture. The PNG is clean. Check narrow screens too. |
| [A shortcut home](https://github.com/arnefranz-del/echoes-of-velora/issues/1) | Connect two familiar roofs with a short, optional path. | [City plan](../src/world/plan.ts) and [walkways](../src/render/paths.ts) | Walk there and back in both years. Turn the camera on the narrowest part. Keep the main puzzles intact. |
| The silent bell tower | Build a side puzzle with one small action in 1926 and a surprising way through in 2126. Start with a sketch of both years. | [Story](../src/core/story.ts), [district guide](architecture.md#adding-a-district) and [saves](../src/core/storage.ts) | Visit 2126 first. Find a way back. Solve the puzzle, reload and return. Make the clue work with sound off. |

## From a fork to a playable build

1. [Fork the repository](https://github.com/arnefranz-del/echoes-of-velora/fork). Clone **your fork** using its Code button. Open a terminal in the project directory. Install the [local prerequisites](../README.md#run-locally).
2. Run the commands below. Play the first roof at the address Vite prints. The English game is at `/play/?lang=en`. Make one change and try it again.

```sh
git switch -c my-rooftop
npm ci
npm run dev
```

3. Stop the development server. Test a production build on your own machine.

```sh
npm test
npm run build
npm run preview -- --port 4173 --strictPort
```

4. Open [the preview](http://127.0.0.1:4173/play/?lang=en). Saves are local to each origin. Export one before changing browsers or ports if you need it. Commit the source files you changed, leave `dist` out and push your branch to your fork.

Which step slowed you down? [Tell us about your first build](https://github.com/arnefranz-del/echoes-of-velora/issues/2).

## Two ways to share

- **Your own edition.** Keep it in your fork. [Choose Community build](https://github.com/arnefranz-del/echoes-of-velora/issues/new/choose) and link your source, revision and steps to play. A browser demo on your own host is welcome. Identify it as an independent version. Check [licences and credits](../THIRD_PARTY_NOTICES.md) and [hosting settings](deployment.md) first. Use your own name and links. The included deploy command targets the official site.
- **A change for the main game.** Open a pull request from your branch to `arnefranz-del/echoes-of-velora:main`. Show us where to stand, what to press and what should change. Link the issue if there is one. See [Contributing](../CONTRIBUTING.md) for the checks.

GitHub Actions runs tests and a build on pull requests. A maintainer reviews whether the change fits the game and can ask for revisions. Merging and publishing are separate steps. Only the maintainer publishes the [official builds](https://github.com/arnefranz-del/echoes-of-velora/releases).

---

# Bau an Velora mit

[Spielen](https://echoes-of-velora.kitchen-build.workers.dev/play/?lang=de) · [Beiträge ansehen](https://github.com/arnefranz-del/echoes-of-velora/issues) · [Idee oder eigene Version zeigen](https://github.com/arnefranz-del/echoes-of-velora/issues/new/choose)

Was könnte eine Katze auf einem Dach hinterlassen, das eine andere zweihundert Jahre später entdeckt? Mit dieser Frage hat Velora angefangen. Wir würden gern deine Antwort spielen.

## Drei Ideen für deinen Einstieg

Das sind Vorschläge. Sie sind noch nicht im Spiel und für keine Veröffentlichung fest eingeplant. Schau vor dem Start in die [Issues](https://github.com/arnefranz-del/echoes-of-velora/issues) und [Pull Requests](https://github.com/arnefranz-del/echoes-of-velora/pulls). Du hast eine eigene Idee? Erzähl uns in einem Satz, was die Katze tun kann. Eine Skizze reicht auch.

| Idee | Erster spielbarer Schritt | Einstieg in den Code | So prüfst du deine Änderung |
| --- | --- | --- | --- |
| [Den richtigen Ausschnitt finden](https://github.com/arnefranz-del/echoes-of-velora/issues/3) | Ergänze den Fotomodus um ein zuschaltbares Drittelraster. | [Fotomodus](../src/ui/photo.ts) und [Bedienung](../play/index.html) | Das Raster verschwindet mit den Bedienelementen und bleibt auf gespeicherten Fotos unsichtbar. Prüfe auch schmale Bildschirme. |
| [Ein kurzer Heimweg](https://github.com/arnefranz-del/echoes-of-velora/issues/1) | Verbinde zwei bekannte Dächer durch eine Abkürzung. | [Stadtplan](../src/world/plan.ts) und [Wege](../src/render/paths.ts) | Lauf in beiden Jahren hin und zurück. Dreh die Kamera an der engsten Stelle. Die Haupträtsel sollen erhalten bleiben. |
| Der stumme Glockenturm | Entwirf ein freiwilliges Rätsel. Eine kleine Bewegung im Jahr 1926 öffnet 2126 einen unerwarteten Weg. Skizziere zuerst beide Jahre. | [Rätsel](../src/core/story.ts), [neue Viertel](architecture.md#adding-a-district) und [Spielstände](../src/core/storage.ts) | Komm zuerst 2126 an. Finde den Rückweg. Löse das Rätsel, lade neu und komm zurück. Der Hinweis muss auch ohne Ton verständlich sein. |

## Deine erste eigene Version

1. [Erstelle einen Fork](https://github.com/arnefranz-del/echoes-of-velora/fork). Das ist deine Kopie des Projekts auf GitHub. Klone sie über die Schaltfläche **Code**. Öffne ein Terminal im Projektordner. Du brauchst Git, Node.js 24 und npm.
2. Führe die ersten drei Befehle [weiter oben](#from-a-fork-to-a-playable-build) aus. Öffne die von Vite angezeigte Adresse und wähle **Im Browser spielen**. Ändere eine Kleinigkeit und probiere sie direkt aus.
3. Beende den Entwicklungsserver. Mit der zweiten Befehlsfolge prüfst du deine Version und startest die [lokale Vorschau](http://127.0.0.1:4173/play/?lang=de). Für jeden Port gibt es eigene Spielstände. Bei Bedarf kannst du deinen Stand exportieren und in der Vorschau wieder importieren.
4. Übernimm die geänderten Quelldateien in einen Commit und lade deinen Branch in deinen Fork hoch. Lass den Ausgabeordner `dist` weg.

An welcher Stelle kamst du beim ersten Mal ins Grübeln? [Erzähl uns von deinem ersten Build](https://github.com/arnefranz-del/echoes-of-velora/issues/2).

## Was wird aus deinem Beitrag?

**Du möchtest deine Fassung zeigen.** Wähle auf GitHub [Eigene Version](https://github.com/arnefranz-del/echoes-of-velora/issues/new/choose). Verlinke Quellcode, Versionsstand und eine kurze Anleitung. Wenn du eine eigene spielbare Vorschau anbietest, kennzeichne sie als unabhängige Fassung. Beachte die [Lizenzen](../THIRD_PARTY_NOTICES.md) und verwende für deine Website eigene [Hosting-Einstellungen](deployment.md). Der mitgelieferte Veröffentlichungsbefehl ist auf die offizielle Seite zugeschnitten.

**Du möchtest das gemeinsame Spiel erweitern.** Öffne einen Pull Request von deinem Branch nach `arnefranz-del/echoes-of-velora:main`. Zeig uns, wo wir uns hinstellen müssen, welche Taste wir drücken und was dann passiert. Verlinke bei Bedarf das zugehörige Issue. Die [Hinweise für Mitwirkende](../CONTRIBUTING.md) helfen bei der Vorbereitung.

GitHub Actions prüft den Code und baut das Spiel. Die Projektleitung prüft, wie die Änderung ins Spiel passt, und kann um Anpassungen bitten. Sie entscheidet über die Übernahme und anschließend über die [offizielle Veröffentlichung](https://github.com/arnefranz-del/echoes-of-velora/releases). Ein eigener Fork kann unabhängig weiterleben.
