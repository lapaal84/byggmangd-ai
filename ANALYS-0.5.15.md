# Ritningsvyer i 0.5.15

Öppna en sida under Ritningar. Välj vy och öppna sammanfattningen för måttkällor. Kontrollera avgränsningen och vald mätskala före mätning. Använd två punkter på samma måtts hjälplinjer för att prioritera ritningsmåttet. I övriga fall visas skalmätning som uppskattning med okänd osäkerhet. Väggregistrets källfält följer med till CSV.

Välj en styrkt vy med minst tre axelkors som koordinatreferens. Vid sidbyte prövas båda orienteringarna. Måttresultat visar ändpunkterna i referensens millimeter med origo uppe till vänster och y nedåt. Referensen lever bara i minnet. Välj en ny vid byte av byggnad eller plan. Samma axelnamn kan återkomma i andra byggnader. Kontrollera alltid ritningssambandet.

## Avgränsningar

- Vektor-PDF med textlager. Sökningen använder rektangulära ramar eller fria spalter. Överlappande skalor kan kräva manuell kontroll. En skaltext ensam är inte verifiering.
- Mått i mm eller med m-suffix. Sammanhängande måttlinjer, tvärgående hjälplinjer och ungefär centrerad text. Skalstock från noll med minst tre markeringar och m på slutvärdet. Symboler och brutna linjer kan missas.
- Skalavvikelse över 2 procent, skillnad över 0,5 mm i identifierad måttkedja eller motstridiga axelkors spärrar vyn. Gränserna är heuristiska, inte en garanti för noggrannhet. En missad konflikt kan inte spärras.
- Inpassning kräver tre gemensamma icke-kollinjära axelkors och högst 10 mm restfel. Ingen 3D-projektion eller automatisk fasadkoppling från bara en axelrad. En lyckad inpassning verifierar inte en byggdel.
- PDF-banorna behåller kubiska kontrollpunkter, målningstyp och grundläggande stilinformation för den öppna vyn. Ingen dörrklassning från kurvor i detta steg.
- Ingen ändring av arkivformat, PDF-databas eller mängdformler. Analys vid öppning sker i huvudtråden. Kontrollera tid och minne på fysisk iPad.

## Reproduktion

Kör från projektroten med Node, Python-paketen i tests/requirements.txt samt Playwright WebKit och Chromium. Ange vid behov WEBKIT_PATH och CHROMIUM_PATH.

~~~sh
node tests/reference.test.cjs
node tests/metrics.test.cjs
python tests/browser.py
python tests/views.py
python tests/restart.py
python tests/archive_batch.py
EXTRA_PAGES=1 python tests/archive_batch.py
~~~

Testerna genererar syntetiska PDF-filer i separata webbläsarprofiler. De två arkivvarianterna startar med 64 kopplade filer och 99 sidor. Efter återkoppling förväntas 80 filer och 115 respektive 117 synliga sidor med samma arkivnycklar efter två nya fönster.
