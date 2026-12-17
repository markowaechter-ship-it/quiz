# Quizfunk

Pixel-Quiz ist eine Gameshow für 1–10 Personen: Klassiker, Schätzduelle, Denkfallen, Gruppenabstimmung und Doppelt-Finale. Der Spielschirm ist optional.

## Start

1. npm ci und danach npm start ausführen (Node.js 18+).
2. Mobil: «Raum am Handy starten» wählen und den Teilnahmelink teilen. Alle sehen Fragen, Timer, Auflösungen und Zwischenstand auf dem eigenen Handy. Für Solo «Solospiel öffnen» wählen.
3. Grosser Bildschirm: «Spielschirm öffnen» wählen. Die Spielleitung koppelt zuerst ihr Handy. Danach erscheint der öffentliche Teilnahme-QR-Code für die Gruppe. Mobil erstellte Räume können alternativ den optionalen Spielschirm-Link benutzen.
4. Nach dem Finale startet die Spielleitung die Revanche mit derselben Gruppe und neuen Fragen. Punkte und Joker werden zurückgesetzt.

In «Was tippt die Runde?» erhalten die meistgewählten Antworten Punkte (bei Gleichstand zählen alle Erstplatzierten). Solo wird die Gruppenrunde durch eine zweite Denkfalle ersetzt. Das Finale gibt 200 statt 100 Punkte für eine richtige Antwort.

## Bananenschale 🍌

In einer Mehrspielerrunde kannst du einmal pro Partie auf dem Handy eine Bananenschale legen, bevor die nächste Klassikerfrage startet. Antwortet die Zielperson falsch oder gar nicht, verliert sie einen Punkt. Antwortet sie richtig, verlierst du stattdessen den Punkt. Niemand fällt unter null Punkte. Pro Frage kann jede Person nur eine Bananenschale abbekommen. Platzierung und Auflösung sieht die ganze Runde auf Handys und Spielschirm. Im Solospiel und vor Schätzduellen ist der Joker nicht verfügbar.

## GitHub Codespaces

Port 8787 weiterleiten und für einen Test mit Handys auf Public stellen. Beim Start PUBLIC_ORIGIN auf die vollständige HTTPS-Adresse setzen. Der Raumaufbau im Browser braucht kein gemeinsames Passwort.
Der Testlink bleibt nur nutzbar, solange der Codespace und der Spielserver laufen. GitHub Pages allein führt den Spielserver nicht aus.

## Tests

npm test prüft unter anderem QR-Bild, Solo-Partie, zehn Teilnehmende, Controller-Rechte und Lesezeit.
