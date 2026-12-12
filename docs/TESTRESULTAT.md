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

## Belastningsresultat för slutkandidaten 7ce4427

Lokalt i Linux med Playwright och iPad-profil. Sekunder, ett försök per kombination. Andra tester pågick samtidigt under delar av körningen. Jämför inte motorerna som en kontrollerad hastighetsmätning.

| Motor | PDF/sidor | Import | Omstart och öppning av granskning | Fortsatt kontroll | Ny kontroll med sparade resultat |
|---|---|---:|---:|---:|---:|
| WebKit | 80/117 | 25,31 | 32,99 | 71,56 | 0,58 |
| WebKit | 120/157 | 38,80 | 37,31 | 73,58 | 0,30 |
| Chromium | 80/117 | 18,06 | 24,99 | 26,20 | 0,16 |
| Chromium | 120/157 | 23,53 | 17,30 | 23,83 | 0,10 |

[Belastningstestet](../tests/load_resume.py) godkändes i båda motorerna. En aktiv worker efter import. Paus med stillastående förlopp, fortsättning, avbrott, återstart genom stängd sida mitt i ny kontroll och återupptagning med sju redan klara blad. Av 117 respektive 157 sidor valdes 114 respektive 154 ut för jämförelsen. Alla dessa kunde sedan återanvändas. Noll olästa jämförelseblad. Rätt antal rader under Ritningar och arkivposter, tidigare registrerad vägg kvar, kontroll av tillåtna rapportfält och bibehållna samordningsträffar. Ett simulerat sidavbrott är inte en iPadOS-krasch.

Separat [arkivtest](../tests/archive_batch.py) med 80 filer och både 115 och 117 sidor klarade två nya fönster med samma PDF-nycklar, väggpost och synliga rader. Även avbrott mellan arkivskrivning och projektlista, avbruten återkoppling, främmande projekt och revisionskonflikt kontrollerades.

Node 24.22.3, median av 11 mätningar per mikromätning. 720 mått och 12 160 segment tog 88 ms. Rekonstruktion av 48 väggar med 144 öppningar från 192 fragment tog 19 ms. Mätningarna utesluter PDF-inläsning och rendering. Fysisk iPad-prestanda och toppminne är okända.

## Publicering och kontroll

Testbygge [13cfdf2](https://github.com/byggmangd-ai-test/byggmangd-ai-test.github.io/commit/13cfdf20113d1814319258861eb8abcb783dadcf) på den separata testadressen. Samtliga 14 driftfiler och startsidan jämfördes byte för byte mot testpaketet. Ombyggnad från hämtad utvecklingsgren gav samma filer. WebKit och Chromium mot publicerad version klarade isolerings- och lagringskontroller, manifest och service worker, PDF, ZIP, CSV, kopior, 0/1/3/5 dörrar och samordning med netto 10,44 m². Belastningstiderna ovan avser lokal server.

Produktionens main kvar på 3828637. Startsidan hade samma SHA-256 som Git-versionen. PR 1 fortsatt öppen och ej sammanslagen. Ingen fysisk iPad-körning av 0.5.16.1 har rapporterats.

## Fysisk iPad, användarens återrapportering 0.5.16.1

Versionsbyte fungerade, 80 av 80 PDF-filer och 117 sidor bevarade. Ritningslista och väggsökning fungerade. Samordning utan synlig krasch, 32 blad, noll olästa och 32 återanvända vid omkörning. Paus och felrapport ej praktiskt verifierade. Inga tider eller minnesmätningar rapporterade.

Samma anonymiserade plan och kontrollinställningar som tidigare. 121 ursprungliga förslag med 35 typade och 86 okända. 92 rekonstruerade, 0 verifierade, 3 sannolika, 62 osäkra, 27 motstridiga. Två referensbryggor, noll öppningar och noll kompletterande väggträffar. Oförändrat efter samordning. I utbyggnaden med tre ytterväggar, en sidodörr, två dörrar i ändväggen och en anslutande innervägg markerades en sida delvis. Övriga två saknade komplett utbredning. Exakta längder okända. Lila markeringar kvarstod när måttkällor doldes. Stabiliteten förbättrad men rekonstruktion och mängder ej godkända.

## Utvecklingsprov 0.5.16.2, 2026-12-12

Appkod d3d98eb. Syntetiska kontrollfall. De 81 tidigare Node-kontrollerna och 18 nya i [discovery.test.cjs](../tests/discovery.test.cjs) körs separat från de 34 planerade TODO. Versionsproven följer aktuell release.

- [Oberoende prov](../tests/independent.py) tog bort referensförslagen efter PDF-inläsning. WebKit och Chromium gav en ny vägg, två kopplade öppningar, preliminärt 10,44 m² netto och inga nya registrerade väggar.
- [Fasadprov](../tests/elevation.py) med sluten planvägg utan öppningar gav två fasadkandidater med fyra alternativa positioner och inget avdrag i båda motorerna. Våningskoppling saknades och redovisades. [Samordningsprov](../tests/coordination.py) kontrollerar även att ändrad geometri och avvikande analysversion tvingar ny beräkning.
- [Granskningsprov](../tests/walls.py) växlar motor, typfärg, status, osäkra öppningar och alternativ samt trycker på ritningen. Utfallet jämfördes med 0.5.16.1 för syntetiska 0/1/3/5 dörrar. Referensförslagen oförändrade.
- Utbyggnadsfallet i Node gav tre ytterväggar, tre dörrar och en anslutande innervägg med T-anslutning. Underlaget är konstruerat, med andra dimensioner, placeringar och beteckningar än användarens ritning. Ingenting i detta resultat fastställer det verkliga projektets längder eller mängder.

Kör även `python -B tests/independent.py` och `python -B tests/elevation.py` med samma APP_ROOT som övriga prov. För jämförelse i walls.py ska de föregående skripten nu heta prior162-walls.js och prior162-wall-review.js.

### Slutlig lokal körning av 0.5.16.2

99 godkända Node-tester, inga underkända. Fördelning 12 kedjor, 10 geometri, 24 referens, 3 versionsskydd, 32 väggar och 18 fristående upptäcktsfall. De 34 TODO räknas inte som körda. Samtliga tre mikromätningar passerade. Slutlig median av elva körningar i Linux var 59 ms för 6 448 segment med 32 väggar och 96 öppningar helt utan referensförslag, 63 ms för 720 mått och 12 160 segment, 12 ms för rekonstruktion av 48 väggar med 144 öppningar med givna förslag. Det första fallet tog 177 ms när andra tester kördes samtidigt.

Båda webbläsarna i simulerad iPad-profil klarade syntetisk PDF/ZIP, CSV, kalibrering, skalor, axlar, måttkedjor, geometriska konflikter, äldre projekt, separat lagring, uppgradering, versionsskydd, paus, avbrott, återupptagning och rapportfält. Arkivprov med 80 filer och 115 respektive 117 sidor bevarade registrerad vägg och PDF-nycklar efter två omstarter. Separat kontroll av aktiva workers efter import gav en worker för 80/117.

| Motor | PDF/sidor | Import s | Ny sida och granskning s | Återupptagning s | Omtag med cache s |
|---|---|---:|---:|---:|---:|
| WebKit | 80/117 | 19,81 | 20,64 | 65,22 | 0,54 |
| WebKit | 120/157 | 46,62 | 52,51 | 64,31 | 0,35 |
| Chromium | 80/117 | 13,76 | 20,13 | 28,46 | 0,19 |
| Chromium | 120/157 | 25,82 | 27,17 | 34,48 | 0,20 |

En mätning per kombination med andra tester delvis parallellt. 114 respektive 154 relevanta jämförelseblad återanvändes vid nästa kontroll. Noll olästa blad. Sju färdiga blad återanvändes direkt vid återstart i respektive fall. Inga tider eller minnestoppar från fysisk iPad finns för versionen. Förväntade praktiska kontroller finns i [planen](UTVECKLINGSPLAN.md).

Publicerat i separat testmiljö med [fa3bf3a](https://github.com/byggmangd-ai-test/byggmangd-ai-test.github.io/commit/fa3bf3ac1721124b73b5cf5c0221c8e20f4324b8). Alla 15 filer identiska med testbygget. WebKit och Chromium klarade även den publika adressens import, lagringsisolering, CSV, kontroll av äldre förslag, väggar med flera dörrar, fall utan ursprungsförslag, fasad med noll planöppningar och versionsstyrd cache. Produktionens startsida hade samma SHA-256 som 3828637. PR 1 fortsatt öppen. Fysisk iPad-verifiering av 0.5.16.2 återstår.
