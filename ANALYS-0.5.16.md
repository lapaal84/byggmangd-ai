# ByggMängd AI 0.5.16

## Praktisk granskning på iPad

Öppna en planritning, kontrollera mätskalan och ange byggnad, våning och vägghöjd i mm. Kör Sök vägglinjer. Den nya panelen Sammanhängande väggar visar ett förslag per rekonstruerad sträcka. Den tidigare listan och dess registreringsknappar finns kvar. Jämför bilderna genom att växla mellan Referens 0.5.15.2 och Alla rekonstruerade. Välj Avvikelser för att börja med riskerna. Tryck på ett förslag i listan eller på väggen i ritningen utanför aktiv mätning. Gult markerar dörrar och ljusblått fönster.

Sammanställningen i den nya panelen gäller endast aktuell vy. Inga väggar eller material läggs till automatiskt i projektet. Den tidigare registreringsvägen, CSV-exporten, projektformatet och PDF-arkivet är oförändrade. Addera inte förhandsgranskningen till väggregistret. Vid ändring av referensförslag eller kalibrering bör sökningen köras om.

## Geometri och mängder

- WallModel använder lokala millimeter och utgår från den tidigare motorns förslag. Riskmarkerad grafik undantas. Två överlappande parallella konturer krävs. Täckningen kontrolleras även när referensmotorn redan har överbryggat ett avbrott. Kortare mellanpartier kan ingå i en längre kedja. Parallella alternativ samlas och oförenliga överlapp spärras.
- Varje lucka granskas separat. Kontrollerna använder båda smygarna samt öppningsmått från förteckning, dörrbåge eller karmstöd. En moduluppgift utan styrkt öppningshöjd ger inget exakt avdrag. Fönster som går genom kontinuerliga linjer behöver särskilt karmstöd. Måttkedjor måste nå samma ändpunkter med sina hjälplinjer. Axelträffar visas som kompletterande stöd.
- ID består av ett kort filprefix, sida, vy och ordningsnummer inom den aktuella analysen. Det är ingen permanent projektidentitet. En vägg kan få ett annat nummer efter ändrade sökinställningar.
- Vid vinkelräta T-anslutningar behålls den genomgående väggen. Där ägarskapet inte kan avgöras vid hörn och kryss visas en preliminär fördelning med kontrollkrav. Prioritetsordningen är tjocklek, längd och riktning. Sneda anslutningar med möjlig överlapp spärras. Väggens kontur och mängdgrundande längd redovisas separat.
- Brutto för en sida är längd gånger inställd höjd. Dörrar och fönster redovisas separat. Överlappande öppningar, samma öppning tilldelad flera väggar och omöjliga areor ger spärr. Netto lämnas öppet för ofullständiga avdrag. Mätvärden och nominell tjocklek redovisas var för sig.
- Vid matchande väggdefinition och entydiga konturer används medelvärdet av skiktets båda gränslängder, med avdrag för överlapp. Modellen förutsätter linjära avslut och genomgående öppningar. Oklar skiktordning eller saknad skiktgräns kan lämna längden okänd. Detaljer för smygar, infästningar och partiella genomföringar kräver separat kontroll.
- Verifierad avser geometriskt styrkt längd, lokalt typstöd och konsistent tjocklek utan känd avvikelse. Höjden kommer fortfarande från användarens inmatning. Summeringen omfattar verifierade och sannolika förslag. Osäkra och motstridiga förslag hålls utanför. Även sannolika förslag behöver kontrolleras före kalkyl. Identiska material och dimensionsangivelser summeras per enhet. Spill tillämpas före sammanslagning. Oklara recept särredovisas.

## Samordning

Kör Kontrollera mot andra ritningar för kompletterande analys av importerade blad ett i taget. Fasadkontrollen använder geometrisk skalkontroll och relativa lägen och storlekar för minst två öppningar. K-planer kräver registrering med gemensamma axelkors innan ändpunkterna kan jämföras. Sektioner ger höjdkandidater. Flera möjliga matchningar hålls isär. En enda träff bevisar inte rätt våning eller fasadriktning. Samordningen påverkar inga avdrag och ska inte användas som kontroll av att samtliga öppningar hittats.

## Praktiskt referensfall

Användarens referens från 0.5.15.2 är 121 förslag, varav 35 med typ och 86 okända, på A-40-1-0101.pdf. Byggnad A, våning 10, höjd 2715 mm, tjocklek 70–500 mm och båda filtren aktiva. Ta samma vy och jämför referenslistan innan inställningarna ändras. Kontrollera särskilt YV02 i utbyggnaden. Följ varje dörrs båda smygar, kontrollera hörn och jämför antalet avdrag med faktiska öppningar. Totalmått får bara styra hela väggen om ändpunkterna överensstämmer. Originalfilen ingår inte i testpaketet och har inte körts här.

## Reproduktion

Kör tidigare testsviter enligt dokumentationen för 0.5.15 till 0.5.15.2. Lägg till följande från projektroten.

~~~sh
node tests/walls.test.cjs
node tests/walls-benchmark.cjs
python tests/walls.py
python tests/coordination.py
~~~

För direkt jämförelse kan PRIOR_HTML sättas till en lokalt sparad 0.5.15.2-indexfil med motsvarande lagringsnycklar. Webbläsartesterna genererar enbart syntetiska handlingar i isolerade profiler. Prestandatestet gäller endast väggmodulen i Node. Kontroll på fysisk iPad återstår.

## Nästa etapp

Inför en gemensam projektidentitet för väggar över blad, revisioner, våningar och delplan. Kontrollera fasadriktning och våningshöjd med nivåer. Lägg till en explicit väg från granskat förslag till mängdregister med samma identitet och skydd mot befintliga delsegment. Utvärdera sneda och materialspecifika avslut mot verkliga detaljritningar.
