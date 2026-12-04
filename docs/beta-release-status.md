# Beta-Abnahme und offene Freigaben

Stand: 4. Dezember 2026. Ausgangsbasis: main `09b9beb7ff4f430545e23f9981cb3c80dfe920b8`.
Dieses Protokoll trennt Codeprüfungen von tatsächlichen Geräteeigenschaften.

## Belegter Ausgangsstand

- PR #203: Monatsplanung und erreichte Ersparnis; gemergt am 17. November.
- PR #204: optionale jährliche Gehaltserhöhung und Web-Sichtschutz; gemergt am 18. November.
- PR #205: Feldhöhen im Kosteneditor; gemergt am 19. November.
- PR #206: Linksausrichtung der Rechnerabschnitte; gemergt am 22. November.
- Quality-Lauf für #206 erfolgreich: <https://github.com/Daenko-4/eavesence-energy/actions/runs/45068978912>.
  Das ist ein historischer Automationsbeleg, keine aktuelle iPhone-Abnahme.

## Freigabestatus

| Prüfung | Status | Nächster Schritt / Beleg |
| --- | --- | --- |
| Physisches iPhone: Free, Tastatur, große Schrift, VoiceOver | Status fehlt; in #203 noch offen | Testliste unten an konkretem Build durchführen |
| Flugmodus, erzwungener Neustart, Dateien-Export und Import | Status fehlt | Daten vorher sichern; Ergebnis je Test protokollieren |
| Native Erinnerungsberechtigung und tatsächliche Zustellung | Status fehlt | Erlauben/ablehnen und Zustellung separat am Gerät prüfen |
| EAS-Projekt im Repository verknüpft | Offen: `extra.eas.projectId` fehlt im geprüften app.json | In apps/mobile korrektes Projekt mit `eas init` verknüpfen; strengen Preflight bestehen |
| Apple-Team, Signierung und App Store Connect | Status fehlt | Im richtigen Konto prüfen; keine Kennungen raten |
| Hochgeladener TestFlight-Build und externe Beta-Freigabe | Status fehlt | Build-ID, Buildnummer, Commit und Freigabe dokumentieren |
| Externe Tests | Status fehlt | Nach interner Abnahme 5–8 Personen, sieben Tage; mindestens fünf erfolgreiche Kernabläufe |

Fehlende Statusbelege sind keine bestätigten Produktfehler. Eine externe
Betafreigabe ist erst nach dokumentierter Geräte- und Buildabnahme belastbar.

## Interne Abnahme – pro Build ausfüllen

Datum: offen · Prüfer: offen · Commit: offen · EAS-Build-ID: offen ·
TestFlight-Buildnummer: offen · iPhone/iOS: offen · Sprache: DE / EN.

| Test | Erwartung | Ergebnis / Befund |
| --- | --- | --- |
| Erststart | Nur Zuhause → Einkommen → erste Kosten; Abbruch setzt am richtigen Schritt fort | Nicht geprüft |
| Zahlen | 2.400 Einkommen, 800 Miete, 500 Alltag: 1.100 Monatsrest | Nicht geprüft |
| Wiederkehrende Extras | Je 2.400 im Juni/November: optional +400 Monatsdurchschnitt, Rest 1.500; Sparziel 100 → 1.400 | Nicht geprüft |
| Einmaliger Bonus | 600 einmalig zählt nicht in +400; bleibt im passenden Prognosemonat | Nicht geprüft |
| Extras deaktivieren | Rest wieder 1.100; Kontostand und bestätigtes Gehalt unverändert | Nicht geprüft |
| Jahresnetto | Kein doppelter Sonderzahlungsaufschlag | Nicht geprüft |
| Gehaltserhöhung | Nur Prognose; geänderte Gehaltsbasis pausiert alte Annahme | Nicht geprüft |
| Speichern | Wiederholtes Tippen dupliziert nichts; Fehler behält Eingaben/letzten Stand | Nicht geprüft |
| Neustart/Flugmodus | Einkommen, Kosten, Sprache, Extras-Auswahl und Zahlungen bleiben erhalten | Nicht geprüft |
| Monatswechsel | Neue Monatsmarkierungen; alte Zahlungen und tatsächliche Beträge bleiben erhalten | Nicht geprüft |
| Dateien-Sicherung | Export nach Dateien, Abbruch, Import; vollständige Wiederherstellung | Nicht geprüft |
| Kleine/große iPhones | Tastatur verdeckt weder aktives Feld noch Speichern; große Schrift/VoiceOver bedienbar | Nicht geprüft |

Weitere Fälle: [vollständige Abnahmeliste](free-pro-iphone-test.md) und
[Build-/TestFlight-Anleitung](../apps/mobile/BETA-TEST.md).

## Externer Testauftrag

Ohne Vorführung: Einkommen und drei Kosten erfassen, Monatsrest erklären,
eine Zahlung abhaken, Daten sichern, eine realistische Einsparung planen und
den Spielraum bis zum Gehalt erklären. Einstieg beobachten; Zeit bis zum ersten
verständlichen Ergebnis erfassen. Nach sieben Tagen nach Verständlichkeit,
Wiederverwendung und wahrgenommenem Pro-Nutzen fragen.

Ein Feedbackkanal muss vor Einladung festgelegt werden; aktuell Status fehlt.
Vorlage für jeden Befund:

- Test-ID / Datum:
- Buildnummer / Commit:
- iPhone / iOS / DE oder EN:
- Aufgabe und Schritte zum Nachstellen:
- Erwartet / tatsächlich:
- Schwere: blockiert Kernaufgabe / beeinträchtigt / kosmetisch:
- Optionaler Screenshot mit verdeckten Finanzwerten:
- Bearbeitung / erneuter Test im Build:

Keine echten Einkommenswerte, Bankdaten oder vollständigen Sicherungen sammeln.
Tester mit neutralen Test-IDs erfassen; keine Kontaktdaten in dieses Repository schreiben.
