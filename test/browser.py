import subprocess, time, os
from playwright.sync_api import sync_playwright
srv = subprocess.Popen(['node','server.js'], env={**os.environ,'PORT':'3111'}, stdout=subprocess.DEVNULL)
time.sleep(1)
try:
  with sync_playwright() as p:
    b = p.chromium.launch()
    for name,w,h,scheme in [('desktop',1280,800,'light'),('phone',375,740,'light'),('dark',375,740,'dark'),('tiny',320,640,'light')]:
      pg = b.new_page(viewport={'width':w,'height':h}, color_scheme=scheme)
      errs=[]; pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') else None); pg.on('pageerror', lambda e: errs.append(str(e)))
      pg.goto('http://localhost:3111'); pg.wait_for_load_state('networkidle')
      out={'platforms':pg.locator('#platforms li').count()}
      for label,val in [('good','cointiply.com'),('bad','example.com'),('unsafe','http://127.0.0.1'),('empty','')]:
        pg.fill('#url',val); pg.press('#url','Enter') if label!='good' else pg.click('#go'); pg.wait_for_timeout(400)
        out[label]=(pg.inner_text('#status'), pg.is_visible('#results'), pg.is_enabled('#go'))
      pg.fill('#url','freecash.com'); pg.click('#go'); pg.wait_for_timeout(400)
      pg.click('summary')
      out['overflow']=pg.evaluate('document.documentElement.scrollWidth-innerWidth')
      pg.screenshot(path=f'/tmp/{name}.png', full_page=True)
      print(name,out,errs)
    b.close()
finally: srv.kill()
