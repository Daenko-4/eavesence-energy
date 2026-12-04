# EAVESENCE – Produkt- und Beta-Roadmap

Stand: 4. Dezember 2026. Diese Roadmap ersetzt den energiezentrierten Plan
vom September. Sie beschreibt Umfang und nächste Schritte, keine pauschale
Releasefreigabe. Prüfstände werden in [beta-release-status.md](beta-release-status.md)
mit Build, Datum und Beleg geführt.

## Produktkern

Eavesence hilft, das monatliche Geld zu überblicken und daraus einen Plan zu machen.
My Home ist der Einstieg in Website und iPhone-App. Der Stromrechner bleibt ein
separates Extra. Die Oberfläche unterstützt Deutsch und Englisch.

## Free zuerst verlässlich abnehmen

1. Jetzt starten → Zuhause einrichten → reguläres monatliches Nettoeinkommen →
   erste Kosten → verständliche Monatsübersicht. Immer nur ein Einrichtungsschritt.
2. Einkommen und Kosten bearbeiten; offene Zahlungen im gewählten Monat abhaken.
   Die monatliche Markierung ändert keine wiederkehrenden Kosten.
3. Lokale Daten nach App-Neustart/Seiten-Reload erhalten; Sicherung und
   Wiederherstellung einschließlich Sprache, Checkliste und Planung prüfen.
4. Auf dem iPhone müssen Tastatur, Datumauswahl und Speichern erreichbar sein.
   Im Web Formulare, Links und Ausrichtung bei kleinen und großen Ansichten prüfen.

Die vollständigen Abläufe stehen in [free-pro-iphone-test.md](free-pro-iphone-test.md)
und [BETA-TEST.md](../apps/mobile/BETA-TEST.md). Bereits vorhandene Funktionen
werden geprüft, statt sie aufgrund fehlender Testbelege neu zu implementieren.

## Pro beantwortet drei Fragen

- Was kann ich bis zum nächsten Gehalt ausgeben? Bestätigter Kontostand,
  offene Zahlungen, übrige Alltagsausgaben und geschütztes Geld bilden die Basis.
- Wo kann ich realistisch sparen? Eine vorgemerkte Änderung verändert noch keine
  gespeicherten Kosten. Erst die bestätigte Umsetzung aktualisiert sie.
- Was habe ich tatsächlich eingespart? Erfasste günstigere Zahlungen werden
  getrennt von geplantem Potenzial ausgewiesen. Kein Banknachweis.

Sonderzahlungen bleiben in der Zeitplanung ihrem Zahlungsmonat zugeordnet.
Optional kann das Monatsbudget ausschließlich jährlich wiederkehrende
Sonderzahlungen als Jahresbetrag ÷ 12 einbeziehen. Einmalige Zahlungen sind
nicht Teil dieses Durchschnitts. Die Auswahl ist standardmäßig aus und wird
lokal mit Planung und Sicherungen gespeichert. Ein Jahresnetto erhält keinen
zweiten Sonderzahlungsaufschlag. Der Durchschnitt ist kein heutiger Kontostand.

Die optionale jährliche Netto-Gehaltserhöhung ist eine Annahme für Prognosen.
Sie erhöht weder das bestätigte Gehalt noch das heutige Guthaben; bei Änderung
der Gehaltsbasis muss die Annahme erneut geprüft werden.

## Externer iPhone-Betatest

Zuerst den konkreten Build intern am echten iPhone abnehmen. Danach 5–8 externe
Tester für sieben Tage einladen und die Kernaufgaben ohne UI-Erklärung bearbeiten
lassen. Gerät, iOS, Sprache und Build bei jedem Befund erfassen. Keine echten
Gehaltsdaten oder vollständigen Sicherungen anfordern.

Vor Einladungen verifizieren: korrektes EAS-Projekt, Apple-Team/Signierung,
App-Store-Connect-Eintrag, hochgeladener TestFlight-Build und externe Beta-Freigabe.
Die Free-Beta deaktiviert Käufe; Pro-Werkzeuge sind eine Vorschau. Bezahltes Pro
braucht eine separate Abnahme von Berechtigung, Kauf und Wiederherstellung.

Freigabekriterien: keine offenen Datenverlust-, Absturz-, Rechen- oder
Tastaturblocker; Sicherung/Wiederherstellung am Gerät bestanden; mindestens
fünf externe Tester erledigen die Kernaufgaben ohne Anleitung. Schwere Befunde
werden behoben und erneut geprüft. Support, Datenschutz und Store-Texte müssen
zum ausgelieferten Build passen. Ein iOS-Bundle ersetzt diese Abnahme nicht.

## Historisch bestätigter Umfang

Die folgenden Notizen vom 11. Oktober bleiben als Scope-Beleg erhalten.
Sie sind kein neuer Nachweis einer physischen Geräteabnahme.

### Variable payments and monthly reviews (11 October 2026)

Variable recurring payments, approved by Danko for the next PR:

- Optional “Betrag variiert” / “Amount varies” on a cost, with a usual planning amount.
- Show the planning amount as an estimate until the actual invoice amount is entered.
- Allow an actual amount for the individual monthly payment before marking it paid.
- Preserve the recurring planning amount and all historical payment amounts.
- Use the actual amount where known in monthly totals and payday planning; otherwise label the estimate.
- Share the behaviour between website and app. Key overrides by payment occurrence so multiple payments in one month remain independent.
- Keep fixed instalments unchanged. Average suggestions and one-off credits/settlements are follow-ups, not part of this approved first step.

Additional approved scope implemented in this PR:

- Optional monthly review: planned versus actually paid, incomplete-data guidance, explicit close/reopen and preserved closed totals.
- Pro fixed-price change comparisons for manually entered changes in the last 90 days; variable invoices excluded.
- Annual-plan review memos and persisted decisions: confirmation only after matching cost details; paid-year comparison only after manual payment confirmation. Also visible under savings progress; no duplicate savings-plan credit.
