"""Measure resident PDF workers after opening a synthetic archive, before review."""
from pathlib import Path
import time,sys
exec(Path('tests/archive_batch.py').read_text().split('def run(')[0])
os.environ['EXTRA_PAGES']='1'
files=[dict(name='plan-%d.pdf'%i,mimeType='application/pdf',buffer=base64.b64decode(drawing(i))) for i in range(80)]
with sync_playwright() as pw:
    for root in sys.argv[1:] or [os.getenv('APP_ROOT','.')]:
        with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=root)) as http:
            threading.Thread(target=http.serve_forever,daemon=True).start()
            browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
            page=browser.new_page(**pw.devices['iPad Pro 11'])
            page.set_default_timeout(240000)
            page.goto('http://localhost:%d/'%http.server_port)
            page.wait_for_function('window.pdfjsLib && !busy')
            version=page.locator('header small').inner_text()
            t=time.monotonic()
            page.locator('#files').set_input_files(files)
            page.wait_for_function('!busy && docs.size===80 && sheets.length===117')
            print(version,'80/117 import',round(time.monotonic()-t,2),'s, workers',len(page.workers))
            if version=='0.5.16.2':
                assert len(page.workers)<=4
            browser.close()
            http.shutdown()
