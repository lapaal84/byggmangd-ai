# Regler för mätning och mängder

## Källor och geometri

1. Håll isär PDF-punkter, bildpunkter och millimeter. Vid skala 1 till S ger en PDF-punkt normalt S × 25,4 / 72 mm före vytransform. Beakta användarenhet och zoom. Kontrollera sidformat och skala per vy. En alternativ utskrift innebär inte automatiskt en andra vy.
2. Välj mått med entydiga ändpunkter och hjälplinjer på samma sträcka. Kontrollera att delarna täcker totalen utan luckor eller överlapp. Upprepade etiketter är inte oberoende bevis. Sök alternativa kopplingar innan avvikelse klassas. Skalan ensam kan inte bekräfta ett mått.
3. Använd geometriskt verifierad skalstock, måttkedja och axlar som stöd. Vid skaluppskattning redovisas källa och känd eller okänd osäkerhet. Spärra verklig konflikt lokalt om området kan avgränsas säkert. Visa osäkra kopplingar separat.
4. Matcha samma byggnad, plan, vy, revision och fysisk sträcka. Rotering, spegling och förskjutning kräver gemensamma referenser. Samma höjdtal eller samma öppningsbredd bevisar inte samband.
5. Behåll referensförslag. Gruppera alternativa konturer och skikt för samma vägg. Ett väggavbrott kräver styrkta smygar och öppningsstöd. Ett kort mellanparti utan eget förslag kräver stöd på båda sidor. Kontrollera att varje fysisk öppning tillhör en enda vägg. Fasaden kan bekräfta samma öppning utan att skapa ett andra avdrag.

## Beräkning

- Geometrisk konturlängd redovisas separat. Använd styrkt längd om tillgänglig. Räkna genom öppningar. Dra bort unionen av anslutningsintervall en gång. Genomgående vägg har företräde vid T. Vid hörn är prioritet efter tjocklek och längd ett förslag som kräver kontroll mot skiktens avslut.
- För konstant höjd i meter gäller brutto på en sida = längd × höjd. Summera dörrarnas respektive fönstrens bredd × höjd i m². Netto = brutto − dörrar − fönster. Exempel med syntetiskt facit ger 5,1 × 2,7 − 0,9 × 2,1 − 1,2 × 1,2 = 10,44 m². Beräkna skilda höjder separat när de kan verifieras.
- Modulmått utan styrkt öppningsmått, saknad höjd, överlapp, dubbla värdväggar eller orimlig nettoarea får inte ge verifierad nettomängd. Referensmotorns manuella godkännande kräver egen granskning.
- Behåll skiktföljd från definition. Skilj nominell från uppmätt tjocklek. Intilliggande regel och isolering kan dela samma djup när dimensioner och total stämmer. Båda materialen behövs. Två verkliga gipsskikt räknas två gånger. Använd konturernas faktiska ändar och mittlängd mellan gränser vid linjärt avslut. Markera tvetydig sida eller saknad gräns. Dra endast av öppningar som går genom materialet. Dagens modell antar genomgående öppningar vid skiktsummering.
- Recept från [quantities.js](../src/quantities.js) använder brutto, netto eller längd gånger faktor. Stående c/c i mm ger takavrundning av längd i mm / c/c plus ett. Multiplicera med höjd för löpmeter. Liggande c/c byter längd och höjd. Sex meter vid 600 mm ger 11 reglar. Två fristående tremetersväggar ger 12. Kontrollera gemensamma ändreglar.
- Summera per väggtyp och identiskt material, dimension och enhet. Beräkna spill per recept före summering. Spill = teoretisk mängd × spillprocent / 100. Beställningsmängd = teoretisk mängd + spill. Ingen förpackningsavrundning antas. Behåll precision till presentation.
- Lutande takarea = horisontell projektionsarea / cos(lutning i grader × π / 180). Behandla varje takfall med egen lutning. Indata måste vara geometriskt rimliga.
- Förhandsgranskning visar verifierade och sannolika förslag i aktuell vy. Osäkra och motstridiga utesluts från summeringen. Äldre registrerade mängder skrivs inte om. Överlappskontroll på samma sida ersätter inte framtida revisionskontroll. [Kända begränsningar](KANDA_PROBLEM.md).
