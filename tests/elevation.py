"""Plan without doors. Independent facade suggestions must never change its net area."""
from pathlib import Path
exec(Path('tests/coordination.py').read_text().split('def run(')[0])
def drawingPair(facade):
    data=BytesIO()
    c=Canvas(data,pagesize=(750,500),invariant=True)
    u=72/25.4/50
    c.setFont('Helvetica',8)
    c.drawString(40,460,'SKALA 1:50')
    c.line(50,60,50+3000*u,60)
    for i in range(4):
        x=50+i*1000*u
        c.line(x,55,x,65)
        c.drawCentredString(x,45,str(i))
    c.drawString(x-15,73,'METER')
    if facade:
        c.drawString(30,120,'FASAD MOT NORR')
        c.rect(80,200,5100*u,3200*u)
        c.rect(80+650*u,200,900*u,2100*u)
        c.rect(80+2650*u,200+900*u,1200*u,1200*u)
    else:
        c.drawString(40,420,'PLANRITNING')
        for y in [250-100*u,250+100*u]:
            c.line(80,y,80+5100*u,y)
        c.drawCentredString(80+2500*u,247,'YV03')
    c.save()
    return dict(name=('A-40-3-99' if facade else 'plan')+'.pdf',mimeType='application/pdf',buffer=data.getvalue())
def run(pw,engine,url):
    browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    p=browser.new_page(**pw.devices['iPad Pro 11'])
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.goto(url)
    p.wait_for_function('window.pdfjsLib && !busy')
    p.locator('#files').set_input_files([drawingPair(False),drawingPair(True),drawing('types')])
    p.wait_for_function('!busy && sheets.length===3')
    p.evaluate('openReview(sheets.findIndex(s=>s.name==="plan.pdf"))')
    p.evaluate("""async()=>{$('rvBuilding').value='B';$('rvFloor').value='4';$('rvHeight').value=2700;await $('rvAuto').onclick()}""")
    before=p.evaluate("WallReview.current.walls.map(w=>[w.q,w.openings.length])")
    assert len(before)==1 and before[0][1]==0,before
    p.evaluate("$('wcCompare').onclick()")
    proposals=p.evaluate("WallReview.current.elevations.map(f=>[f.kind,f.choices.length,f.reasons])")
    assert len(proposals)==2 and all(r[1]==2 and 'Saknad våningskoppling' in r[2] for r in proposals),proposals
    assert before==p.evaluate("WallReview.current.walls.map(w=>[w.q,w.openings.length])")
    assert p.evaluate("state.walls.length===0 && WallReview.current.faceMarks.length===4")
    assert not errors,errors
    print(engine,'solid plan, 2 facade candidates, 4 positions, no deduction')
    browser.close()
with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for engine in ('webkit','chromium'):
        run(pw,engine,os.getenv('TEST_URL') or 'http://localhost:%d/'%http.server_port)
