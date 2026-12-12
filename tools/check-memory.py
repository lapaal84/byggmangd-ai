"""Kontrollera ett lokalt eller hämtat Git-objekt innan nästa gren skapas."""
import posixpath
import re
import subprocess
import sys

ref=sys.argv[1] if len(sys.argv)>1 else 'HEAD'
def git(*args):
    return subprocess.check_output(['git',*args],text=True).strip()
def read(path):
    return git('show',ref+':'+path)
names='PROJEKTMINNE UTVECKLINGSPLAN BYGGREGLER TESTRESULTAT KANDA_PROBLEM BESLUTSLOGG VERSIONSHISTORIK OVERLAMNING ARKITEKTUR'
expected=['AGENTS.md']+['docs/'+name+'.md' for name in names.split()]
files=set(git('ls-tree','-r','--name-only',ref).splitlines())
missing=set(expected)-files
if missing:
    sys.exit('Projektminne saknas i '+ref+' '+str(sorted(missing)))
for path in expected:
    body=read(path)
    if not body.startswith('# '):
        sys.exit('Saknar rubrik i '+path)
    for link in re.findall(r'\]\(([^)]+)\)',body):
        if link.startswith(('https://','#')):
            continue
        target=posixpath.normpath(posixpath.join(posixpath.dirname(path),link.split('#')[0]))
        if target not in files:
            sys.exit('Bruten länk i '+path+' till '+target)
version=re.search(r'<small[^>]*>([0-9.]+)</small>',read('index.html'))[1]
if version not in read('docs/OVERLAMNING.md') or version not in read('sw.js'):
    sys.exit('Kontrollera versionen i överlämning och service worker')
print(ref,git('rev-parse','--short',ref),version,'arbetsregler, nio dokument och lokala länkar kontrollerade')
