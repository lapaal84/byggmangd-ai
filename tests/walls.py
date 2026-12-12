"""Reconstruction in an isolated iPad profile, with a synthetic plan and opening schedule."""
from io import BytesIO
from reportlab.pdfgen.canvas import Canvas
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os, functools, threading
from pathlib import Path

class Static(SimpleHTTPRequestHandler):
    extensions_map={'.mjs':'text/javascript'}
    def log_message(self,*args):
        pass

def drawing():
    data=BytesIO()
    c=Canvas(data,pagesize=(750,500),invariant=True)
    for count in (0,1,3,5):
        c.drawString(40,460,'PLANRITNING 1:50')
        c.setFont('Helvetica',7)
        mm=72/25.4/50
        c.line(50,60,50+3000*mm,60)
        for i in range(4):
            x=50+i*1000*mm
            c.line(x,55,x,65)
            c.drawCentredString(x,68,str(i)+(' m' if i==3 else ''))
        for i in range(count+1):
            x=40+i*1900*mm
            for y in [250,250+200*mm]:
                c.line(x,y,x+1000*mm,y)
            c.drawCentredString(x+500*mm,252,'YV03')
            if i<count:
                for d in (1000,1900):
                    c.line(x+d*mm,250,x+d*mm,250+200*mm)
                c.drawCentredString(x+1450*mm,252,'YDS1')
        c.showPage()
    c.drawString(45,450,'MÅTT AVSER VÄGGÖPPNINGSMÅTT')
    c.drawString(45,420,'LITTERA ANTAL BREDD HÖJD')
    c.drawString(45,390,'YDS1 9 900 2100')
    c.showPage()
    c.save()
    return data.getvalue()

def run(pw,engine,url,prior=None):
    browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    p=browser.new_page(**pw.devices['iPad Pro 11'])
    errors=[]
    p.set_default_timeout(30000)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    if prior:
        for file in ("walls.js","wall-review.js"):
            old=Path(prior).parent/("prior162-"+file)
            if old.exists():
                p.route(url+"src/"+file+"*",lambda r:r.fulfill(status=200,content_type='text/javascript',body=(old.parent/("prior162-"+r.request.url.split('/')[-1].split('?')[0])).read_text()))
        p.route(url,lambda r:r.fulfill(status=200,content_type='text/html',body=Path(prior).read_text()))
    p.goto(url)
    p.wait_for_function('window.pdfjsLib && !busy && !document.querySelector("#files").disabled')
    upload={'name':'plan.pdf','mimeType':'application/pdf','buffer':drawing()}
    p.locator('#files').set_input_files(upload)
    p.wait_for_function('!busy && sheets.length===5')
    p.locator('#files').set_input_files({**upload,'name':'copy.pdf'})
    p.wait_for_function('!busy')
    assert p.evaluate('docs.size===1 && sheets.length===5')
    before=p.evaluate('JSON.stringify(state)')
    reference=[]
    for i,count in enumerate((0,1,3,5)):
        p.evaluate('openReview(%d)'%i)
        p.evaluate("""async()=>{ $('rvBuilding').value='B';$('rvFloor').value='4';$('rvHeight').value=2700;await $('rvAuto').onclick()}""")
        status=p.text_content('#rvAutoStatus')
        assert not errors,errors
        assert p.evaluate('rvCandidates.length>0'),status
        reference.append(p.evaluate('rvCandidates.map(w=>[w.a,w.b,w.th,w.type,w.length])'))
        if prior:
            continue
        result=p.evaluate('WallReview.current?.walls.map(w=>[w.type,w.q,w.errors,w.notes,w.openings.length])')
        assert result and len(result)==1,(status,result,p.evaluate('debugData.openingFirst.map(r=>[r.code,r.hit])'))
        w=result[0]
        assert w[4]==count and abs(w[1]['length']-(1+1.9*count))<.001,w
        assert abs(w[1]['doors']-1.89*count)<.001 and abs(w[1]['net']-(2.7*(1+1.9*count)-1.89*count))<.001,w
        assert 'Ny motor' in p.inner_text('#wcLegend')
        p.select_option('#wcPaint','old')
        assert p.evaluate("!WallReview.show() && $('wcFilter').value==='reference'")
        assert 'Tidigare motor' in p.inner_text('#wcLegend')
        p.select_option('#wcPaint','type')
        assert p.evaluate("WallReview.show()")
        assert 'YV03' in p.inner_text('#wcLegend')
        for layer in ('wcUncertain','wcAlternatives'):
            p.evaluate("id=>$(id).click()",layer)
            assert p.is_checked('#'+layer)
            p.evaluate("id=>$(id).click()",layer)
        p.select_option('#wcPaint','state')
        p.select_option('#wcFilter','reference')
        assert p.evaluate('!WallReview.show()')
        p.select_option('#wcFilter','all')
        assert p.evaluate('WallReview.show()')
        p.evaluate("""()=>{rs.scrollIntoView({block:'center'});rs.scrollTop=ro.height*reviewZoom/2-rs.clientHeight/2}""")
        xy=p.evaluate("""()=>{const {unit,walls}=WallReview.current,w=walls[0],r=ro.getBoundingClientRect()
          const q=w.openings[0]?.p||WallModel.at(w,500)
          return [r.left+q[0]/unit*r.width/ro.width,r.top+q[1]/unit*r.height/ro.height]}""")
        p.touchscreen.tap(*[round(v) for v in xy])
        p.wait_for_function('WallReview.current.focus!=null',timeout=3000)
        assert 'Uppmätt' in p.inner_text('#wcDetail')
        assert p.evaluate('JSON.stringify(state)')==before
    p.reload()
    p.wait_for_function('!busy && sheets.length===5')
    assert p.evaluate('JSON.stringify(state)')==before
    assert not errors,errors
    browser.close()
    print(engine,'legacy' if prior else 'current','reference counts',list(map(len,reference)))
    return reference

with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    url=os.getenv('TEST_URL') or 'http://localhost:%d/'%http.server_port
    for engine in ('webkit','chromium'):
        current=run(pw,engine,url)
        if os.getenv('PRIOR_HTML'):
            assert current==run(pw,engine,url,os.getenv('PRIOR_HTML'))
        print(engine,'0/1/3/5 doors, full wall tap, reference, duplicate PDF, reload and no writes OK')
