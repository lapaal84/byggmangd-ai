"""Reproduce the observed scale ratios without any project files."""
from io import BytesIO
from reportlab.lib.pagesizes import A1, landscape
from reportlab.pdfgen.canvas import Canvas
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import os, functools, threading

class Static(SimpleHTTPRequestHandler):
    extensions_map={'.mjs':'text/javascript'}
    def log_message(self,*args):
        pass

def drawing():
    data=BytesIO()
    c=Canvas(data,pagesize=landscape(A1),invariant=True)
    c.setFont('Helvetica',10)
    c.drawString(2100,130,'A1 1:50')
    c.drawString(2100,110,'A3 1:100')
    c.drawString(105,100,'SKALA 1:50')
    step=1000*72/25.4/50
    c.line(100,70,100+step*5,70)
    for i in range(11):
        x=100+step*i/2
        c.line(x,65,x,75)
        if i in (0,2,4,10):
            c.drawCentredString(x,55,str(i//2))
    c.drawString(x-10,90,'METER')
    for label,y in [('A4',1200),('A5',1400)]:
        for x in (100,1100):
            c.circle(x,y,11)
            c.drawCentredString(x,y-3,label)
        for x in range(115,1080,25):
            c.line(x,y,x+14,y)
    for i,(value,scale) in enumerate([(2500,50.05),(2500,50.05),(2160,50.02),(11660,50.01),(3000,49.98),(750,66.11),(6660,50.01),(910,49.99),(910,49.99),(1090,64.05)]):
        x=100+i*31
        y=200+80*i
        end=x+value*72/25.4/scale
        c.line(x,y,end,y)
        for a in (x,end):
            c.line(a,y-8,a,y+10)
        c.drawCentredString((x+end)/2,y+3,str(value))
    c.drawString(1100,800,'5003')
    # A real contradiction with two values for the same geometrical span.
    c.line(1500,800,1700,800)
    for x in (1500,1700):
        c.line(x,780,x,820)
    for y,t in [(803,'3528'),(790,'3500')]:
        c.drawCentredString(1600,y,t)
    c.save()
    return data.getvalue()

def run(pw,engine,url):
    b=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    p=b.new_page(**pw.devices['iPad Pro 11'])
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(url)
    p.wait_for_function('window.pdfjsLib && !busy && !document.querySelector("#files").disabled')
    p.locator('#files').set_input_files({'name':'format.pdf','mimeType':'application/pdf','buffer':drawing()})
    p.wait_for_function('!busy && sheets.length===1')
    p.evaluate('openReview(0)')
    report=p.text_content('#metricInfo')
    assert p.evaluate('metricActive?.verified && metricActive.scale===50 && metricPage.views.length===1 && metricActive.alternatives.length===1'),report
    assert p.evaluate('metricActive.bars.length===1 && Math.abs(metricActive.bars[0].ratio-50)<.01'),report
    assert p.evaluate('metricActive.axes.map(a=>a.label).sort().join()==="A4,A5"'),report
    assert p.evaluate('metricActive.dims.filter(d=>d.status==="ok").length===8 && metricActive.dims.filter(d=>d.status==="uncertain").map(d=>d.value).sort().join()==="1090,750"'),report
    assert p.evaluate('metricActive.dims.length===12 && metricActive.zones.length===2 && reviewMeters()>0'),report
    assert p.evaluate("""()=>metricActive.dims.every(d=>{
        const m=Metrics.measure(metricActive,[d.a,d.b],reviewMeters())
        return d.status==='conflict'?!m:m.exact===(d.status==='ok')
    })""")
    assert p.evaluate("!$('rvAutoList').offsetHeight && !$('wallListHeight').offsetHeight")
    assert p.evaluate("""()=>{const colors=new Set(),ctx=ro.getContext('2d')
       const f=ctx.stroke;ctx.stroke=function(){colors.add(this.strokeStyle);f.call(this)}
       reviewDraw();ctx.stroke=f
       return ['#008454','#cc7600','#ce0034'].every(c=>colors.has(c))
    }""")
    assert not errors,errors
    print(engine,'A1/A3, bar, axes, 8 accepted + 2 uncertain + 2 local conflicts, overlay, empty list OK')
    b.close()

with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for engine in ('webkit','chromium'):
        run(pw,engine,os.getenv('TEST_URL') or 'http://localhost:%d/'%http.server_port)
