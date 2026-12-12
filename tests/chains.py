"""Synthetic oblique dimension chains, broken axes and touch inspection."""
from io import BytesIO
from reportlab.pdfgen.canvas import Canvas
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import os, functools, threading

class Static(SimpleHTTPRequestHandler):
    extensions_map={'.mjs':'text/javascript'}
    def log_message(self,*args):
        pass

def drawing():
    data=BytesIO()
    c=Canvas(data,pagesize=(1000,1000),invariant=True)
    for angle in (0,90,31):
        c.setFont('Helvetica',10)
        c.drawString(40,960,'PLAN 1:50')
        for label,x,y,dx,dy in [('B7',50,70,1,0),('3',70,50,0,1)]:
            c.circle(x,y,9)
            c.drawCentredString(x,y-3,label)
            for i in range(10):
                a=12+15*i
                c.line(x+dx*a,y+dy*a,x+dx*(a+9),y+dy*(a+9))
        c.translate(350 if angle==90 else 200,190)
        c.rotate(angle)
        unit=72/25.4/50
        for y,parts in [(0,[2500,4500,2500,2160]),(30,[11660]),(100,[95,170,2500]),(130,[2765])]:
            c.setFont('Helvetica',4 if y>=100 else 9)
            x=0
            c.line(0,y,sum(parts)*unit,y)
            c.line(x,y-8,x,y+8)
            for value in parts:
                c.drawCentredString(x+value*unit/2,y+3,str(value))
                x+=value*unit
                c.line(x,y-8,x,y+8)
        c.setFont('Helvetica',7)
        for y,value,width in [(200,95,95*unit),(250,170,170*unit),(300,1500,24)]:
            c.line(0,y,width,y)
            for x in (0,width):
                c.line(x,y if y==300 else y-9,x,y+9)
            c.drawCentredString(width/2,y+2,str(value))
        c.showPage()
    c.save()
    return data.getvalue()

def run(pw,engine,url):
    browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    p=browser.new_page(**pw.devices['iPad Pro 11'])
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(url)
    p.wait_for_function('window.pdfjsLib && !busy && !document.querySelector("#files").disabled')
    p.locator('#files').set_input_files({'name':'chains.pdf','mimeType':'application/pdf','buffer':drawing()})
    p.wait_for_function('!busy && sheets.length===3')
    for i in range(3):
        p.evaluate('openReview(%d)'%i)
        report=p.text_content('#metricInfo')
        assert p.evaluate('metricActive?.wallSupport.length===2 && metricActive.stats.ok===9'),report
        assert p.evaluate('metricActive.stats.likely===2 && metricActive.stats.wrong===1'),report
        assert p.evaluate('metricActive.axes.map(a=>a.label).sort().join()==="3,B7"'),report
        assert 'Verifierade kedjor 2 av 2' in p.inner_text('#metricStats')
        for key,count in [('likely',2),('uncertain',0),('wrong',1),('chains',9)]:
            p.select_option('#sourceFilter',key)
            assert p.evaluate('metricActive.dims.filter(sourceVisible).length')==count
        p.check('#showAxes')
        p.check('#showChains')
        p.evaluate("""()=>{const d=metricActive.dims.find(d=>d.value===4500)
          rs.scrollIntoView({block:'center'})
          rs.scrollTop=d.text[1]*reviewZoom-rs.clientHeight/2
          rs.scrollLeft=d.text[0]*reviewZoom-rs.clientWidth/2}""")
        xy=p.evaluate("""()=>{const d=metricActive.dims.find(d=>d.value===4500),r=ro.getBoundingClientRect()
          return [r.left+d.text[0]*r.width/ro.width,r.top+d.text[1]*r.height/ro.height]}""")
        p.touchscreen.tap(*[round(v) for v in xy])
        p.wait_for_function('inspected?.value===4500',timeout=3000)
        info=p.inner_text('#metricDetail')
        assert 'A (' in info and 'B (' in info and '2500 + 4500 + 2500 + 2160 = 11660' in info,info
        assert p.evaluate('!reviewPoints.length && !state.walls.length')
    assert not errors,errors
    print(engine,'PDF 0/90/31 degrees, 2 chains, 95/170, 2 single-ended axes, counts, filters, touch A/B OK')
    browser.close()

with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for engine in ('webkit','chromium'):
        run(pw,engine,os.getenv('TEST_URL') or 'http://localhost:%d/'%http.server_port)
