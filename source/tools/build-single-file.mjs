// Self-contained single-file build: esbuild bundles React + app, Tailwind v4 compiles CSS. Works offline.
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire('/opt/npm-tools/node_modules/');
const esbuild = require('esbuild');
const tw = require('tailwindcss');

const appRoot = path.resolve(process.argv[2]);   // project folder (contains src/, index.html)
const out = path.resolve(process.argv[3]);
const here = path.dirname(new URL(import.meta.url).pathname);
const src = path.join(appRoot, 'src');

// 1) JS bundle
const aliasPlugin = {
  name: 'alias',
  setup(b) {
    b.onResolve({ filter: /^motion\/react$/ }, () => ({ path: path.join(here, 'shims/motion.js') }));
    b.onResolve({ filter: /^lucide-react$/ }, () => ({ path: path.join(here, 'shims/lucide.js') }));
    b.onResolve({ filter: /^react(-dom)?(\/.*)?$/ }, (a) => ({ path: require.resolve(a.path) }));
    b.onResolve({ filter: /\.css$/ }, (a) => ({ path: a.path, namespace: 'empty' }));
    b.onLoad({ filter: /.*/, namespace: 'empty' }, () => ({ contents: '', loader: 'js' }));
  },
};
const res = await esbuild.build({
  entryPoints: [path.join(src, 'main.tsx')],
  bundle: true, minify: true, write: false, format: 'iife', target: 'es2019',
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [aliasPlugin], logLevel: 'warning',
  loader: { '.png': 'dataurl' },
});
let js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

// 2) Tailwind CSS
let cssIn = fs.readFileSync(path.join(src, 'index.css'), 'utf8').replace(/@import url\([^)]*\);?/g, '');
const twDir = path.dirname(require.resolve('tailwindcss/package.json'));
const compiler = await tw.compile(cssIn, {
  base: src,
  loadStylesheet: async (id, base) => {
    const p = id === 'tailwindcss' ? path.join(twDir, 'index.css') : path.join(twDir, id.replace(/^tailwindcss\//, '') + (id.endsWith('.css') ? '' : '.css'));
    return { content: fs.readFileSync(p, 'utf8'), base: path.dirname(p) };
  },
});
const cands = new Set();
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (/\.(tsx?|jsx?|html)$/.test(f)) for (const t of fs.readFileSync(p, 'utf8').split(/[\s"'`{}();,<>]+/)) if (t) cands.add(t);
  }
})(src);
for (const t of fs.readFileSync(path.join(here, 'shims/lucide.js'), 'utf8').split(/[\s"'`]+/)) cands.add(t);
const css = compiler.build([...cands]);

// 3) HTML
const fonts = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;900&family=JetBrains+Mono:wght@400;500;700;800&family=Space+Grotesk:wght@400;500;600;700&display=swap';
const html = `<!doctype html>
<html lang="it">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>3 Darts – Segnapunti freccette</title>
<meta name="theme-color" content="#10b981" />
<link rel="stylesheet" href="${fonts}">
<style>${css}</style>
</head>
<body class="bg-slate-50">
<div id="root"></div>
<script>${js}</script>
</body>
</html>`;
fs.writeFileSync(out, html);
console.log('ok', out, (html.length / 1024).toFixed(0) + ' KB', 'css', (css.length / 1024).toFixed(0) + ' KB');
