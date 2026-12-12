"""Bygg från en angiven, granskad Git-commit. Publicera endast site/."""
import sys, subprocess, json, re
from pathlib import Path
src=Path(sys.argv[1]).resolve()
rev=sys.argv[2]
org=sys.argv[3] if len(sys.argv)>3 else 'byggmangd-ai-test'
assert re.fullmatch('[a-z0-9-]+',org) and org!='lapaal84'
def read(path):
    return subprocess.check_output(['git','-C',str(src),'show',rev+':'+path])
site=Path('site')
site.mkdir(exist_ok=True)
files=['index.html','manifest.webmanifest','sw.js','icon.png','src/geometry.js','src/discovery.js','src/walls.js','src/wall-review.js','src/metrics.js','src/quantities.js','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs','vendor/jszip.min.js','vendor/LICENSE-pdfjs.txt','vendor/LICENSE-jszip.txt']
for name in files:
    path=site/name
    path.parent.mkdir(exist_ok=True)
    path.write_bytes(read(name))
page=site/'index.html'
s=page.read_text()
version=re.search(r'<small[^>]*>([0-9.]+)</small>',s)[1]
for old,new in {'bygg04':'byggtest04','byggReviewSettings':'byggTestReviewSettings','byggReviewHeightUnit':'byggTestReviewHeightUnit','byggmangd-pdf-archive':'byggmangd-test-pdf-archive','ByggMangd.csv':'ByggMangd-TEST.csv','<title>ByggMängd AI</title>':'<title>ByggMängd TEST</title><meta name="apple-mobile-web-app-title" content="ByggMängd TEST"><meta name="robots" content="noindex,nofollow">','#153341':'#a63800','#c5d7df':'#fff','<header><h1>':'<header><strong>TESTMILJÖ · Separat lokal lagring</strong><h1>','</style>':'''#review::before{content:"TESTMILJÖ · VERSION";display:block;position:static;background:#ff8a28;color:#211607;text-align:center;padding:5px;font-weight:800;pointer-events:none}
</style>'''.replace('VERSION',version)}.items():
    assert old in s,old
    s=s.replace(old,new)
# Fail closed on an accidental upload to a different GitHub Pages host.
s=s.replace('location.protocol === "https:"','(location.protocol === "https:" || location.hostname === "localhost")')
s=s.replace('const $=id=>','''if(!['localhost','127.0.0.1','ORG.github.io'].includes(location.hostname)){
  document.body.replaceChildren('TESTMILJÖ – fel värdnamn');
  throw Error('Fel testdomän');
}
const $=id=>'''.replace('ORG',org))
assert 'Fel testdomän' in s
assert set(re.findall(r"""localStorage\.\w+\(['"]([^'"]+)""",s))=={'byggtest04','byggTestReviewSettings','byggTestReviewHeightUnit'}
assert "indexedDB.open('byggmangd-test-pdf-archive'" in s
s=s.replace('Internet krävs för att ladda kodbiblioteken.','Biblioteken levereras med testappen.')
import hashlib,base64
for script in [x for x in files if x.startswith('src/')]:
    digest=base64.b64encode(hashlib.sha384((site/script).read_bytes()).digest()).decode()
    s=s.replace('src="./'+script+'"','src="./'+script+'?v='+version+'" integrity="sha384-'+digest+'"')
assert s.count('integrity="sha384-')==6
page.write_text(s)
m=site/'manifest.webmanifest'
manifest=json.loads(m.read_text())
manifest.update(id='/byggmangd-test',name='ByggMängd AI TEST',short_name='ByggMängd TEST',theme_color='#a63800',start_url='./',scope='./')
m.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
subprocess.run(['convert','-size','512x512','xc:#ff8520','-fill','#24170e','-draw','polygon 68,198 256,47 444,198 444,263 256,116 68,263 rectangle 157,212 355,270','-font','DejaVu-Sans-Bold','-pointsize','142','-gravity','South','-annotate','+0+39','TEST','-strip','PNG24:site/icon.png'],check=True)
assert sorted(str(p.relative_to(site)) for p in site.rglob('*') if p.is_file())==sorted(files)
print(version,len(files),org+'.github.io')
