QUIZFUNK — Browserquiz für Moderation, Spielschirm und Handys

ENTHALTEN: Zehn Fragen zum Allgemeinwissen, eigener Frageneditor (JSON),
Raumcode und Teilnahmelink, Timer, Auswertung und Rangliste. Handys brauchen
keine App und kein Konto. Das Moderationspasswort wird nicht weitergegeben.

LOKAL TESTEN
1. Ordner entpacken. Node.js 18 oder neuer ist nötig.
2. Im Finder beim Ordner „Neues Terminal beim Ordner“ wählen (oder im
   Terminal in den Ordner wechseln). Dann „node server.js“ ausführen.
3. http://localhost:8787 öffnen und auf „Quiz moderieren“ klicken.
4. Zum Test im selben Browser einen zweiten Tab öffnen und dem Raum
   beitreten. Zum Test mit einem echten Handy im gleichen WLAN den
   Link aus der Moderation verwenden (nicht localhost).
5. Für den Beamer „Spielschirm öffnen“. Eine richtige Antwort gibt 100 Punkte.

ONLINE VERÖFFENTLICHEN
Das Projekt ist für einen Node-Webdienst mit öffentlicher HTTPS-Adresse
vorbereitet. Es ist nicht als reine HTML-Seite oder für GitHub Pages
geeignet: Die Geräte brauchen einen gemeinsamen Server.
- Startbefehl: node server.js. Alternativ das Dockerfile deployen.
- Eine einzige laufende Instanz verwenden; der Host gibt PORT vor oder
  verwendet 8787. Sleep/automatische Neustarts während des Spiels vermeiden.
- PUBLIC_ORIGIN auf die echte HTTPS-Adresse setzen (ohne Pfad).
- HOST_PASSWORD auf ein starkes Passwort (mindestens 12 Zeichen) setzen.
  Dieses Passwort nur der Moderation geben. Teilnehmende brauchen nur den Link.
- Bei eigenem Server mit öffentlicher Domain: DNS auf den Server zeigen
  lassen, Ports 80/443 für Caddy freigeben, .env.example als .env kopieren,
  Domain und Passwort setzen und „docker compose up -d --build“ ausführen.
  .env niemals hochladen oder öffentlich teilen.
- Wenn die Seite online ist, mit zwei Geräten testen, eines davon über
  Mobilfunk. Erst danach den Teilnahmelink an die Gruppe geben.

DATEN UND GRENZEN
Spitznamen und Antworten liegen nur im Arbeitsspeicher. Ein Serverneustart
löscht alle Räume. Ein Raum läuft nach sechs Stunden aus. Begrenzung auf
60 Spieler/Teams pro Raum; keine 60-Geräte-Lastprüfung. Der Teilnahmelink
ist nicht für vertrauliche Daten gedacht: Wer den Link bzw. Raumcode kennt,
kann vor Spielstart mitspielen; der Spielschirm zeigt die Spitznamen.

EIGENE FRAGEN
In der Moderation eigene Fragen als JSON eingeben oder fragen.json vor dem
Start bearbeiten. „correct“ ist die Position der richtigen Antwort, von 0
bis 3. Markiert wird die Auswahl; richtig ist genau eine Antwort.
