# Projektminne för ByggMängd AI

## Uppdrag

En användare ska på iPad kunna välja flera PDF-filer och ZIP-arkiv i ett steg, låta programmet tolka och samordna handlingarna lokalt och få spårbara mängder. Minska manuell mätning och låt granskningen börja med avvikelser. Minimera kostnaden. Ingen obligatorisk betald AI, extern ritningstjänst eller användarserver. Behåll pekstyrning och möjligheten att installera appen på hemskärmen.

## Permanent kravbild

- Identifiera projektets byggnader, våningar, rum, bladtyper, revisioner, vyer, pappersformat och skalor. Bevara vektorer, kurvor, dörrbågar, fyllningar och färger. Filtrera möbler, trappor, skraffering och hänvisningar utan att förstöra legitim geometri.
- Läs mått, hjälplinjer, delmått och totalmått även i roterade vyer. Skilj alternativa utskrifter från lokala skalor. Kontrollera mot skalstockar, stomaxlar och oberoende mått. Hantera förskjutning, rotation och spegling mellan plan, fasad, sektion och konstruktion.
- Rekonstruera hela väggar genom styrkta öppningar. Identifiera dörrar, fönster, väggtyper, verkliga längder, tjocklekar, anslutningar och materialskikt. Visa valbar vägg, typfärg, källor, ändpunkter, alternativ och tillförlitlighet. Identifiera verkliga rumshöjder och konstruktionshöjder, även skiftande nivåer.
- Mängda väggar, grundkonstruktioner, betong, stomme, bjälklag, tak med lutning, takstolar, isolering, skivor, fasadbeklädnad, byggnadssnickerier och övriga relevanta byggdelar och material. **Undanta markarbete, el, VVS och målning.**
- Summera per byggnad, plan, rum, byggdel, väggtyp och material där underlaget medger det. Förhindra dubbelräkning mellan skikt, flera vyer, våningar, filer och revisioner. Skydda manuella ändringar och registrerade mängder. Prioritera verifierade ritningsmått. Märk skaluppskattningar och osäkerhet.
- Redovisa beräkningar, avdrag, spill och beställning. Målet är XLSX med separata flikar, spårbara källor och beräkningar. Dagens export är CSV. Säkerhetskopiering i JSON omfattar inga PDF-original.
- Hantera långa analyser i steg och bevara färdiga resultat. Ge användaren förlopp, paus, avbrott, återupptagning och lokal teknisk rapport utan projektuppgifter. Behåll äldre projekt och PDF-arkiv genom versionsbyten.

## Status och källor

0.5.16.2 fokuserar på stabilitet och förhandsgranskning. Automatiken omfattar delar av kravbilden. Full projektmängdning, automatisk höjdtolkning och revisionssäker samordning återstår. Använd [överlämningen](OVERLAMNING.md) för versioner, [planen](UTVECKLINGSPLAN.md) för godkännande och [byggreglerna](BYGGREGLER.md) för beräkning.

Underlaget består av tillgänglig Git-historik, befintliga rapporter och användarens beskrivningar och iPad-bilder. Inga originalritningar, kundnamn, filnamn från verkliga projekt eller enhetsloggar behövs i projektminnet. Detaljer som saknas listas i [versionshistoriken](VERSIONSHISTORIK.md).
