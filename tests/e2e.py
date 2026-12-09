from playwright.sync_api import sync_playwright
import sys
SH='/tmp/claude-0/-home-claude/8a223f42-6f98-5a0d-8b98-355021f84d91/scratchpad/'
errs=[]; fails=[]
def check(c,m):
    print(('PASS ' if c else 'FAIL ')+m)
    if not c: fails.append(m)
with sync_playwright() as p:
    b=p.chromium.launch()
    ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,color_scheme='light')
    ctx.route('**/config.js',lambda r: r.fulfill(content_type='text/javascript',body='window.APP_CONFIG={firebase:null,supportEmail:"support@example.com"}'))
    pg=ctx.new_page(); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.goto('http://localhost:8099/?speed=200')
    check(pg.locator('h1').inner_text().startswith('Yoga that fits'),'onboarding shows')
    pg.click('[data-act=obnext]'); check('name' in pg.inner_text('.err').lower(),'name validation')
    pg.fill('#f-email','vandana@gmail.com'); pg.fill('#f-name','Vandana')
    pg.click('[data-act=obnext]'); check('accept' in pg.inner_text('.err').lower(),'consent validation')
    for f in ('c1','c2','c3'): pg.check(f'[data-f={f}]')
    pg.screenshot(path=SH+'s1-onboard.png')
    pg.click('[data-act=obnext]')
    pg.select_option('#f-gender','female'); pg.fill('#f-age','45'); pg.fill('#f-weight','68'); pg.fill('#f-height','160')
    pg.click('[data-id=bp]'); pg.click('[data-id=thyroid]')
    pg.click('[data-act=obnext]'); pg.select_option('#f-goal','weight_loss'); pg.screenshot(path=SH+'s2-goal.png')
    pg.click('[data-act=obnext]')
    check('Vandana' in pg.inner_text('h1'),'today greets user')
    txt=pg.inner_text('#app'); check('Adjusted for blood pressure, thyroid' in txt,'why line shows conditions')
    check('Legs Up the Wall' not in txt and 'Shoulder Stand' not in txt,'no inversions for BP')
    pg.screenshot(path=SH+'s3-today.png',full_page=True)
    pg.click('[data-act=level][data-id="2"]'); check('Plans' in pg.inner_text('.tabs') and pg.url.endswith('#plans'),'locked level -> plans')
    pg.click('[data-act=sub][data-id=medium]'); check('Medium' in pg.inner_text('.pill.acc') or 'Current' in pg.inner_text('#app'),'demo subscribe')
    pg.screenshot(path=SH+'s4-plans.png',full_page=True)
    pg.click('[data-act=pkg][data-id=bp]'); pg.click('[data-act=confirmpkg]'); check('clearance' in pg.inner_text('.err'),'package needs clearance')
    pg.check('#clear'); pg.click('[data-act=confirmpkg]')
    pg.click('.tabs [data-id=today]'); check('Week 1 of 6' in pg.inner_text('#app'),'package banner on Today')
    pg.click('[data-act=level][data-id="2"]'); n=pg.locator('.pose').count()
    pg.click('[data-act=start]'); pg.wait_for_selector('#player'); pg.screenshot(path=SH+'s5-player.png')
    check(pg.locator('#pt').count()==1,'player timer present')
    pg.wait_for_selector('text=Session complete',timeout=60000); pg.screenshot(path=SH+'s6-done.png')
    pg.click('[data-act=fb][data-id="1"]'); check(pg.locator('#player').count()==0,'feedback closes player')
    pg.click('.tabs [data-id=progress]'); check('1' in pg.inner_text('.stat'),'streak 1')
    pg.screenshot(path=SH+'s7-progress.png',full_page=True)
    pg.click('.tabs [data-id=help]'); pg.fill('#tk-msg','Payment failed'); pg.click('[data-act=ticket]'); t=pg.inner_text('#app'); check('ticket T' in t,'support ticket'); (print('DEBUG',repr(t[t.find('Contact support'):t.find('Contact support')+400])) if 'ticket T' not in t else None)
    pg.screenshot(path=SH+'s8-help.png',full_page=True)
    pg.reload(); check('Vandana' in pg.inner_text('h1') or 'Help' in pg.inner_text('h1'),'state persists after reload')
    # dark mode
    d2=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,color_scheme='dark'); d2.route('**/config.js',lambda r: r.fulfill(content_type='text/javascript',body='window.APP_CONFIG={firebase:null}')); pg2=d2.new_page()
    pg2.goto('http://localhost:8099/'); pg2.screenshot(path=SH+'s9-dark.png')
    # free tier limit & delete
    pg.click('.tabs [data-id=help]'); pg.click('[data-act=wipe]'); pg.click('[data-act=wipe]'); check('Yoga that fits' in pg.inner_text('h1'),'delete resets to onboarding')
    # offline / sw
    pg.goto('http://localhost:8099/'); pg.wait_for_timeout(1500)
    check(pg.evaluate("navigator.serviceWorker.getRegistration().then(r=>!!r)"),'service worker registered')
    ow=ctx.new_page(); ctx.set_offline(True); ow.goto('http://localhost:8099/'); check('Yoga' in ow.inner_text('h1'),'loads offline'); ctx.set_offline(False)
    # horizontal overflow
    check(pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth"),'no horizontal overflow')
    # legal pages
    for f in ('privacy','terms','delete-account'):
        r=pg.goto(f'http://localhost:8099/{f}.html'); check(r.status==200,f+' page served')
    # cloud button appears with a config
    cx=b.new_context(viewport={'width':390,'height':844}); cp=cx.new_page()
    cp.route('**/config.js',lambda r: r.fulfill(content_type='text/javascript',body='window.APP_CONFIG={firebase:{apiKey:"x",authDomain:"x",projectId:"x",appId:"x"},supportEmail:"help@test.com"}'))
    cp.goto('http://localhost:8099/'); check('Continue with Google' in cp.inner_text('#app') and 'Gmail (demo' not in cp.inner_text('#app'),'google button when configured')
    # artifact build works standalone
    ap=b.new_context(viewport={'width':390,'height':844}).new_page(); ap.on('pageerror',lambda e: errs.append('artifact '+str(e)))
    ap.goto('http://localhost:8099/artifact.html'); check('Yoga that fits' in ap.inner_text('h1'),'artifact build runs')
    b.close()
print('console errors:',errs); print('FAILS:',fails); sys.exit(1 if fails or errs else 0)
