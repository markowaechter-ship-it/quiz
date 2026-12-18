# Quizfunk

Pixel-Quiz ist eine Gameshow für 1–10 Personen: Klassiker, Schätzduelle, Denkfallen, Gruppenabstimmung und Doppelt-Finale. Der Spielschirm ist optional.

## Start

1. npm ci und danach npm start ausführen (Node.js 18+).
2. «Neues Spiel» wählen, Spielname eingeben, Raum erstellen. Danach Teilnahmelink kopieren oder QR-Code anzeigen. Gäste können auch unter «Mitspielen» den Raumcode eingeben. «Solo spielen» startet direkt.
3. Im Mehrspielermodus wählt jede Person vor dem Beitritt einen von 30 Pixelavataren. Der Avatar bleibt bei der Revanche und beim Wiedereinstieg erhalten.
4. Grosser Bildschirm (optional): In der Lobby «Spiel auf einem grossen Bildschirm anzeigen» öffnen. Fragen, Timer und Auflösungen sind auch auf den teilnehmenden Geräten sichtbar.
5. Eigene Fragen und Antwortzeit werden unter «Spieleinstellungen» eingerichtet. Ohne Änderungen gelten 20 Sekunden Antwortzeit.
6. Nach dem Finale startet die Spielleitung die Revanche mit derselben Gruppe und neuen Fragen. Punkte und Joker werden zurückgesetzt.

In «Was tippt die Runde?» erhalten die meistgewählten Antworten Punkte (bei Gleichstand zählen alle Erstplatzierten). Solo wird die Gruppenrunde durch eine zweite Denkfalle ersetzt. Das Finale gibt 200 statt 100 Punkte für eine richtige Antwort.

## Solo-Quizleiter

«Solo spielen» startet eine Leiter mit acht Wissensfragen. Mit einer richtigen Antwort steigst du eine Stufe auf. Bei Frage 3 (300 Punkte) und Frage 5 (1’000 Punkte) sicherst du deinen Stand. Ein falscher oder fehlender Tipp beendet den Lauf und du behältst die zuletzt gesicherten Punkte. Die Zielstufe bringt 5’000 Punkte. Der bisherige Solo-Mix mit zweiter Chance bleibt über «Lieber den Solo-Mix spielen» verfügbar.

## Bananenschale 🍌

In einer Mehrspielerrunde kannst du einmal pro Partie auf dem Handy eine Bananenschale legen, bevor die nächste Klassikerfrage startet. Antwortet die Zielperson falsch oder gar nicht, verliert sie einen Punkt. Antwortet sie richtig, verlierst du stattdessen den Punkt. Niemand fällt unter null Punkte. Pro Frage kann jede Person nur eine Bananenschale abbekommen. Platzierung und Auflösung sieht die ganze Runde auf Handys und Spielschirm. Im Solospiel und vor Schätzduellen ist der Joker nicht verfügbar.

## Notfall-Pakt 🤝

In einer Mehrspielerpartie kannst du auf dem Handy einmal jemanden zu einem Pakt für die nächste Wissensfrage einladen. Die andere Person kann vor Beginn der Frage annehmen oder ablehnen. Beide antworten unabhängig. Sind beide richtig, bekommen sie je 50 Bonuspunkte. Sonst bleibt es bei der normalen Wertung. Eine unbeantwortete Einladung verfällt mit Beginn der Frage.

## Sonderregeln im Gameshow-Mix

- **Der Keller entscheidet:** Nach Frage 4 wählt die Person auf dem letzten Platz eine von drei Kategorien für die nächste Frage. Wenn niemand wählt, geht es mit dem normalen Mix weiter.
- **Mitläufer-Alarm:** Einmal pro Mehrspielerpartie kannst du vor deiner Antwort die bisherigen anonymen Stimmen einer Wissensfrage sehen. Der Stand bleibt für alle anderen verborgen.
- **Zweite Chance:** Hat in einer normalen Wissensfrage mindestens eine Person getippt, aber niemand richtig, läuft eine zweite Tippzeit von fünf Sekunden. Jede Person kann neu tippen, aber nicht ihre alte Antwort wiederholen. Die richtige Antwort gibt 50 Punkte. Banane und Notfall-Pakt werden weiterhin nach den ersten Tipps gewertet. Die Regel gilt auch solo; das Doppelt-Finale bleibt unverändert.

## Stechen bei Gleichstand

Liegen nach der letzten Frage zwei oder mehr Personen punktgleich vorne, folgt ein Stechen: eine Schätzfrage nur für die Punktgleichen, alle anderen schauen zu. Wer am nächsten dran ist, bekommt einen Punkt und gewinnt. Liegen wieder alle gleich nah, gibt es ein weiteres Stechen.

## Show-Modus und Ansicht

Jede Frage startet mit einer kurzen Titelkarte, Regeln erscheinen nur beim ersten Mal pro Gerät. Die Auflösung läuft als kleine Show: Trommelwirbel, falsche Antworten verblassen, die richtige leuchtet auf, dann Konfetti, Münzen und Überhol-Meldungen. Pixel moderiert als animierte Figur.

In der Lobby wählt jede Person «Wo schaust du hin?»:

- **📱 Aufs Handy** (Standard): Das Handy zeigt Frage, Antworten und die ganze Show. Richtig für alle, die nicht vor dem grossen Bildschirm sitzen.
- **📺 Auf den Bildschirm**: Das Handy wird zur Fernbedienung mit vier grossen Farbfeldern; Frage und Show laufen auf dem Spielschirm.

Umschalten geht jederzeit über das 📱/📺-Symbol oben. Für Runden per Videocall teilt die Spielleitung den Spielschirm (`/?screen=…`) im Call, alle anderen nutzen das Handy als Fernbedienung.

## Wiedereinstieg und Ton

Bei einem kurzen Verbindungsunterbruch versucht Pixel-Quiz den aktuellen Raum automatisch wieder zu laden. Nach dem Schliessen eines Tabs kann dieselbe Browser-Installation die zuletzt gespielte Runde wieder öffnen, solange der Raum noch läuft. Räume bleiben nicht über einen Serverneustart hinweg erhalten.

Der Ton-Knopf oben zeigt den Zustand: «🔇 Ton aus» oder «🔊 Ton an». Antippen schaltet um, zur Bestätigung klingt eine Münze. Die Wahl wird pro Gerät gemerkt und beim ersten Antippen der Seite wieder eingeschaltet. Ton umfasst Arcade-Töne und Musik. Pixel liest nichts vor, die Sprüche stehen nur in der Sprechblase. Musik spielt nur auf dem Spielschirm und auf Handys in der Ansicht «Aufs Handy». Auf Handys vibriert es beim Einloggen der Antwort und bei der Auflösung. Die Stimme nutzt eine lokal installierte deutsche Stimme. Ist keine da, bleiben die Original-Töne und alle Hinweise weiterhin als Text sichtbar.

## Gratis-Testhosting über Render

Als Web Service aus dem öffentlichen GitHub-Repo, Branch `main`, Runtime Node, Build Command `npm ci --ignore-scripts --no-audit --no-fund`, Start Command `npm start`, Health Check Path `/healthz` und genau einer Instanz. Die von Render gesetzte HTTPS-Adresse wird automatisch für Einladungen und QR-Codes übernommen; `PUBLIC_ORIGIN` kann sie bei Bedarf übersteuern. Keine Instanzskalierung aktivieren, da Räume im Arbeitsspeicher liegen. Der Gratis-Server kann bei Inaktivität schlafen; eine neue Verbindung braucht bis zum Aufwachen länger.

## GitHub Codespaces

Port 8787 weiterleiten und für einen Test mit Handys auf Public stellen. Beim Start PUBLIC_ORIGIN auf die vollständige HTTPS-Adresse setzen. Der Raumaufbau im Browser braucht kein gemeinsames Passwort.
Der Testlink bleibt nur nutzbar, solange der Codespace und der Spielserver laufen. GitHub Pages allein führt den Spielserver nicht aus.

## Tests

npm test prüft unter anderem QR-Bild, Solo-Partie, zehn Teilnehmende, Controller-Rechte und Lesezeit.

### Bluff, Zufallsereignisse und Spitznamen

- **Bluff-Runde (Frage 6, nur mit mehreren Leuten):** Pixel fragt nach einem seltenen Begriff. Alle erfinden auf dem Handy eine Antwort, die echt klingt. Danach stehen alle Bluffs und die echte Antwort gemischt zur Wahl. Die echte Antwort finden gibt 100 Punkte, jede Person, die auf deinen Bluff reinfällt, 50. Wer aus Versehen die Wahrheit schreibt, bekommt dafür nichts. Auf den eigenen Bluff kann man nicht tippen.
- **Zufallsereignisse:** Frage 4 hat immer ein Ereignis, Frage 7 manchmal: 🌪️ Wirbelsturm (die Antworten tauschen alle drei Sekunden die Plätze), 🌫️ Nebel (die Antworten werden erst langsam scharf), 🙃 Kopfstand (die Frage steht auf dem Kopf) oder 💸 Doppelt oder nichts (richtig 200 Punkte, falsch minus 50, keine zweite Chance).
- **Spitznamen:** Ab Frage 3 gibt Pixel allen einen Spitznamen, der sich im Spiel ändert, etwa «Professor», «Blitz», «Pechvogel» oder «Herdentier». Er steht im Zwischenstand neben dem Namen.

### Minispiel vor dem Finale

In jeder Show mit mehreren Leuten kommt nach Frage 7 ein Minispiel, zufällig eines von fünf. Es dauert 30 bis 45 Sekunden und gibt höchstens 100 Punkte, so viel wie eine Frage.

- **🔦 Pixel schaut!** Finger halten zum Schleichen, loslassen zum Stillstehen. Wer sich bewegt, wenn Pixel schaut, fliegt zurück.
- **🏗️ Avatar-Turm** Mitspieler vom Kran fallen lassen und stapeln.
- **🍅 Tomatenschlacht** Pixel treffen, die Katze verschonen.
- **🕯️ Nachts im Museum** Mit der Taschenlampe Gegenstände nach Hinweisen suchen.
- **💣 Heisse Bombe** Weiterwerfen, bevor sie hochgeht. Wer sie hat, entscheidet der Server.

**Erst erklären, dann spielen:** Vor jedem Minispiel läuft höchstens 20 Sekunden lang eine kleine Vorführung mit einer gezeichneten Hand (Titel und zwei kurze Zeilen). Wer bereit ist, tippt auf dem Handy „BEREIT!“ (Leertaste oder Enter geht auch, Meldung `{ready:true}` an `/api/mini`). Sind alle bereit, startet nach einem Countdown von 3,2 Sekunden; der Start wird nie nach hinten verschoben. Der grosse Schirm zeigt dieselbe Vorführung und wer schon bereit ist. In der **Tomatenschlacht** gibt es in den ersten 5 Sekunden nur Pixel, einzeln und langsam; danach kommen Gold und die Katze, später wird es schneller.

Regeln und Punkte stehen in `minispiel.js`, die Darstellung in `arcade/minispiel.js`. Die Kulissen (`arcade/mini-*.png`) sind mit [pixelcore](https://github.com/xikhar/pixelcore) vorbeleuchtet. `MINISPIEL=aus` schaltet die Runde ab, `MINISPIEL=turm` (oder `schaut`, `tomaten`, `museum`, `bombe`) wählt immer dasselbe Spiel.

### Zuverlässigkeit

- **Sofort da, auch wenn der Server schläft:** Der Browser behält eine Kopie der Seite. Schläft der Server (zum Beispiel im Gratis-Tarif von Render nach 15 Minuten), öffnet sich die Seite trotzdem sofort und Pixel zeigt «Pixel wacht auf …», bis der Server antwortet. Spieldaten werden nie zwischengespeichert.
- **Als App installieren:** Im Browser «Zum Home-Bildschirm» oder «App installieren» wählen. Das Quiz startet dann ohne Browserleiste.
- **Spielstand übersteht Neustarts:** Laufende Räume werden wenige Sekunden nach jeder Änderung in eine Datei geschrieben und nach einem Neustart wieder geladen. Ordner wählen mit `DATA_DIR` (Standard: temporärer Systemordner), abschalten mit `SPIELSTAND=aus`. Achtung: Im Gratis-Tarif von Render wird die Festplatte bei jedem Deploy geleert. Dort hilft das nur mit einer bezahlten «Persistent Disk» (dann `DATA_DIR` auf deren Pfad setzen).

### Spass mit den Mitspielern

- **Reaktionen:** Im Mehrspieler-Spiel hat jedes Handy unten eine Leiste mit Tomate, Konfetti, Schock, Häufchen und Herz. Was du tippst, fliegt mit deinem Namen über alle Bildschirme. Die Tomate klatscht auf den Schirm. Pro Person geht eine Reaktion etwa jede Sekunde.
- **Pixel lästert:** Nach jeder Auflösung spricht Pixel die Leute direkt an: wer als Einzige(r) danebenlag, wer in Rekordzeit richtig war, wer beim Schätzen meilenweit weg war, wer auf eine Banane getreten ist, wer eine Pechsträhne hat.
- **Pixels Awards:** Vor dem Endstand verleiht Pixel bis zu fünf Preise, zum Beispiel Blitzfinger, Schnecke des Abends, Schätz-Profi, Bananen-Opfer, Einzelgänger, Herdentier oder Pechsträhne. Niemand bekommt mehr als zwei.
