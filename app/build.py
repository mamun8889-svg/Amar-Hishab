import re,subprocess
S='/tmp/claude-0/-home-claude/62b2875e-3675-586f-8357-42a4b5062fa0/scratchpad/ah/'
subprocess.run(['/opt/npm-tools/node_modules/esbuild/bin/esbuild',S+'www/js/app.js','--bundle','--format=iife','--outfile='+S+'bundle/app.bundle.js','--log-level=warning'],check=True)
h=open(S+'www/index.html').read();css=open(S+'www/css/app.css').read();js=open(S+'bundle/app.bundle.js').read().replace('</script>','<\\/script>')
h=h.replace('<link rel="stylesheet" href="css/app.css">','<style>'+css+'</style>')
h=re.sub(r'<link rel="manifest"[^>]*>\n?','',h)
h=h.replace('<link rel="icon" href="icons/icon.svg" type="image/svg+xml">\n','').replace('<link rel="apple-touch-icon" href="icons/icon-192.png">\n','')
h=h.replace('<script type="module" src="js/app.js"></script>','<script>'+js+'</script>')
assert 'src="js/' not in h
open(S+'index_apk.html','w').write(h);print(len(h))
