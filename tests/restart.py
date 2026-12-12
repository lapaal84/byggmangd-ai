"""Fresh window, same isolated browser storage. Never connects to a user profile."""
import os
import threading
import base64
import functools
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from reportlab.pdfgen.canvas import Canvas
from io import BytesIO

class Static(SimpleHTTPRequestHandler):
    extensions_map = {'.mjs':'text/javascript'}
    def log_message(self,*args):
        pass

def pdf():
    data = BytesIO()
    canvas = Canvas(data, invariant=True)
    for i in range(2):
        canvas.drawString(30, 200, 'PLANRITNING 1:100 YV01 ' + str(i))
        canvas.showPage()
    canvas.save()
    return base64.b64encode(data.getvalue()).decode()

def run(pw, engine, url):
    browser = getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    context = browser.new_context(**pw.devices['iPad Pro 11'])
    def reopen(fault=''):
        p=context.new_page()
        p.set_default_timeout(12000)
        if fault:
            p.add_init_script(fault)
        p.goto(url)
        p.get_by_role('button',name='Ritningar',exact=True).click()
        p.wait_for_function('window.pdfjsLib && !busy && !document.querySelector("#files").disabled')
        return p
    def verify(p):
        rows=p.locator('#analysislist tbody tr')
        assert rows.count()==2 and p.locator('#sheet option').count()==2, p.inner_text('#progress')
        assert rows.first.is_visible() and 'test.pdf' in rows.first.inner_text()
        assert p.evaluate("state.files.length===1 && docs.size===1 && state.project==='Test A'")
        assert p.evaluate("async () => await archiveOp('readonly',o=>o.count())===1")
        rows.nth(1).click()
        p.wait_for_function('!!reviewPage && sheets[reviewIndex].page===2')
        p.close()
    p=reopen()
    p.evaluate("""async raw=>{
      const data=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
      const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
      state.project='Test A';
      state.files=[{name:'test.pdf',size:data.length,hash:key}];
      save();
      await archiveOp('readwrite',o=>o.put({key,name:'test.pdf',data}));
    }""",pdf())
    p.close()
    verify(reopen())
    print(engine,'R01 fresh window + visible rows + review OK')
    verify(reopen("""IDBObjectStore.prototype.getAll=function(){throw new Error('bulk read unavailable')}"""))
    print(engine,'R02 bulk read unavailable OK')
    verify(reopen("""const openDB=indexedDB.open.bind(indexedDB);let first=true;
        indexedDB.open=(...args)=>{if(first){first=false;throw new DOMException('interrupted','UnknownError')}return openDB(...args)}"""))
    print(engine,'R03 transient open error OK')
    p=reopen()
    p.evaluate("async()=>{state.files=[];save()}")
    p.close()
    p=reopen()
    assert p.locator('#analysislist tbody tr').count()==0
    assert p.evaluate("state.files.length===0 && docs.size===0")
    p.get_by_role('button',name='Visa arkivfiler').click()
    p.once('dialog',lambda d:d.accept())
    p.get_by_role('button',name='Koppla test.pdf').click()
    p.wait_for_function('!busy && sheets.length===2')
    verify(p)
    verify(reopen())
    print(engine,'R04 unlinked archive, explicit recovery + second restart OK')
    p=reopen()
    p.evaluate("state.files.unshift({name:'missing.pdf',hash:'missing',size:1});save()")
    p.close()
    p=reopen()
    assert p.locator('#analysislist tbody tr').count()==2
    assert 'missing.pdf' in p.inner_text('#progress')
    p.locator('#retryArchive').click()
    p.wait_for_function('!busy')
    assert p.evaluate("state.files.length===2 && sheets.length===2 && docs.size===1")
    assert p.evaluate("async () => await archiveOp('readonly',o=>o.count())===1")
    print(engine,'R05 missing file, other pages retained, retry without duplicates OK')
    browser.close()

with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for engine in os.getenv('ENGINES','webkit chromium').split():
        run(pw,engine,os.getenv('TEST_URL') or 'http://localhost:%d/'%http.server_port)
