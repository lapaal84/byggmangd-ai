"""Disable the reference handoff in an isolated synthetic PDF project."""
from pathlib import Path
exec(Path('tests/coordination.py').read_text().split('def run(')[0])
def run(pw,engine,url):
    browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
    p=browser.new_page(**pw.devices['iPad Pro 11'])
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('dialog',lambda d:d.accept())
    p.goto(url)
    p.wait_for_function('window.pdfjsLib && !busy')
    p.locator('#files').set_input_files([drawing(n) for n in ('plan','schedule','types')])
    p.wait_for_function('!busy && sheets.length===3')
    p.evaluate('openReview(sheets.findIndex(s=>s.name==="plan.pdf"))')
    p.evaluate("""async()=>{
      const run=WallReview.run
      WallReview.run=items=>{
        rvCandidates=[]
        debugData.reference={count:0,typed:0}
        debugData.bridges=[]
        run(items)
      }
      $('rvBuilding').value='B';$('rvFloor').value='4';$('rvHeight').value=2700
      await $('rvAuto').onclick()
    }""")
    summary=p.evaluate("""()=>{const a=WallReview.current;return a&&{
        old:a.count,raw:a.walls.filter(w=>w.rawOnly).length,
        walls:a.walls.length,open:a.catalog.filter(h=>h.hosts.length===1).length,
        net:a.walls[0]?.q.net, saved:state.walls.length
    }}""")
    assert summary and summary['old']==summary['saved']==0 and summary['raw']==summary['walls']==1,(summary,errors,p.text_content('#rvAutoStatus'))
    assert summary['open']==2 and abs(summary['net']-10.44)<.001,summary
    assert 'Nya från PDF 1' in p.inner_text('#wcStats')
    p.evaluate("$('wcIssues').parentNode.open=true;$('wcIssues').querySelector('button').click()")
    assert 'Position i vyn' in p.inner_text('#wcDetail')
    assert not errors,errors
    print(engine,summary)
    browser.close()
with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=os.getenv('APP_ROOT','.'))) as http, sync_playwright() as pw:
    threading.Thread(target=http.serve_forever,daemon=True).start()
    for engine in ('webkit','chromium'):
        run(pw,engine,os.getenv('TEST_URL') or 'http://localhost:%d/'%http.server_port)
