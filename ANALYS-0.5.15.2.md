# Måttkedjor i 0.5.15.2

Öppna en ritning i Ritningar. Under vyvalet visas antalet verifierade, sannolika, osäkra och felkopplade mått, konflikter samt antalet verifierade kedjor. Antalen gäller den valda vyn och ändras inte av visningsfiltren.

## Granska på iPad

1. Välj Måttkedjor och slå på Visa stomaxlar. Kontrollera de märkta axlarna i båda riktningarna. En ensam ändsymbol med korta streck behöver stöd från flera segment som fortsätter i samma riktning.
2. Tryck på ett mått före mätning eller i panoreringsläget. A och B markerar den valda sträckans ändpunkter. Även hjälplinjerna markeras. Informationsraden ovanför ritningen anger koordinater i bildpunkter, antalet möjliga kopplingar och eventuell kedjesumma i mm. Upprepa trycket för att växla mellan närliggande träffar.
3. Om väggförslag redan finns och Alla mått är valt har väggval företräde vid panorering. Välj ett måttfilter för att granska måtten. Under kalibrering, längd- och areamätning går trycken till mätverktyget.
4. Filtrera till Endast osäkra, Sannolika eller Felkopplade. Rödtonade spärrar visas även när vanliga markeringar döljs.

## Bedömning

Den lokala sökningen tar fram högst åtta alternativa kopplingar per text. Den undersöker närliggande tvärgående linjer och måttlinjens yttersta markeringar. En skala kan prioritera en alternativ koppling. Det gör inte kopplingen verifierad. Sannolika och osäkra mått, misstänkta felkopplingar samt konflikter får inte ensamma leverera exakta längder. Mått som saknar verifierad textkoppling kan fortfarande skalmätas som uppskattningar utanför spärrade områden.

Kedjor byggs i måttlinjens lokala riktning. Delmåtten måste ligga på en gemensam rad, mötas utan lucka och täcka samma projicerade sträcka som totalmåttet. Ändpunkternas tolerans är en halv PDF-punkt. Avståndet mellan raderna ska vara 3–65 PDF-punkter. Summeringen jämförs med angivet totalmått inom 0,5 mm. Även delarnas proportioner kontrolleras. Avvikande totalmått kan därför ge konflikt även om alla uppmätta skalor ligger inom två procent.

När PDF.js levererar två intilliggande tal i samma textobjekt kan deras relativa längder, textbredd och tre tvärstreck ge ett förslag till uppdelning. Det krävs en gemensam styrkt kedja innan de används som verifierade delmått. Korta mått utan oberoende stöd får lägre tillförlitlighet. Algoritmen avgör inte på egen hand att en kort sträcka är en väggtjocklek.

## Underlag till nästa steg

Varje godkänd kedja i den öppna vyn lämnar punkter, riktning, kumulativa avstånd i mm, totalmått och hjälplinjer i wallSupport. Dessa kan senare jämföras med väggkonturer. Inga väggar genereras av kedjorna och ingen ny projektdata behöver sparas. Koordinaterna i points är i aktuell PDF-vy. offsetsMm följer totalmåttets riktning från första punkten.

Sökningen är begränsad för att hålla nere beräkningskostnaden. Täta överlapp, brutna baslinjer, förskjuten måtttext, kedjor med flera alternativa vägar och rasterritningar kan fortfarande ge ofullständigt resultat. Närliggande parallella byggdelar kan dela projektion. Bekräfta väggens identitet mot ritningen innan mängdning.

## Tester

Kör även alla tester i dokumentationen för 0.5.15 och 0.5.15.1.

~~~sh
node tests/chains.test.cjs
python tests/chains.py
node tests/metrics-benchmark.cjs
~~~

Webbläsartestet skapar syntetiska PDF-sidor med vinklarna 0, 90 och 31 grader. Det kontrollerar två kedjor per sida, korta mått, felkopplingar, axlar med ensam ändsymbol, filter och tryck på markeringar. Prestandatestet mäter analysmodulen i Node på 720 mått och 12 160 segment, utan PDF-rendering eller verklig iPad.
