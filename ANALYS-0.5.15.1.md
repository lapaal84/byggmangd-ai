# Ritningsgranskning 0.5.15.1

Den här korrigeringen ersätter reglerna för skalstöd och konfliktspärrar i 0.5.15. Projektformat, IndexedDB, manuellt sparade skalor och beräkningsformler är oförändrade.

## Kontroll på iPad

1. Kontrollera versionsnumret och antalet sidor i Ritningar. Öppna en ritning utan att importera om den.
2. Öppna Visa källor. Kontrollera att PDF-formatet överensstämmer med ritningsstämpeln. Jämför aktiv skala, alternativ utskrift och geometriskt uppmätt skalstock.
3. Slå av och på Visa måttkällor. Grönt med cirkel anger godkänd koppling, orange med romb kräver granskning och rött kryss anger konflikt. Äldre gula sökträffar i textlagret är inte måttbevis.
4. Kontrollera axelnamnen. En axel kan ha två ändsymboler men ska bara listas en gång.
5. Mät över en grön måttlinjes hjälplinjer och jämför det visade värdet med ritningen. Kontrollera också en orange koppling. Den ska inte tilldelas ett exakt mått från den osäkra texten.
6. Kontrollera efter omstart att tidigare väggar, projekt, ritningar och kalibrering finns kvar.

## Metod och begränsningar

- Formatjämförelsen använder sidans båda dimensioner för A0–A6 i båda orienteringarna. Avvikelsen får understiga 1,5 procent per sida. Utskriftsalternativ kräver närliggande formatangivelser med förväntat skalförhållande. Enbart kvoten två räcker inte. Beskärning och stämplar med stor separation kan försvåra tolkningen.
- Skalstocken behöver gemensam baslinje, nollpunkt, minst ett mellanvärde, slutvärde och meterangivelse. Även omärkta delstreck tillåts. Ett grafiskt felaktigt mellanvärde ger inget skalstöd.
- Samma projicerade sträcka får en röst. Totalmått får inte en extra röst ovanpå delmåtten. Konsensus kräver minst tre stöd och mer än hälften av de räknade rösterna. Det är en geometrisk uppskattning av oberoende. Mått som delar en systematisk ritningsavvikelse kan ändå vara korrelerade.
- Avvikelse från huvudskalan räcker inte för att klassa en enstaka text som felaktig. Kopplingens geometri, tvetydiga kandidater, axlar och kedjesummor bedöms separat. Gränserna för skaljämförelse och kedjeavvikelse är fortfarande 2 procent och 0,5 mm.
- Överlapp mellan mätningens omslutande rektangel och ett spärrat område stoppar mätningen. Detta kan spärra mer än nödvändigt, särskilt vid diagonaler. Utan tillräckligt stöd utanför en konflikt spärras hela vyn. Motstridiga skalstockar och konkurrerande skalgrupper kan också spärra hela vyn.
- Grön markering är en maskinell bedömning av måttkopplingen. Kontrollera verkliga byggritningar före kalkylanvändning. Rasterbilder utan textlager och symboler som helt saknar motsvarande linjegeometri omfattas inte.

## Regressionstester

Kör kommandona i ANALYS-0.5.15.md samt python tests/paper.py. Det nya testet skapar en syntetisk liggande A1 i minnet. Tio källor bygger på rapporterade skalrelationer. Två extra texter på samma sträcka skapar en avsiktlig lokal konflikt. Inga privata PDF-filer används. Testet avser inte att reproducera alla 58 rapporterade kopplingar.
