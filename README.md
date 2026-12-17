# Quizfunk

Quiz mit Klassiker und Schätzduell für 1–10 Personen.
Auch alleine: grosser Spielschirm, Smartphone als Controller.

## Start

1. npm ci und danach npm start ausführen (Node.js 18+).
2. Auf dem grossen Bildschirm die Spielseite öffnen, Solo oder Gruppe wählen und den Raum öffnen.
3. Die Spielleitung scannt zuerst den einmaligen Kopplungs-QR-Code. Danach erscheint der Teilnahme-QR-Code für alle anderen. Jeder Raum hat seine eigene Spielleitung und läuft unabhängig.

## GitHub Codespaces

Port 8787 weiterleiten und für einen Test mit Handys auf Public stellen. Beim Start PUBLIC_ORIGIN auf die vollständige HTTPS-Adresse setzen. Der Raumaufbau im Browser braucht kein gemeinsames Passwort.
Der Testlink bleibt nur nutzbar, solange der Codespace und der Spielserver laufen. GitHub Pages allein führt den Spielserver nicht aus.

## Tests

npm test prüft unter anderem QR-Bild, Solo-Partie, zehn Teilnehmende, Controller-Rechte und Lesezeit.
