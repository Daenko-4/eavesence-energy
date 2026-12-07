# Guthaben, ausgelassene Zahlungen und Pausen

Die Anpassung gehört zur einzelnen wiederkehrenden Ausgabe. Web und App verwenden
dieselbe Berechnung. Die Monatsübersicht bietet bei offenen, gedeckten und
pausierten Zahlungen „Zahlung auslassen“ an. Bereits bezahlte Zahlungen und
abgeschlossene oder vergangene Monate erhalten keine neuen Anpassungen.

## Bedienung

- **Guthaben verrechnen:** Verfügbares Restguthaben ab der ausgewählten Zahlung
  eintragen. Das ersetzt einen vorherigen Rest ab diesem Zeitpunkt; es addiert
  keinen zweiten Betrag. Mit 0 wird eine weitere Verrechnung beendet. Ein
  ausgezahltes Guthaben gehört stattdessen in „Zusätzliche Einnahme“.
- **Nur diese Zahlung auslassen:** Genau diese Zahlung fällt aus. Anschließend
  läuft der Abschlag weiter. Das Guthaben wird für die ausgelassene Zahlung nicht
  verbraucht.
- **Auslassen rückgängig / Undo skip:** Bei einer ausgelassenen Zahlung direkt in
  der Zeile auswählen. Die ursprüngliche Fälligkeit wird mit vorhandenen
  Rechnungsbeträgen und Guthaben neu berechnet. Andere Zahlungen, Guthaben und
  Pausen bleiben erhalten. Die Zahlung wird dadurch nicht als bezahlt markiert.
  Für abgeschlossene oder vergangene Monate bleibt die Anpassung gesperrt.
- **Bis zur Wiederaufnahme pausieren:** Alle Zahlungen ab dieser Position sind
  ausgesetzt. Die Zeile bleibt mit „Pausiert“ und dem Startmonat sichtbar. Während
  der Pause wird das Guthaben erhalten.
- **Zahlung fortsetzen:** Fälligen Betrag für die ausgewählte Zahlung eingeben.
  Optional „Diesen Betrag künftig verwenden“ aktivieren, um auch spätere
  Abschläge zu ändern. Die gespeicherte Kostenbasis wird dadurch nicht rückwirkend
  geändert. Der künftig geltende Abschlag steht im Anpassungsformular.

Die Datumsauswahl erfolgt über den gewünschten Monat und die konkrete Zahlung.
Damit bleiben auch mehrere wöchentliche Zahlungen in einem Monat unabhängig.
Die App führt keine Änderung beim Anbieter oder an einem Bankeinzug aus.

## Beispiel und Darstellung

200 Euro Guthaben, regulärer Abschlag 80 Euro:

| Monat | Fällig | Verrechnet | Guthaben danach |
| --- | ---: | ---: | ---: |
| Dezember | 0 | 80 | 120 |
| Jänner | 0 | 80 | 40 |
| Februar | 40 | 40 | 0 |
| März | 80 | 0 | 0 |

Grüne Statusflächen kennzeichnen „Durch Guthaben gedeckt“ und „Teilweise durch
Guthaben gedeckt“. Ausgelassene und pausierte Zahlungen erhalten einen warmen
Status mit ausgeschriebenem Text. Farbe ist nie der einzige Hinweis.

Nullzahlungen mit einem solchen Status stehen unter „Gedeckt oder ausgesetzt“.
Sie bleiben sichtbar, benötigen kein Bezahlt-Häkchen und erhöhen weder die
bezahlt-Summe noch erreichte Ersparnisse. Auch ein manuell angepasster Abschlag
ist für sich kein Nachweis einer Tarifersparnis. Eine verbleibende Teilzahlung bleibt
bis zum Bezahlt-Häkchen offen. Der Monatsrückblick vergleicht bei Anpassungen den
angepassten fälligen Betrag und weist keine Guthabenverrechnung als Ersparnis aus.

## Abrechnung und Historie

Die Übersicht, die Planung bis zum Gehalt sowie 90-Tage- und 12-Monats-Prognosen
verwenden die angepassten Beträge. Reguläre Monatsdurchschnitte bleiben getrennt
von einer vorübergehenden Verrechnung. Änderungen fordern eine neue Bestätigung
des Kontostands an, bevor dieser wieder als aktuelle Geldplanung erscheint.

Guthaben und Pausen sind eine manuell erfasste Zahlungsplanung. Bei variablen
Beträgen bleibt die Verrechnung geschätzt. Ein später erfasster Rechnungsbetrag
ist der tatsächlich fällige Nettobetrag und hat Vorrang. Abweichendes Restguthaben
kann über „Guthaben verrechnen“ berichtigt werden.

Beim Bezahlt-Häkchen wird der verrechnete Anteil als Teil der Zahlung gespeichert.
Spätere neue Guthaben oder Abschläge ändern diesen bezahlten Betrag nicht. Eine
Änderung eines bereits erfassten Rechnungsbetrags berechnet den zugehörigen
Guthabenanteil neu. Eine reine Vorschau schreibt keine Daten und verbraucht das
Guthaben nicht mehrfach.

Bei geändertem Zahlungstermin oder Rhythmus werden alte Anweisungen nicht auf eine
andere Terminfolge übertragen. Die Monatsübersicht fordert dann zur erneuten
Prüfung auf. Eine neue Anweisung für die neue Terminfolge bestätigt den Stand;
die alten Anweisungen bleiben in der Sicherung erhalten.

## Abnahme auf einem echten iPhone

In DE und EN und mit einer Sicherung vorab prüfen:

1. Einkommen 2.400, Strom 80 monatlich, nächster Termin im aktuellen Monat.
   200 Guthaben eintragen: Monatsbetrag 0, bezahlt 0, Guthaben danach 120.
2. App vollständig schließen und öffnen. In den folgenden Monaten 0, 40 und 80
   prüfen. Nur die Teilzahlung 40 abhaken; deren Guthabenanteil bleibt gespeichert.
3. Eine Zahlung einzeln auslassen. Im nächsten Monat läuft der Abschlag weiter.
4. Pausieren, mehrere Monate wechseln. Guthaben bleibt erhalten, offen bleibt 0.
5. Mit 95 fortsetzen und „künftig verwenden“ aktivieren. Auch die nächste Zahlung
   ist 95. Ohne diese Auswahl gilt der eingegebene Betrag nur für diese Position.
6. Guthaben auf 25 berichtigen und mit 0 beenden. Frühere Monate bleiben erhalten.
7. Tastatur, erreichbares Speichern, Fehlerbehandlung, wiederholtes Tippen,
   VoiceOver und große Schrift prüfen. Abbruch verändert die gespeicherten Werte
   nicht. Berechnungsprüfungen im Browser ersetzen diese Geräteabnahme nicht.
8. Sicherung nach Dateien, Wiederherstellung und Sprache prüfen. Zahlungsanweisungen,
   Teilzahlungen und Bezahlt-Markierungen müssen erhalten bleiben.

TestFlight-Einrichtung und externe Einladungen bleiben vorerst ausgesetzt.
