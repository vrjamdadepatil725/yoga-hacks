import pathlib, shutil
R = pathlib.Path(__file__).parent; S = R/'src'; D = R/'dist'
D.mkdir(exist_ok=True)
css = (S/'style.css').read_text(); eng = (S/'engine.js').read_text(); cloud = (S/'cloud.js').read_text(); figs = (S/'figs.js').read_text(); app = (S/'app.js').read_text()
body = '<div id="app"></div>'
scripts = f'<script>{eng}</script>\n<script>{figs}</script>\n<script>{cloud}</script>\n<script>{app}</script>'
meta = '<meta name="theme-color" content="#3f5d4b">'
pwa = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Daily Asana</title>{meta}<link rel="manifest" href="manifest.json"><link rel="icon" href="icon.svg"><link rel="apple-touch-icon" href="icon-192.png"><style>{css}</style></head><body>{body}<script src="config.js"></script>{scripts}
<script>if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){{navigator.serviceWorker.register('sw.js').catch(function(){{}})}}</script></body></html>'''
art = f'''<title>Daily Asana</title><meta name="claude:viewport-fit-sides" content="cover"><style>{css}</style>{body}{scripts}'''
(D/'index.html').write_text(pwa); (D/'artifact.html').write_text(art)
for f in ['manifest.json','sw.js','icon.svg','config.js']:
    if f=='config.js' and (D/f).exists(): continue
    shutil.copy(S/f, D/f)
for f in (R/'legal').glob('*.html'): shutil.copy(f, D/f.name)
print('index.html', len(pwa)//1024, 'KB')
