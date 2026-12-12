"""Simulera en äldre startsida utan att ändra användarens lagring."""
import functools,os,threading
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
root=Path(os.environ['APP_ROOT'])
html=(root/'index.html').read_text()
assert 'TESTMILJÖ' in html and '0.5.16.2' in html
class Static(SimpleHTTPRequestHandler):
    extensions_map={'.mjs':'text/javascript'}
    def log_message(self,*args):
        pass
    def do_GET(self):
        if self.path.startswith('/?old'):
            retry='checkVersion=' in self.path
            content=html if retry and 'always' not in self.path else html.replace('0.5.16.2','0.5.15')
            self.send_response(200)
            self.send_header('Content-type','text/html;charset=utf-8')
            self.end_headers()
            self.wfile.write(content.encode())
            return
        super().do_GET()
with ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=str(root))) as server,sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://localhost:%d/'%server.server_port
    for engine in ('webkit','chromium'):
        browser=getattr(pw,engine).launch(executable_path=os.getenv(engine.upper()+'_PATH'))
        p=browser.new_page(**pw.devices['iPad Pro 11'])
        p.goto(url)
        p.wait_for_function('navigator.serviceWorker.controller && window.pdfjsLib && !busy')
        p.evaluate("localStorage.probe='synthetic'")
        p.goto(url+'?old')
        assert p.inner_text('header small')=='0.5.16.2'
        assert p.evaluate("typeof WallReview==='object' && typeof WallModel==='object'")
        p.goto(url+'?old=always')
        assert 'kunde inte verifieras' in p.inner_text('body')
        p.goto(url)
        assert p.evaluate("localStorage.probe==='synthetic'")
        print(engine,'older navigation retried, repeated downgrade blocked, storage preserved')
        browser.close()
