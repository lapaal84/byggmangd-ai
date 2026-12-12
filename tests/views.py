"""Generate a mixed-scale drawing set in memory. Uses fresh browser profiles."""
import os, functools, threading
from http.server import ThreadingHTTPServer
from io import BytesIO
from reportlab.pdfgen.canvas import Canvas
from playwright.sync_api import sync_playwright
from http.server import SimpleHTTPRequestHandler

class Static(SimpleHTTPRequestHandler):
    extensions_map={'.mjs':'text/javascript'}
    def log_message(self,*args):
        pass

def upload(name,data):
    return {'name':name,'mimeType':'application/pdf','buffer':data}

def drawings():
    data=BytesIO()
    c=Canvas(data,pagesize=(900,460),invariant=True)
    def view(scale,kind,bad=False):
        c.rect(10,10,410,410)
        c.setFont('Helvetica',9)
        c.drawString(40,395,kind+' 1:'+str(scale))
        step=3000*72/25.4/scale
        def axis(x,y,label,X,Y):
            c.circle(x,y,9)
            c.drawCentredString(x,y-3,label)
            c.setDash([6,3])
            c.line(x,y,X,Y)
            c.setDash()
        for i in range(2):
            axis(45+i*step,200,'AB'[i],45+i*step,390)
            axis(23,210+i*step,str(i+1),400,210+i*step)
        for y,n in [(100,2),(145,1)]:
            c.line(45,y,45+step*2,y)
            for i in range(n+1):
                x=45+i*step*2/n
                c.line(x,y-12,x,y+12)
                if i<n:
                    c.drawCentredString(x+step/n,y+3,str(3000 if n==2 else (6050 if bad else 6000)))
        c.line(45,40,45+step*2,40)
        for i,label in enumerate(['0','3','6 m']):
            x=45+i*step
            c.line(x,35,x,45)
            c.drawCentredString(x,48,label)
        c.setFillColorRGB(1,.4,0)
        c.rect(280,245,30,30,fill=1,stroke=0)
        c.bezier(250,260,250,280,265,300,290,300)
        c.setFillColorRGB(0,0,0)
    view(100,'PLAN')
    c.translate(450,0)
    view(50,'DETALJ')
    c.showPage()
    c.translate(500,0)
    c.rotate(90)
    view(100,'FASAD')
    c.showPage()
    c.translate(500,0)
    c.scale(-1,1)
    view(100,'SEKTION')
    c.showPage()
    view(100,'KONSTRUKTION',True)
    c.save()
    return data.getvalue()

def run(pw,engine,url):
    b=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    p=b.new_page(**pw.devices['iPad Pro 11'])
    p.set_default_timeout(20000)
    p.on('pageerror',lambda e: print(e))
    p.goto(url)
    p.wait_for_function('window.pdfjsLib && !busy && !document.querySelector("#files").disabled')
    p.locator('#files').set_input_files(upload('views.pdf',drawings()))
    p.wait_for_function('!busy && sheets.length===4')
    p.reload()
    p.get_by_role('button',name='Ritningar',exact=True).click()
    p.wait_for_function('!busy && sheets.length===4')
    assert p.locator('#analysislist tbody tr').count()==4
    p.evaluate('openReview(0)')
    report=p.evaluate('metricPage?.views.map(w=>[w.scale,w.verified,w.bars.length,w.dims.map(d=>d.kind).sort(),w.anchors.size])')
    assert report==[[n,True,1,['delmått','delmått','totalmått'],4] for n in (100,50)],(report,p.text_content('#metricInfo'),p.text_content('#metricSummary'))
    assert p.evaluate('metricPage.paths.some(h=>!h.stroke&&h.style.fill)&&metricPage.paths.some(h=>h.commands.filter(c=>c[0]==="C").length===1)')
    assert p.evaluate('metricActive.dims.some(d=>d.axes)')
    p.evaluate("""()=>{const d=metricActive.dims.find(d=>d.kind==='totalmått');reviewPoints=[d.a,d.b];reviewMode='distance';showLength();$('metricRef').click()}""")
    assert '6000 mm' in p.inner_text('#reviewResult')
    p.select_option('#metricView','1')
    assert p.evaluate("metricFit?.error<1 && +$('reviewScale').value===50 && Metrics.measure(metricActive,[[0,0],[1,1]],reviewMeters())===null")
    p.evaluate("()=>{$('reviewScale').value=80;rvSave()}")
    assert p.evaluate("reviewMeters()===0")
    p.select_option('#metricView','0')
    assert p.evaluate("+$('reviewScale').value===100")
    p.select_option('#metricView','1')
    assert p.evaluate("+$('reviewScale').value===80 && !reviewMeters()")
    for i,sign in [(1,1),(2,-1)]:
        p.evaluate('openReview(%d)'%i)
        assert p.evaluate('metricFit?.error<1 && metricFit.sign===%d'%sign),p.text_content('#metricInfo')
    p.evaluate('openReview(3)')
    assert p.evaluate('metricActive.conflict && !metricActive.verified && !reviewMeters() && !metricFit')
    print(engine,'mixed scales, chain, bar, axes, curve, fill, reload, rotation, mirror and conflict OK')
    b.close()

with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for engine in ('webkit','chromium'):
        run(pw,engine,os.getenv('TEST_URL') or 'http://localhost:%d/'%http.server_port)
