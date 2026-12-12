"""Synthetic local tests only. Close the page during the second scan."""
from pathlib import Path
import time
exec(Path('tests/coordination.py').read_text().split('def run(')[0])
def extra(i):
    data=BytesIO()
    c=Canvas(data,invariant=True)
    for page in range(2 if i<37 else 1):
        c.drawString(40,400,'PLANRITNING 1:100 %d/%d'%(i,page))
        for n in range(100):
            c.line(20,50+n,200,50+n)
        c.showPage()
    c.save()
    return dict(name='K-30-1-%04d.pdf'%(i+100),mimeType='application/pdf',buffer=data.getvalue())
def run(pw,engine,url,count):
    browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    context=browser.new_context(**pw.devices['iPad Pro 11'])
    errors=[]
    def openApp():
        p=context.new_page()
        p.set_default_timeout(180000)
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.on('dialog',lambda d:d.accept())
        p.goto(url)
        p.wait_for_function('window.pdfjsLib && !busy && !document.querySelector("#files").disabled')
        return p
    def review():
        p.evaluate('openReview(sheets.findIndex(s=>s.name==="plan.pdf"))')
        p.evaluate("""async()=>{ $('rvBuilding').value='B';$('rvFloor').value='4';$('rvHeight').value=2700;await $('rvAuto').onclick()}""")
        assert p.evaluate('!!WallReview.current'),errors
        assert p.evaluate('warmPDF.size<=3 && state.walls[0].length===3 && docs.size')==count
        assert p.evaluate('sheets.length')==count+37
    p=openApp()
    files=[drawing(n) for n in ('plan','schedule','K-30-1-01','A-40-3-01','A-40-2-01','types')]+[extra(i) for i in range(count-6)]
    t=time.monotonic()
    p.locator('#files').set_input_files(files)
    p.wait_for_function(f'!busy && sheets.length==={count+37}')
    p.evaluate("state.walls=[{id:'W',type:'IV',length:3,height:2}];save()")
    print(engine,count,'import',round(time.monotonic()-t,2),'workers',len(p.workers))
    assert len(p.workers)<=4
    review()
    p.evaluate("$('wcCompare').click()")
    p.wait_for_function("$('wcProgress').value>=2")
    p.evaluate("$('wcPause').click()")
    p.wait_for_function("$('wcCompareStatus').textContent.includes('Pausad')")
    assert '%' in p.inner_text('#wcCompareStatus')
    paused=p.evaluate("$('wcProgress').value")
    p.wait_for_timeout(250)
    assert p.evaluate("$('wcProgress').value")==paused
    p.evaluate("$('wcPause').click()")
    p.wait_for_function(f"$('wcProgress').value>{paused}")
    p.evaluate("$('wcStop').click()")
    p.wait_for_function("!$('wcCompare').disabled")
    assert 'Delresultat' in p.inner_text('#wcCompareStatus'),p.inner_text('#wcCompareStatus')
    n=p.evaluate("$('wcProgress').value")
    p.evaluate("$('wcCompare').click()")
    p.wait_for_function(f"$('wcProgress').value>{n+1}")
    p.close()
    t=time.monotonic()
    p=openApp()
    review()
    assert p.locator('#analysislist tbody tr').count()==count+37
    with p.expect_download() as downloaded:
        p.evaluate("$('wcReport').click()")
    import json
    report=json.loads(downloaded.value.path().read_text())
    assert set(report)=={'version','pdfjs','hemskarm','workerStyrSidan','status','felkategori','procent','oppnaExtraDokument'}
    assert '.pdf' not in str(report) and 'plan' not in str(report)
    print(engine,count,'restart + review',round(time.monotonic()-t,2))
    for repeat in range(2):
        t=time.monotonic()
        p.evaluate("$('wcCompare').onclick()")
        status=p.inner_text('#wcCompareStatus')
        print(engine,count,'resume' if not repeat else 'cached',round(time.monotonic()-t,2),status[-190:])
        assert '0 olästa' in status and 'Delresultat' not in status,status
        import re
        used=int(re.search(r'(\d+) återanvända',status)[1])
        assert used>=n+1 and (not repeat or used==p.evaluate("$('wcProgress').max"))
        assert p.evaluate('state.walls[0].length===3 && warmPDF.size<=3')
        assert len(p.workers)<=5,len(p.workers)
        assert p.evaluate('async()=>await archiveOp("readonly",o=>o.count())')==count
        assert p.evaluate('WallReview.current.walls[0].links.length')>=2
    assert not errors,errors
    browser.close()
with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for engine in os.getenv('ENGINES','webkit chromium').split():
        for count in (80,120):
            run(pw,engine,'http://localhost:%d/'%http.server_port,count)
