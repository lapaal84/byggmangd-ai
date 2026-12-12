# ByggMängd AI 0.5.14 – utvecklingsrapport

**12 december 2026 · lapaal84/byggmangd-ai · lokal gren dev/0.5.14**

Bas [0.5.13.5, 3828637](https://github.com/lapaal84/byggmangd-ai/commit/382863772936c1e3cf4f292b6e37b1d1be2065b6). Både GitHub-integrationen och Git nekades skrivning med HTTP 403. Grenen finns lokalt och levereras som patch. Ingen ändring av main, ingen publicering och ingen release. Överför även patchen till nästa utvecklingsmiljö för att få koden.

## Ändringar och säkerhet

- PDF.js 3.11.174 ersattes av pdfjs-dist 4.10.38 legacy med matchande modulworker. Den valda versionen innehåller korrigeringen för [CVE-2024-4367](https://github.com/advisories/GHSA-wgrm-67xf-hhpq). Dessutom inaktiveras eval och XFA vid den gemensamma inläsningen. Valet av 4.x behåller det operatorformat som vektoranalysen förväntar sig. Detta är inte en fullständig säkerhetsrevision eller en garanti om framtida sårbarheter.
- PDF.js och JSZip 3.10.1 levereras lokalt med licenser. Inga betalda API:er. Servern behöver leverera .mjs som JavaScript. HTTPS eller localhost rekommenderas. Ingen komplett offlinecache eller verifierad kallstart i flygplansläge.
- axisCandidates, candidates och facadePatternMatches flyttades ordagrant till src/geometry.js. Alla tre jämfördes mot basfilen. Väggidentifieringens trösklar, urval och beräkningsprinciper är oförändrade. Mängdfunktionerna flyttades till src/quantities.js. Båda är separata klassiska skript för befintligt gränssnitt. Delar av analysen finns ännu i index.html.
- WebKit avvisade Blob vid lagring i testkontexten. Två importerade sidor blev noll efter omladdning. Nya poster använder en kopia av byteinnehållet före överföring till PDF-worker. Äldre Blob-poster kan fortfarande läsas. Arkivnyckel hämtas direkt från importen för att undvika sammanblandning vid lika namn och storlek. Ingen rensning eller tvingande migrering. JSON-format och nyckeln bygg04 är oförändrade.
- Projektdata behandlas lokalt. JSON-backup innehåller inte PDF-filer. Behåll original och separat backup före enhetstest.

## Genomförda tester

Basversionen saknade testsvit i den klonade grenen. De åtta referensfallen kördes mot oförändrad bas och därefter mot den nya koden. Testkommandon och lokal start finns i README.md.

| Kontroll | Resultat |
|---|---|
| Bas 0.5.13.5 | 8 av 8 referensfall godkända |
| Node 24.22.3 på 0.5.14 | 24 körda och godkända, 0 underkända, 34 TODO |
| Playwright WebKit 26.5, iPad Pro 11-profil | Godkänt efter lagringsfix |
| Playwright Chromium 156.0.8078.79, samma profil | Godkänt |
| Fysisk iPad och riktiga kundprojekt | Ej testade |

T01–T08 beskriver befintligt beteende, inklusive kända begränsningar. Ett godkänt referenstest betyder att observationen har reproducerats.

| ID | Indata | Resultat före och efter |
|---|---|---|
| T01 | Linjepar 690 mm, avstånd 200 mm | 0 normala kandidater |
| T02 | Linjepar 700 mm, avstånd 200 mm | 1 normal kandidat |
| T03 | Tre lika öppningar vid 0, 3 och 6 m | 2 riktningar |
| T04 | Endast två av tre i fasaden | 0 fullständiga matchningar |
| T05 | Samma segment på samma PDF-sida | Överlapp upptäcks |
| T06 | Samma segment på annan sida | Inget överlapp i den lokala kontrollen |
| T07 | 6 m med c/c 600 | 11 reglar |
| T08 | Två separata 3 m med c/c 600 | 12 reglar totalt |

### De 46 planerade regressionerna

Alla 46 beskrivs i tests/cases.json. **12 har körbara kontroller på nuvarande funktionsnivå.** Tio ingår i de 24 Node-testerna. D001 och D002 körs i båda webbläsarna. De övriga 34 är TODO utan körbara påståenden och räknas inte som godkända.

- W001 testar ett rakt linjepar. W002–W006 testar sammanfogning från redan typbestämda fragment med en, två eller fem dörrar, 200 mm mellanparti och kombinerad dörr/fönster. Dessa verifierar inte att rå PDF automatiskt ger alla fragment.
- F001, F003, F005 och F011 testar geometrifunktionen med olika öppningar, omvänd riktning, extra rektangel och samma bredd med olika höjd. Ingen verifierad fysisk plan–fasadkoppling.
- D001 och D002 kontrollerar identisk och omdöpt fil via filväljaren. Skydd för skilda ritningar av samma byggdel återstår.
- Återstående mål är W007–W014, H001–H008, F002, F004, F006–F010, F012–F014 och D003–D010. Extra delkontroller av sned geometri och delöverlapp uppfyller inte hela W008 eller D010.
- Sex extra Node-kontroller täcker beräkningsfacit, ogiltiga avdrag, typkonflikter, delöverlapp, sned geometri och PDF-inställningar.

### Webbläsarflöde

Syntetisk äldre JSON importerades och återlästes via LocalStorage. Gips gav 10 m² netto och 11 m² efter 10 % spill även i nedladdad CSV. PDF och ZIP importerades lokalt. Texten YV01 och skala 1:100 hittades. Rendering och operatorutvinning gav en vägg på 6 m med tjocklek 200 mm. Två simulerade pekningar och bekräftelse prövade kalibreringen med 2 000 mm. Efter omladdning fanns båda ritningarna kvar. Även tredje ritningen med samma filnamn och annat innehåll återlästes. Äldre Blob-läsare provades i båda motorerna, blandat äldre och nytt IndexedDB-arkiv i Chromium.

Inledande testfel i testkoden för funktionsutvinning och kalibrering rättades. Kalibreringen använder den aktiva pekvägen i stället för en äldre klickhanterare. Arkivfelet krävde en ändring i appen. Inga kvarvarande fel i körda kontroller.

## Beräkningsreferenser

Längd och höjd anges i meter i modellen. Vägghöjd från granskningsvyn och c/c anges i mm. Brutto är L × H. Netto är brutto minus fönster och dörrar. Fleröppningskontrollen kräver positiva ändliga areor och summa under brutto. Den kontrollerar inte fysisk identitet.

- 12 × 2,70 = 32,40 m². Tre dörrar à 1 × 2,10 ger 6,30 m² avdrag och 26,10 m² netto. Isolering med faktor 0,195 ger teoretiskt 5,0895 m³.
- Stående reglar är avrundning uppåt av L × 1000 / c/c plus 1. För löpmeter multipliceras med höjd. Liggande använder höjd för radantal och längd för löpmeter. Exempelväggen ger 72 lm vid liggande c/c 600. Vägglängd med faktor 2 ger 24 lm.
- Arearecept multiplicerar brutto eller netto med faktor. Spill ger grundmängd × (1 + procent / 100). Takarea är planarea / cos(vinkel i grader), exempelvis 10 m² vid 60° ger 20 m².
- Exporten är CSV med semikolon, svensk decimal och två decimaler. Hela projektets väggar exporteras även vid visningsfilter. XLSX återstår.

## Kvarstående risker och nästa steg

Ingen fysisk iPad, riktiga projekt, stora arkiv, minnestoppar, äldre Safari-versioner eller full offlinefunktion har verifierats. Rekonstruktion av saknade väggfragment, tvetydiga fasader och dubbelräkning mellan handlingar kvarstår. Några tester läser funktioner mellan namngivna gränser i index.html. Flytta dem successivt till självständiga moduler. Ingen automatisk GitHub-körning har aktiverats.

På fysisk iPad bör en separat testinstallation över HTTPS prövas med säkerhetskopierat projekt. Kontrollera Safari och hemskärmsläge, PDF/ZIP, zoom, pekkalibrering, avdrag, omladdning, export till Filer och Numbers samt stora arkiv. Dokumentera iPad-modell, iPadOS, analystid och avbrott.

**0.5.15** bör prioritera per-vy-kalibrering, koordinattransformationer, bevarade kurvor och måttkedjor samt referensprojekt B och C med råa PDF-filer. Aktivera måltesterna stegvis. Jämför gamla och nya resultat innan väggprinciper ändras.

## Filer och överföring

Ändrade filer är README.md, README.txt och index.html. Nya filer är denna rapport, src/geometry.js, src/quantities.js, tests/browser.py, tests/cases.json, tests/legacy.json, tests/reference.test.cjs, tests/requirements.txt, vendor/pdf.min.mjs, vendor/pdf.worker.min.mjs, vendor/jszip.min.js, vendor/LICENSE-jszip.txt och vendor/LICENSE-pdfjs.txt.

För användning i en ren klon med bascommitten tillgänglig, lägg patchen i katalogen ovanför klonen och kör från klonens rot. Detta skapar endast en lokal gren.

```sh
git switch -c dev/0.5.14 382863772936c1e3cf4f292b6e37b1d1be2065b6
git am ../ByggMangd-0.5.14.patch
node tests/reference.test.cjs
```
