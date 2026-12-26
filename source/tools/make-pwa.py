import sys
D='/home/claude/build/gioco-freccette-app'
h=open('/home/claude/build/freccette.html').read()
head_add='''<link rel="manifest" href="manifest.json" />
<link rel="icon" type="image/png" href="favicon.png" />
<link rel="apple-touch-icon" href="apple-touch-icon.png" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="3 Darts" />
<meta name="mobile-web-app-capable" content="yes" />
'''
h=h.replace('<meta name="theme-color" content="#10b981" />','<meta name="theme-color" content="#10b981" />\n'+head_add,1)
h=h.replace('</body>','''<script>
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn(e); }); });
}
</script>
</body>''',1)
open(f'{D}/index.html','w').write(h)
s=open(f'{D}/sw.js').read()
import re
s=re.sub(r"const CACHE = '[^']*';","const CACHE = '3darts-v7';",s)
open(f'{D}/sw.js','w').write(s)
