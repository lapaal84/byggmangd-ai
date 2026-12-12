# Teknik och dataflöde i 0.5.16.2

## Från import till mängd

1. [index.html](../index.html) innehåller vyer, projektregister, import, PDF-arkiv, ritningsgranskning och den tidigare väggmotorn. JSZip 3.10.1 läser ZIP lokalt. PDF.js 4.10.38 legacy och matchande modulworker i vendor läser vektorer och text. Eval och XFA är avstängda. Ingen obligatorisk extern API-tjänst.
2. Filens innehåll hashberäknas med SHA-256 där Web Crypto finns. Projektets fillista hänvisar till IndexedDB via nyckeln. PDF-bytes sparas separat. Äldre Blob-poster kan läsas. Vid start går restoreArchive igenom projektets filer en och en, bygger sidlistan och uppdaterar gränssnittet. Fel på en fil ska inte dölja övriga. Filer utan koppling behöver kontrolleras. En öppen fil i listan kan vara ett handtag utan aktiv PDF-worker.
3. Första dokumentet kan ligga kvar. För övriga arkiverade dokument frigör parkPDF läsaren. deferredPDF begär ny läsare när en sida efterfrågas. warmPDF försöker hålla tre extra dokument, med undantag för aktiva läsningar och visade sidor. Vid misslyckad arkivering prioriteras tillgång till användarens inlästa dokument. Detta är inte ett absolut RAM-tak.
4. Vektorutläsningen förmedlar linjer, text, grafiska egenskaper och kurvor till [metrics.js](../src/metrics.js). Den analyserar vyer i bildkoordinater, lokala skalor, måttkedjor, axlar, konflikter och ankare. Rumsligt index begränsar närsökningar. Registrering prövar rotation, förskjutning och spegling med gemensamma ankare och restfel.
5. [geometry.js](../src/geometry.js) och referensmotorn i index.html bearbetar linjepar, tjocklekar, väggtyper, konturer och öppningar. Referensstatistik tas före visningsfilter. debugData behåller källor och bryggpositioner. Ingen måtttext är verifierad enbart för att den känns igen.
6. [wall-review.js](../src/wall-review.js) översätter aktiv vy, tidigare förslag, förteckningar, kontrollmått, rågeometri och filtrerade linjer till WallModel. [walls.js](../src/walls.js) räknar i mm i väggens längd- och tvärriktning. Den prövar luckor, kandidater, överlapp, knutpunkter, längder och avdrag. Resultatet innehåller lokala vägg-ID, intervall, öppningar, osäkerhet och material. ID gäller analysen och är inte permanent identitet mellan revisioner.
7. WallReview ritar resultatet ovanpå PDF-sidan och visar valbara väggar, källor och summor. Den är skrivskyddad mot väggregistret. Registrering går via ordinarie granskning. [quantities.js](../src/quantities.js) använder meter och m² för registrerade mängder och recept. CSV hämtar registrerade värden. Se [byggregler](BYGGREGLER.md).

## Samordning och återupptagning

En kontroll från aktiv plan väljer relaterade blad med hjälp av metadata, namn och typ. Sektionshöjd är en ledtråd. Det äldre mönstertestet behöver två exakta planöppningar. Den fristående fasadanalysen som tillkom i 0.5.16.2 söker även utan planöppningar. K-planer prövas med gemensamma axlar. Starta en gång för urvalet. Filvis öppning i gränssnittet behövs inte.

För varje jämförelseblad öppnar scan ett eget arkivdokument, extraherar geometri och sparar kompakta träffar. Ett finally-block anropar cleanup och destroy. Processen lämnar tid till gränssnittet mellan blad. Den läser om PDF-bytes vid behov för flersidiga filer. Kontrollen går att pausa vid bladgräns, fortsätta eller avbryta. Vid återstart öppnas samma plan och väggsökning igen. Kontrollknappen återanvänder matchande blad.

IndexedDB-databasen bm-wall-check-162 är versionsbunden och separat från PDF-arkivet. Kontrollnyckeln inkluderar planens och bladets innehållsnycklar, sida, vygeometri, kalibrering, ankare, väggar och öppningar. Resultat sparas först efter en klar sida. Oavslutade blad körs om. En lokal markör kan innehålla bladnamn för återupptagning men exporteras aldrig. Vid byte av analyslogik ska kontrollformatet versionshanteras. Den diagnostiska JSON-filen under Ritningar exporterar bara tekniska statusfält. Delning sker manuellt.

## Lagring och distribution

| Resurs | Produktion | Separat test |
|---|---|---|
| Ursprung | lapaal84.github.io | byggmangd-ai-test.github.io |
| Projekt | bygg04 | byggtest04 |
| Granskningsinställningar | byggReviewSettings, byggReviewHeightUnit | byggTestReviewSettings, byggTestReviewHeightUnit |
| PDF-arkiv | byggmangd-pdf-archive | byggmangd-test-pdf-archive |

Safari och installerad webbapp kan ha skilda lagringsutrymmen även för samma adress. Byt inte app, töm inte webbplatsdata och avinstallera inte vid felsökning.

Bygg i en separat tom katalog med Python, Git och ImageMagick. Använd exempelvis `python /sökväg/till/projekt/tools/build-test.py /sökväg/till/projekt HEAD` från den katalogen. [Byggskriptet](../tools/build-test.py) läser Git-objekt, isolerar nycklar, ger separat manifest och ikon, versionsmärker och integritetskontrollerar sex analysskript. Kontrollera alltid versionsnumret i [sw.js](../sw.js). Den nya service workern prövar nätverksnavigation i testappen utan HTTP-cache och avvisar äldre versioner efter ett nytt försök. Den sparar inga PDF-filer. Den ger ingen fullständig offlinefunktion.

Endast katalogen site med 15 tillåtna filer får efter tester överföras till [testprojektet](https://github.com/byggmangd-ai-test/byggmangd-ai-test.github.io). Kontrollera hash efter publicering. Dokumentation, tester och Git-historik hör endast hemma i utvecklingsprojektet.

## Självständig sökning i 0.5.16.2

[discovery.js](../src/discovery.js) arbetar i mm. WallReview lämnar ofiltrerade vektorsegment i den valda vyn, förteckningsmått, bågar, textankare, axlar, måttkedjor, definitioner och referensförslag. Analysen körs vid väggsökning även om referenslistan är tom. Funktionen discover grupperar linjer efter riktning och tvärläge, skär överlappande intervall, jämför väggtjocklek och letar efter smygar, avbrott, blad, karmar och hänvisningar. Båda huvudkonturerna måste finnas. Skala ensam räcker aldrig. Existerande konturer som redan täcker sträckan ska inte ge en ny vägg.

WallModel prövar råförslagen tillsammans med äldre geometri. Rena råförslag är osäkra och summeras inte. reconcile sammanför kvarvarande öppningsobservationer med resultatet. Möjlig öppning, entydig vägg och styrkt avdragsmått är olika statusar. Ett styrkt mått innebär inte att väggen får registreras. Orsaker visas per vägg och öppning. Räknare för littera, kandidater och bekräftade samband avser överlappande kategorier, de ska inte adderas.

Fasadkonturer i en vy med skala kan nu redovisas utan planträffar. project prövar lägen längs ytterväggar från byggnadens möjliga ytterkanter och vägglängd, gemensamma axelbeteckningar eller avstånd mellan storleksmatchade öppningar. Direkt och speglad orientering bevaras. En observerad fasad kan ge många alternativ. Läge i en fasad avser inte automatiskt rätt våning. Motstridig byggnads- eller våningsangivelse stoppar projektion. Text om väderstreck och sektionshöjd är kontrollunderlag. Ingen automatisk verifiering av planens nordriktning eller höjd. Inga avdrag från fasadförslag.

Analysversionen finns i databasnamn, kontrollsignatur och sparat resultat. Äldre jämförelser lämnas orörda. Kontrollen beror även på vald byggnad och våning. Den första körningen i ny version kan därför ta längre tid. Inga ändringar av PDF-arkivet eller befintligt projektformat.

För att begränsa resursåtgången har råsökningen gränser för bland annat täta linjegrupper, 50 000 prövade par med gemensamt intervall, 1 500 geometriska förslag och 400 nya konturfragment. Fasadanalysen begränsar bland annat mönsterpar och visar högst 30 lägen per kandidat. Resultaten är inte uttömmande vid tät grafik.
