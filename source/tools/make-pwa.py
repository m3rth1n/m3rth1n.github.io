# Wraps the single-file build as the installable site.
# usage: make-pwa.py built.html site_dir cache_name
import re, sys
src, D, cache = sys.argv[1:4]
h = open(src).read()
head_add = '''<link rel="manifest" href="manifest.json" />
<link rel="icon" type="image/png" href="favicon.png" />
<link rel="apple-touch-icon" href="apple-touch-icon.png" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="3 Darts" />
<meta name="mobile-web-app-capable" content="yes" />
'''
h = h.replace('<meta name="theme-color" content="#10b981" />', '<meta name="theme-color" content="#10b981" />\n' + head_add, 1)
i = h.rindex('</body>')
h = h[:i] + '''<script>
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function (e) { console.warn(e); }); });
}
</script>
''' + h[i:]
open(f'{D}/index.html', 'w').write(h)
s = open(f'{D}/sw.js').read()
s = re.sub(r"const CACHE = '[^']*';", f"const CACHE = '{cache}';", s)
open(f'{D}/sw.js', 'w').write(s)
