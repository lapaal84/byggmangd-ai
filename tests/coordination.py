"""Synthetic A/K grids, door and window, facade, section and type definition."""
from io import BytesIO
from reportlab.pdfgen.canvas import Canvas
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import os,functools,threading

class Static(SimpleHTTPRequestHandler):
    extensions_map={'.mjs':'text/javascript'}
    def log_message(self,*args):
        pass

def drawing(name):
    data=BytesIO()
    c=Canvas(data,pagesize=(750,500),invariant=True)
    u=72/25.4/50
    c.setFont('Helvetica',8)
    if name in ['plan','K-30-1-01','A-40-3-01']:
        c.drawString(40,460,'SKALA 1:50')
        c.line(50,60,50+3000*u,60)
        for i in range(4):
            x=50+i*1000*u
            c.line(x,55,x,65)
            c.drawCentredString(x,45,str(i))
        c.drawString(x-15,73,'METER')
    if name in ['plan','K-30-1-01']:
        if name.startswith('K'):
            c.translate(25,12)
        c.drawString(40,420,'PLANRITNING')
        for i in range(2):
            for x,y,X,Y,code in [(100+i*280,120,100+i*280,390,'AB'[i]),(50,185+i*160,500,185+i*160,str(i+1))]:
                c.circle(x,y,8)
                c.drawCentredString(x,y-3,code)
                c.setDash([9,4])
                c.line(x,y,X,Y)
                c.setDash()
        if name=='plan':
            for l,r in [(0,1000),(1900,2900),(4100,5100)]:
                for y in [250-100*u,250+100*u]:
                    c.line(80+l*u,y,80+r*u,y)
                c.drawCentredString(80+(l+r)*u/2,247,'YV03')
            for x in [1000,1900,2900,4100]:
                c.line(80+x*u,250-100*u,80+x*u,250+100*u)
            c.drawCentredString(80+1450*u,247,'YDS1')
            c.drawCentredString(80+3500*u,247,'F4')
        else:
            c.line(80,250,80+5100*u,250)
    if name=='schedule':
        c.drawString(45,450,'MÅTT AVSER VÄGGÖPPNINGSMÅTT')
        c.drawString(45,420,'LITTERA ANTAL BREDD HÖJD')
        c.drawString(45,390,'YDS1 9 900 2100')
        c.drawString(45,360,'F4 2 1200 1200')
    if name=='A-40-3-01':
        c.drawString(30,120,'FASAD MOT NORR')
        c.rect(80+1000*u,200,900*u,2100*u)
        c.rect(80+2900*u,200+900*u,1200*u,1200*u)
    if name=='A-40-2-01':
        c.drawString(40,430,'SEKTION 2700')
    if name=='types':
        c.drawString(40,470,'VÄGGTYPER')
        c.setFont('Helvetica',18)
        c.drawString(50,400,'YV03')
        c.drawString(100,360,'200 BETONG')
        c.translate(250,400)
        c.rotate(90)
        c.drawString(0,0,'200')
    c.save()
    return {'name':name+'.pdf','mimeType':'application/pdf','buffer':data.getvalue()}

def run(pw,engine,url):
    browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    p=browser.new_page(**pw.devices['iPad Pro 11'])
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.goto(url)
    p.wait_for_function('window.pdfjsLib && !busy && !document.querySelector("#files").disabled')
    p.locator('#files').set_input_files([drawing(n) for n in ('plan','schedule','K-30-1-01','A-40-3-01','A-40-2-01','types')])
    p.wait_for_function('!busy && sheets.length===6')
    p.evaluate('openReview(sheets.findIndex(s=>s.name==="plan.pdf"))')
    p.evaluate("""async()=>{ $('rvBuilding').value='B';$('rvFloor').value='4';$('rvHeight').value=2700;await $('rvAuto').onclick()}""")
    assert not errors,errors
    result=p.evaluate('WallReview.current?.walls.map(w=>[w.type,w.q,w.nominal,w.layers,w.notes,w.errors])')
    assert result and len(result)==1,(result,p.text_content('#rvAutoStatus'))
    w=result[0]
    assert w[0]=='YV03' and w[2]==200 and len(w[3])==1,w
    assert abs(w[1]['doors']-1.89)<.001 and abs(w[1]['windows']-1.44)<.001,w
    assert abs(w[1]['net']-10.44)<.001,w
    assert 'A-40-2-01' in p.inner_text('#wcCompareStatus')
    p.evaluate("$('wcCompare').onclick()")
    links=p.evaluate('WallReview.current.walls[0].links')
    assert any('K-30-1-01' in s for s in links),(links,p.text_content('#wcCompareStatus'),p.text_content('#metricInfo'))
    assert any('A-40-3-01' in s for s in links),(links,p.text_content('#wcCompareStatus'))
    assert w[1]==p.evaluate('WallReview.current.walls[0].q')
    assert p.evaluate('state.walls.length===0')
    assert p.evaluate('WallReview.current.elevations.filter(o=>o.width).length>=2')
    p.evaluate("WallReview.current.walls[0].openings=[]")
    p.evaluate("$('wcCompare').onclick()")
    assert p.evaluate('WallReview.current.elevations.filter(o=>o.width).length>=2')
    assert p.evaluate('WallReview.current.walls[0].openings.length===0')
    assert '0 återanvända' in p.inner_text('#wcCompareStatus')
    p.evaluate("$('wcCompare').onclick()")
    assert '0 återanvända' not in p.inner_text('#wcCompareStatus')
    # Cached data bearing an earlier engine version must be ignored.
    p.evaluate('''async()=>{
      const db=await new Promise(ok=>{const r=indexedDB.open('bm-wall-check-162');r.onsuccess=()=>ok(r.result)})
      const tx=db.transaction('results','readwrite')
      const req=tx.objectStore('results').openCursor()
      req.onsuccess=()=>{const c=req.result;if(!c)return
       if(c.key!=='last')c.update({...c.value,version:'0.5.16.1'})
       c.continue()}
      await new Promise(ok=>tx.oncomplete=ok);db.close()
    }''')
    p.evaluate("$('wcCompare').onclick()")
    assert '0 återanvända' in p.inner_text('#wcCompareStatus')
    assert not errors,errors
    print(engine,'K registration, facade positions, type, section, schedule, 10.44 m² net, no repeated deduction OK')
    browser.close()

with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for engine in ('webkit','chromium'):
        run(pw,engine,os.getenv('TEST_URL') or 'http://localhost:%d/'%http.server_port)
