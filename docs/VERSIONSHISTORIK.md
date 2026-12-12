# Versionshistorik

Git-identifierare avser utvecklingsprojektet respektive [testmiljöns historik](https://github.com/byggmangd-ai-test/byggmangd-ai-test.github.io/commits/main/). Status för senaste version finns i [överlämningen](OVERLAMNING.md).

| Version | Kod | Testbygge | Ändring och belägg |
|---|---|---|---|
| 0.5.13.5 | 3828637 | Produktion | Ursprunglig uppladdning i tillgänglig historik. Åtta referensfall reproducerade enligt 0.5.14-rapporten. |
| 0.5.14 | 9e34670 | e8608f5 | PDF.js 3.11.174 ersatt med 4.10.38 legacy för CVE-2024-4367. Lokala beroenden, geometri och mängdmoduler. 24 körda Node-fall. [Rapport](../RAPPORT-0.5.14.md) beskriver ett tidigare uppladdningshinder som senare löstes. |
| 0.5.14.1 | 7d6dd09 | 0e69400 | Återställ varje fil för sig och uppdatera listan. 64 öppna och 16 utan koppling på iPad. |
| 0.5.14.2 | a432640 | ad471ce | Gemensam verifierad arkivkoppling och avbrottstest. 80 av 80 filer och 117 sidor efter återställning. [Arkivrapport](../README.md) |
| 0.5.15 | 61f2d53 | 31cec9f | Vyer, koordinater, vektorer och index. Verkligt blad gav falsk konflikt. [Rapport](../ANALYS-0.5.15.md) |
| 0.5.15.1 | c2943eb | b80f4cc | Pappersformat, skalstock, lokala konflikter. Skala styrkt och två axlar i praktiskt fall. [Rapport](../ANALYS-0.5.15.1.md) |
| 0.5.15.2 | d90bf1f | 75865f3 | Måttkedjor, axlar, status och klickbara källor. En kedja och tre axlar på iPad. [Rapport](../ANALYS-0.5.15.2.md) |
| 0.5.16 | 2eec901 | b0943a3 | Parallell väggmodell med preliminära mängder. Syntetiska tester godkända men verklig samordning startade om. [Rapport](../ANALYS-0.5.16.md) |
| 0.5.16.1 | 100b8e2 och 7ce4427 | 13cfdf2 | Resurshantering, kontrolljournal, öppningsgeometri, material, paus, felrapport och projektminne. [Testresultat](TESTRESULTAT.md) |

## Historiska luckor

Tidigare versioner före 0.5.13.5 har inga separata snapshots i den tillgängliga commitkedjan. Den fullständiga ursprungliga granskningsrapporten och alla äldre konversationer finns inte som källfiler här. De åtta praktiska iPad-kontrollerna rapporterades godkända före 0.5.15. Individuella protokoll, enhetsmodell, iPadOS-version, minnestoppar och systemloggar saknas. Komplettera med avidentifierade belägg när sådana finns. Äldre rapporter beskriver respektive tidpunkt.

## 0.5.16.2

Baserad på 255afdd. Praktisk återrapportering i 911f569. Appkod d3d98eb introducerar fristående råkontur- och öppningsanalys, fasadförslag, lagerväljare och versionsbundna samordningsresultat. Se [protokollet](TESTRESULTAT.md) och [överlämningen](OVERLAMNING.md) för publicering och kvarvarande verifiering.
