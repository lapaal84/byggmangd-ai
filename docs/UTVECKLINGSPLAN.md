# Utvecklingsplan och acceptans

Versionerna är mål för funktion och kvalitet. Ändringar i ordningen dokumenteras i [beslutsloggen](BESLUTSLOGG.md). Resultaten finns i [testprotokollet](TESTRESULTAT.md).

| Version | Status och prioritet | Krav för godkännande |
|---|---|---|
| 0.5.14, .1 och .2 | Infört | Lokala bibliotek, säker PDF-inläsning, reproducerbara basfall, återläsning och kontrollerad arkivkoppling |
| 0.5.15 | Infört, korrigerat senare | Separata vyer, skalstöd, kurvor och registrering med kontrollerade axelkors |
| 0.5.15.1 | Infört | A1/A3 ger rätt utskriftsskala, verkliga konflikter spärras lokalt när möjligt |
| 0.5.15.2 | Infört | Måttkedjor i flera riktningar, stomaxlar, källstatus, filter och klickbara ändpunkter |
| 0.5.16 | Infört som förhandsgranskning, brister i verkligt fall | Referensmotor kvar, styrkta öppningar, mått och avdrag går att följa |
| 0.5.16.1 | Stabilare i praktiskt test, mängder underkända | Se de fem etapperna och iPad-protokollet |
| 0.5.16.2 | P0, korrigering | Råa konturpar och fristående öppningar, oberoende fasader, diagnos, separata lager. Kräv även praktiskt test enligt nedan |
| 0.5.17 | Blockerad | Automatisk samordning av plan, fasad, sektion, K och förteckningar. Verifiera våning, orientering och entydiga öppningslägen även vid spegling. Avstå vid konkurrerande träffar |
| 0.5.18 | Planerad | Samma objekt i olika blad eller revisioner räknas en gång. Bevara historik och manuella beslut vid byte |
| 0.5.19 | Planerad | Verkliga rums- och konstruktionshöjder per delsträcka, skiktordning, hörn och skilda materialavslut mot facit |
| 0.5.20 | Planerad | Fysisk iPad klarar stora paket, gester, kontrollerad uppdatering och offlineomstart utan databortfall |
| 0.6.0 | Planerad | Samlad projektanalys för avtalade byggdelar, avvikelsegranskning, XLSX med flikar och spårbara summeringar som stämmer mot testprojekt |
| Efter 0.6.0 | Förslag, ej versionssatt | Bredda verifierade byggdelar och PDF-varianter, mät felandel per kategori och utvärdera lokal tolkning av skannat underlag |

## 0.5.16.1 i fem etapper

1. **Stabilitet, punkter 14–23.** Begränsa aktiva dokument, städa sidresurser, kontrollera startversion och skript, pausa, avbryt, visa procent, återuppta, exportera diagnos, belastningstesta och kontrollera arkiv. Kräv återstart med samma registrerade mängder och samtliga sidor. Bekräfta på fysisk iPad.
2. **Öppningar, punkter 1–4.** Spåra sammanslagningar, bevara mittpunkter, sök littera oberoende av förslag och använd även bortfiltrerade karmar, smygar och bågar. Kräv att varje styrkt öppning dras av en gång och att osäkra träffar förklaras.
3. **Väggar, punkter 5, 7 och 8.** Pröva konturer, mellanpartier, alternativa längder och grupperade knutpunkter. Kräv hela kontrollväggen inklusive flera dörrar och inga bryggor genom ostyrkta luckor.
4. **Material, punkter 6, 9 och 10.** Stäm av gemensamma skikt, väggtypsdefinitioner och hörnavdrag mot kontur och förteckning. Kräv separat längd, bruttomängd, avdrag, spill och beställning. Oklara avslut ska flaggas.
5. **Granskning, punkter 11–13.** Jämför samma referensurval, visa diagnostik på iPad, kör äldre och nya tester. Verifiera referensstatistik, anslutningar, öppningar och lager mot originalritning lokalt.

**Spärr för 0.5.17** gäller tills både stabilitet och väggrekonstruktion i den korrigerade 0.5.16-serien har verifierats på fysisk iPad och användaren uttryckligen godkänt resultatet. Godkänd automatisk testpublicering räcker inte.

### Praktiska kriterier för 0.5.16.2

- Öppna sparat iPad-projekt, bekräfta rätt version, 80 filer och 117 sidor. Bekräfta referens 121/35/86 vid samma inställningar.
- Kontrollera tre ytterväggar i utbyggnaden och anslutande innervägg, en sidodörr och två dörrar i ändväggen. Följ ändpunkter och korta mellanpartier. Jämför verkliga längder och avdrag mot tillgängliga mått. Ett större antal förslag är inte ett facit.
- Granska orsakssummeringen och växla mellan tidigare motor, ny status och ny typ. Kontrollera återstående markeringar med mått, alternativ och osäkra öppningar avstängda.
- Kör samordning från ny analys, kontrollera eventuell våningskonflikt, paus, återstart, återanvändning och export av teknisk rapport. Godkänn inga automatiska avdrag för alternativa fasadlägen.
