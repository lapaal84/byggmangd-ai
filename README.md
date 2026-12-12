# ByggMängd AI 0.5.16.2

Läs [arbetsreglerna](AGENTS.md) och [överlämningen](docs/OVERLAMNING.md). Se [projektminnet](docs/PROJEKTMINNE.md) och [testprotokollet](docs/TESTRESULTAT.md).
Utvecklingsversion. Servera roten inklusive src och vendor över HTTPS eller lokalt med
`python -m http.server 8000 --bind 127.0.0.1`. Öppna http://127.0.0.1:8000 på samma dator.
MJS ska ha JavaScript-MIME. PDF.js 4.10.38 legacy och JSZip 3.10.1 ingår lokalt med licenser.
PDF-filer och projekt behandlas lokalt. JSON innehåller inte originalritningarna.
Behåll originalen. Webbplatsdata kan rensas av webbläsaren.

## Testa från projektroten

```sh
node tests/reference.test.cjs
python -m venv .venv
. .venv/bin/activate
python -m pip install -r tests/requirements.txt
python -m playwright install --with-deps webkit chromium
python tests/browser.py
```

Använd Node 22+ och Python 3.12. Webbläsartesterna öppnar en tillfällig server enbart på loopback.
ENGINES=webkit väljer WebKit. WEBKIT_PATH och CHROMIUM_PATH kan ange egna körbara filer.
Testerna skapar ritningar i minnet. Lägg aldrig kundritningar i Git.
Se [rapporten](RAPPORT-0.5.14.md) för facit och testgränser.

## Återläsning i 0.5.14.2

Kör även `python tests/restart.py` och `python tests/archive_batch.py` från roten.
Testerna använder nya isolerade webbläsarkontexter med genererade PDF-filer.
R06–R09 täcker 64 av 80 filer, två nya fönster efter återkoppling, namnkonflikt,
annat projekt-ID, misslyckad sparning och avbrott mellan IndexedDB och LocalStorage.

I Ritningar → Visa arkivfiler kontrolleras SHA-256 samt namn och möjliga
ritningsnummer i filnamn. Kontrollera själv projekt och revision innan
återkoppling. Äldre arkivposter saknar projekt-ID. Appen läser inte
ritningshuvuden för att avgöra vilken revision som gäller. Inga PDF-poster
skrivs om vid återkoppling. Hela den valda fillistan sparas vid ett tillfälle.
