"""Kör från projektroten. Använd endast syntetiska handlingar."""
import io
import json
import os
import threading
import zipfile
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from reportlab.pdfgen.canvas import Canvas

class Static(SimpleHTTPRequestHandler):
    extensions_map = {'.mjs': 'text/javascript'}
    def log_message(self, *args):
        pass

def drawing(label):
    output = io.BytesIO()
    c = Canvas(output, pagesize=(600, 400), invariant=True)
    c.drawString(40, 350, 'PLANRITNING 1:100 ' + label)
    c.drawString(60, 220, 'YV01')
    mm = 72 / 25.4 / 100
    for y in (100, 100 + 200 * mm):
        c.line(40, y, 40 + 6000 * mm, y)
    c.save()
    return output.getvalue()

def upload(name, data, mime='application/pdf'):
    return {'name': name, 'mimeType': mime, 'buffer': data}

def run(pw, engine, url):
    options = {}
    if os.getenv(engine.upper() + '_PATH'):
        options['executable_path'] = os.environ[engine.upper() + '_PATH']
    browser = getattr(pw, engine).launch(**options)
    page = browser.new_page(**pw.devices['iPad Pro 11'])
    page.set_default_timeout(12000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: (errors.append(d.message), d.dismiss()))
    page.on('console', lambda m: print(engine, m.text) if m.type == 'error' else None)
    page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') and not r.url.startswith(url) else None)
    page.goto(url)
    ready = '() => window.pdfjsLib && !busy && !document.querySelector("#files").disabled'
    page.wait_for_function(ready)
    assert page.evaluate('pdfjsLib.version') == '4.10.38'
    old = json.loads(Path('tests/legacy.json').read_text())
    page.locator('input[accept=".json"]').set_input_files('tests/legacy.json')
    page.wait_for_function("() => state.project === 'Äldre test'")
    assert page.evaluate("state") == old
    page.reload()
    page.wait_for_function(ready)
    assert page.evaluate('state') == old
    assert page.evaluate('mats(state.walls)[0].slice(0,4)') == ['Gips','m²',10,11]
    with page.expect_download() as dl:
        page.evaluate('csv()')
    content = dl.value.path().read_text(encoding='utf-8-sig')
    assert '"Gips";"m²";"10,00";"11,00"' in content and '"Äldre test"' in content
    print(engine, 'JSON, LocalStorage, material och CSV OK')
    data = drawing('A')
    picker = page.locator('#files')
    picker.set_input_files(upload('a.pdf',data))
    page.wait_for_function('() => !busy && sheets.length===1')
    for test, name in [('D001','a.pdf'),('D002','b.pdf')]:
        picker.set_input_files(upload(name,data))
        page.wait_for_function('() => !busy')
        assert page.evaluate('[docs.size,sheets.length,state.files.length]') == [1,1,1]
        print(engine, test, 'OK')
    buf = io.BytesIO()
    with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('folder/c.pdf', drawing('B'))
    picker.set_input_files(upload('ritningar.zip',buf.getvalue(),'application/zip'))
    page.wait_for_function('() => !busy && sheets.length===2')
    assert page.evaluate('sheets.every(s=>s.types.includes("YV01") && s.scales.includes(100))')
    page.evaluate('openReview(0)')
    page.wait_for_function('() => !!reviewPage')
    result = page.evaluate("""async () => {
      const pdf = await docs.get(sheets[0].key).getPage(1);
      const segs = vectorSegments(await pdf.getOperatorList(),reviewVP);
      const walls = candidates(segs,reviewMeters(),70,500);
      return walls.map(w=>[w.length,w.th]);
    }""")
    assert len(result)==1 and abs(result[0][0]-6)<.001 and abs(result[0][1]-200)<.1, result
    page.evaluate("() => { $('reviewRef').value=2000; $('rv_calibrate').click() }")
    page.evaluate("ro.scrollIntoView({block:'center'})")
    page.wait_for_function("() => ro.getBoundingClientRect().width>0")
    b = page.evaluate('ro.getBoundingClientRect().toJSON()')
    assert not page.evaluate("archiveErrors")
    assert page.evaluate("async () => (await archivedBytes({blob:new Blob([new Uint8Array([37,80])])}))[1]") == 80
    for dx in (60,260):
        page.touchscreen.tap(round(b['left']+dx),round(b['top']+50))
    page.wait_for_function("reviewPoints.length===2", timeout=2500)
    page.evaluate("$('fineOK').click()")
    measured = page.evaluate('reviewMeters()*200/reviewZoom')
    assert abs(measured-2)<.03, (measured, page.evaluate('reviewPoints'), errors)
    page.reload()
    page.wait_for_function(ready)
    assert page.evaluate('[docs.size,sheets.length,state.walls.length]') == [2,2,1], page.evaluate("[docs.size,sheets.length,state.files,document.getElementById('progress').textContent]")
    # Different content under the same filename must survive a restart.
    picker.set_input_files(upload('a.pdf',drawing('C')))
    page.wait_for_function('() => !busy && sheets.length===3')
    if engine == 'chromium':
        # Recreate an older Blob record alongside new binary entries.
        page.evaluate("""async () => {
          const key=sheets[0].key;
          const {name,data}=await archiveOp('readonly',o=>o.get(key));
          await archiveOp('readwrite',o=>o.put({key,name,blob:new Blob([data])}));
        }""")
    page.reload()
    page.wait_for_function(ready)
    assert page.evaluate('docs.size===3 && sheets.length===3 && state.files.every(f=>docs.has(f.hash))')
    assert not errors, errors
    print(engine, browser.version, 'PDF, ZIP, YV01, rendering, geometri, kalibrering och IndexedDB OK')
    browser.close()

with ThreadingHTTPServer(('127.0.0.1',0),Static) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    for engine in os.getenv('ENGINES','webkit chromium').split():
        run(pw, engine, 'http://127.0.0.1:%s/' % server.server_port)
