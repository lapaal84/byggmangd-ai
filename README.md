# ByggMängd AI 0.5.14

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
