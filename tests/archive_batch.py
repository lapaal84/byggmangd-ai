"""Integration test using only generated PDFs in a fresh storage context."""
import base64
import functools
import os
import threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from io import BytesIO
from playwright.sync_api import sync_playwright
from reportlab.pdfgen.canvas import Canvas

class Static(SimpleHTTPRequestHandler):
    extensions_map={'.mjs':'text/javascript'}
    def log_message(self,*args):
        pass

def drawing(i):
    data=BytesIO()
    c=Canvas(data,invariant=True)
    for page in range(2 if i<35 or (os.getenv("EXTRA_PAGES") and i in (64,65)) else 1):
        c.drawString(40,400,'PLANRITNING 1:100 %d/%d'%(i,page))
        c.showPage()
    c.save()
    return base64.b64encode(data.getvalue()).decode()

def run(pw,engine,url):
    browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    context=browser.new_context(**pw.devices['iPad Pro 11'])
    def opened():
        p=context.new_page()
        p.set_default_timeout(120000)
        p.goto(url)
        p.get_by_role('button',name='Ritningar',exact=True).click()
        p.wait_for_function('window.pdfjsLib && !busy && !document.querySelector("#files").disabled')
        return p
    p=opened()
    # Old archive, incomplete project manifest from a suspended import.
    keys=p.evaluate("""async raw=>{
      const keys=[];
      state.project='Test 80';
      state.walls=[{id:'W',type:'IV',length:3,height:2}];
      for(const [i,s] of raw.entries()){
        const data=Uint8Array.from(atob(s),c=>c.charCodeAt(0));
        const key=await pdfHash(data), name='A/A-10-1-'+String(i).padStart(4,'0')+'.pdf';
        await archiveOp('readwrite',o=>o.put({key,name,data}));
        if(i<64)state.files.push({hash:key,name,size:data.length});
        keys.push(key);
      }
      save();
      return keys.sort();
    }""",[drawing(i) for i in range(80)])
    p.close()
    p=opened()
    assert p.evaluate('docs.size===64 && sheets.length===99'),p.inner_text('#progress')
    p.locator('#showArchive').click()
    assert '(16)' in p.inner_text('#linkVerified')
    p.once('dialog',lambda d:d.dismiss())
    p.locator('#linkVerified').click()
    assert p.evaluate('state.files.length===64')
    print(engine,'R06 64/80 files, 99 pages, cancel OK')
    p.once('dialog',lambda d:d.accept())
    p.locator('#linkVerified').click()
    p.wait_for_function('!busy')
    expected=117 if os.getenv("EXTRA_PAGES") else 115
    for _ in range(3):
        assert p.evaluate(f'state.files.length===80 && docs.size===80 && sheets.length==={expected} && state.walls[0].id==="W"'),p.inner_text('#progress')
        assert p.locator('#analysislist tbody tr').count()==expected
        assert p.evaluate("async()=>await archiveOp('readonly',o=>o.getAllKeys())")==keys
        assert p.locator('#showArchive').is_hidden()
        p.close()
        if _<2:p=opened()
    print(engine,expected,'R07 80/80, two restarts, same keys and wall OK')
    context=browser.new_context(**pw.devices['iPad Pro 11'])
    p=opened()
    p.evaluate("""async raw=>{
      state.project='Test B';state.archiveId='B';
      for(const [i,s] of raw.entries()){
        const data=Uint8Array.from(atob(s),c=>c.charCodeAt(0));
        const key=await pdfHash(data), name=['A-20-1-123.pdf','A-20-1-123_revB.pdf','Z.pdf','good.pdf'][i];
        await archiveOp('readwrite',o=>o.put({key,name,data,projectId:i===2?'X':'B'}));
        if(i===0)state.files.push({hash:key,name,size:data.length});
      }
      save();
    }""",[drawing(i) for i in range(4)])
    p.close()
    p=opened()
    p.locator('#showArchive').click()
    assert '(1)' in p.inner_text('#linkVerified')
    assert 'Möjlig revision' in p.inner_text('#archiveLinks') and 'Annat projekt-ID' in p.inner_text('#archiveLinks')
    p.evaluate("() => {Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}}")
    p.once('dialog',lambda d:d.accept())
    p.locator('#linkVerified').click()
    p.wait_for_function('!busy')
    assert p.evaluate('state.files.length===1 && docs.size===1')
    p.close()
    p=opened()
    assert p.evaluate("async()=>state.files.length===1 && await archiveOp('readonly',o=>o.count())===4")
    print(engine,'R08 revision and foreign ID blocked, failed save preserves original OK')
    context=browser.new_context(**pw.devices['iPad Pro 11'])
    p=opened()
    # Suspend after IndexedDB commit, before the manifest checkpoint.
    p.evaluate("""() => {
      const original=archiveOp;
      archiveOp=async (mode,action)=>{
        const result=await original(mode,action);
        if(mode==='readwrite'){window.committed=true;await new Promise(()=>{});}
        return result;
      };
    }""")
    p.locator('#files').set_input_files({'name':'pause.pdf','mimeType':'application/pdf','buffer':base64.b64decode(drawing(90))})
    p.wait_for_function('window.committed')
    p.close()
    p=opened()
    assert p.evaluate("state.files.length===0 && !!state.archiveId")
    p.locator('#showArchive').click()
    assert '(1)' in p.inner_text('#linkVerified')
    assert 'Samma projekt-ID' in p.inner_text('#archiveLinks')
    p.once('dialog',lambda d:d.accept())
    p.locator('#linkVerified').click()
    p.wait_for_function('!busy')
    p.close()
    p=opened()
    assert p.evaluate('docs.size===1 && state.files.length===1 && sheets.length===1')
    print(engine,'R09 actual interruption after PDF commit, recovery and restart OK')
    browser.close()

with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for engine in os.getenv('ENGINES','webkit chromium').split():
        run(pw,engine,os.getenv('TEST_URL') or 'http://localhost:%d/'%http.server_port)
