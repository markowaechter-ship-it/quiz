# Quizfunk

Quiz mit Klassiker, Schätzduell und Bluffrunde für 1–10 Personen.
Auch alleine: grosser Spielschirm, Smartphone als Controller.

## Start

1. npm ci und danach npm start ausführen (Node.js 18+).
2. Auf dem grossen Bildschirm die Spielseite öffnen, Solo oder Gruppe wählen und den Raum öffnen.
3. QR-Code mit der Handykamera scannen. Das erste Handy startet und steuert die Partie.

## GitHub Codespaces

Port 8787 weiterleiten und für einen Test mit Handys auf Public stellen. Beim Start PUBLIC_ORIGIN auf die vollständige HTTPS-Adresse und HOST_PASSWORD auf ein Testpasswort mit mindestens 12 Zeichen setzen. Das Passwort wird nur zum Öffnen neuer Räume benötigt.
Der Testlink bleibt nur nutzbar, solange der Codespace und der Spielserver laufen. GitHub Pages allein führt den Spielserver nicht aus.

## Tests

npm test prüft unter anderem QR-Bild, Solo-Partie, zehn Teilnehmende, Controller-Rechte und Bluffabstimmung.
