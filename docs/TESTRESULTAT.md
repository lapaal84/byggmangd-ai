# Testprotokoll

## Historiska observationer

- 0.5.13.5 och 0.5.14 har åtta basfall T01–T08. Se [referensrapport](../RAPPORT-0.5.14.md) för trösklar, öppningsmönster, överlapp och reglar. Ett reproducerat äldre beteende är inte ett godkännande av alla mängder.
- Testmiljö 0.5.14 rapporterades med 14 godkända miljökontroller, varav uppdatering simulerad, och delvis genomförd appinstallation. En fysisk iPad visade 64 av 64 filer, 99 sidor och 16 arkivfiler utan koppling i 0.5.14.1. Efter återkoppling i .2 visades 80 av 80 filer och 117 sidor. Användaren rapporterade åtta godkända praktiska kontroller före 0.5.15.
- Anonymiserat planblad i 0.5.15 visade 58 mått, inga stomaxlar och spärrad mätning. Åtta av tio synliga källor stödde 1:50. A1 i 1:50 och A3 i 1:100 var alternativa utskrifter. Skalstocken 0–5 m motsvarade cirka 1:49,96 och manuell kalibrering 1:50,0073. I .1 styrktes skalan och två axlar hittades.
- I 0.5.15.2 redovisades 69 mått, varav 5 verifierade, 48 sannolika, 5 osäkra, 11 felkopplade och 0 konflikter. En verifierad kedja och tre axlar. Referensmotorn gav 121 väggförslag med 35 typade och 86 okända.
- I 0.5.16 visade jämförelsepanelen 39 typade och 82 okända av samma antal. Rekonstruktionen gav 92 förslag med 0 verifierade, 3 sannolika, 60 osäkra, 29 motstridiga och 0 öppningar trots två äldre sammanfogningar. Ett kontrollparti visade 2,15 m kontur, 2,04 m mängdlängd, 5,55 m² och 304,84 mm mot nominellt 303 mm. Detta är observationer, inte ett facit.
- Under kontroll mot andra ritningar startade appen om och visade 0.5.15. Ny hemskärmsstart visade 0.5.16 och samma 80 filer och 117 sidor. Orsaken i iPadOS är öppen.

## Körning 2026-12-12

Första omgången på 100b8e2 med efterföljande testtillägg klarade syntetisk samordning i WebKit och Chromium, avbrott, ny sida och återupptagning för 80/117 samt 120/157. Arkivtesterna för 80/115 och 80/117 gick igenom. Efter införande av paus och teknisk rapport görs en separat slutkörning.

Chromium, samma 80 syntetiska PDF-filer och 117 sidor, isolerad profil, en körning per version med tests/pdf_workers.py. 0.5.16 gav 80 aktiva workers efter import på 11,11 s. Den första korrigerade versionen gav en worker på 9,21 s. Antalet workers är observerat via Playwright. Det mäter inte RAM i byte. Ingen statistisk hastighetsgaranti.

## Praktiskt godkännande för 0.5.16.1 återstår

1. Öppna befintlig orange hemskärmsapp med nät. Bekräfta version, 80/80, 117 sidor och tidigare registrerade mängder. Rensa ingenting.
2. Öppna samma plan och vy. Kontrollera skala, axlar, mått och båda referensräknarna med oförändrade inställningar.
3. Tryck Kontrollera mot andra ritningar. Kontrollera aktuellt blad, procent, kvarvarande antal, paus, fortsättning och avbrott. Öppna om och kontrollera att färdiga blad återanvänds utan ändrade mängder.
4. Följ kontrollväggen i utbyggnaden genom flera dörrar. Kontrollera vardera smygen, mellanpartier, avdrag, typ, knutpunkter och materialavslut. Jämför registrerade och preliminära mängder separat.
5. Testa stående och liggande läge, pekstyrning och export av teknisk rapport till Filer. Vid omstart, dokumentera version före och efter och rapportera bara avidentifierade observationer. Kör inte upprepade krascher.
6. Godkännande kräver stabilitet och verifierad väggrekonstruktion på fysisk iPad. Ingen pålitlig tids- eller RAM-uppskattning finns för användarens enhet.

## Automatiska kontroller av appkod 7ce4427

- Node kördes filvis. 12 kedjetester, 10 metriska tester, 24 referens- och säkerhetstester, 32 väggtester och 3 versionstester. Totalt 81 godkända och 0 underkända.
- Ursprungskatalogen [cases.json](../tests/cases.json) har 46 mål. 12 aktiva inklusive D001 och D002 i webbläsare. 34 TODO räknas inte som körda. Nya tester utanför katalogen stänger inte automatiskt dessa mål.
- WebKit och Chromium med iPad-profil i separata lokala testkontexter. Godkänt för PDF, ZIP, YV01, rendering, kalibrering, projekt-JSON, lokal lagring, material, CSV, omdöpta kopior, roterade vyer, A1/A3, kedjor, skalstock, axlar och lokala konflikter. Syntetiska väggar med 0/1/3/5 dörrar ger samma referensförslag som 0.5.16. Plan, K, fasad, sektion, typblad och öppningsförteckning ger 13,77 − 1,89 − 1,44 = 10,44 m² efter kontroll.
- Godkänt för omstart, saknad fil, återhämtning efter tillfälligt arkivfel, uppgradering från 0.5.16, separat ursprung, lokal worker, manifest och simulerad uppdatering. tests/version_browser.py fick en äldre startsida, prövade igen och blockerade upprepade gamla svar med intakt lokal kontrollpost i båda motorerna. Verifierar en styrd navigering, inte iPadOS sessionsåterställning.

## Reproduktion

Använd isolerade testprofiler, syntetiska PDF-filer och Python-beroenden i [requirements.txt](../tests/requirements.txt). Kör från utvecklingsroten. APP_ROOT ska peka på lokal byggd testkatalog för version_browser.py. Sätt WEBKIT_PATH och CHROMIUM_PATH vid egna installationer. För tidigare motor anges PRIOR_HTML med motsvarande äldre skript bredvid som prior161-walls.js och prior161-wall-review.js.

```sh
set -e
for test in tests/*.test.cjs tests/*-benchmark.cjs; do node "$test"; done
for test in browser restart archive_batch views paper chains walls coordination load_resume pdf_workers version_browser; do python -B "tests/$test.py"; done
EXTRA_PAGES=1 python -B tests/archive_batch.py
python tools/check-memory.py
```

Testbyggnad och arkiv avgränsas enligt [arkitekturen](ARKITEKTUR.md). Externa miljö- och publiceringskontroller är separata från ovanstående regressionstester.
