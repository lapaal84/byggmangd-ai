# Överlämning 2026-12-12

- Utveckling **0.5.16.1**, gren `dev/0.5.16.1`, senaste appkod `7ce4427` efter `100b8e2`. Kör `git rev-parse HEAD` för aktuell commit inklusive dokumentation.
- Testadressen kör ännu 0.5.16. Produktion 0.5.13.5 på `3828637`. Rör inte main eller PR 1.
- Infört stegvis PDF-läsning, paus, kontrolljournal, öppningspositioner, skiktkontroll, felrapport och permanent projektminne. WebKit och Chromium klarade tidigare arkivflöden och syntetisk samordning. Slutlig belastningskörning och testpublicering pågår.
- Oklart varför fysisk iPad startade om. Följ upp versionsbyte och hela ytterväggar genom flera dörrar. Fortsätt med [praktiska tester](TESTRESULTAT.md) efter publicering. Invänta användarens godkännande före 0.5.17.
- Läs [krav](PROJEKTMINNE.md), [plan](UTVECKLINGSPLAN.md), [problem](KANDA_PROBLEM.md), [regler](BYGGREGLER.md), [teknik](ARKITEKTUR.md), [beslut](BESLUTSLOGG.md) eller [historik](VERSIONSHISTORIK.md) efter behov. Berörda filer är index.html, src/walls.js, src/wall-review.js och sw.js.
- Skapa nästa gren från senaste godkända utvecklingsspets med projektminne. Hämta aktuell gren och kör `python tools/check-memory.py HEAD` före och efter grening. Historisk produktionsgren saknar projektminnet.
