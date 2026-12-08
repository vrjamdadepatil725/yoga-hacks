from playwright.sync_api import sync_playwright
import pathlib
D=pathlib.Path('dist'); svg=(pathlib.Path('src/icon.svg')).read_text()
with sync_playwright() as p:
    b=p.chromium.launch(); 
    for s in (192,512):
        pg=b.new_page(viewport={'width':s,'height':s}); pg.set_content(f'<body style="margin:0">{svg.replace("<svg ", f"<svg width=\"{s}\" height=\"{s}\" ")}</body>'); pg.screenshot(path=str(D/f'icon-{s}.png')); 
    b.close()
