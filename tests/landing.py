from playwright.sync_api import sync_playwright
import json
# Executar na raiz com python -m http.server 8091 em outro terminal.
plans=[dict(id=k,name=n,annual=p,annualInstallmentEstimate=i,months=12,installments=12,renew=False) for k,n,p,i in [('start','R1',118800,12089),('business','Empresarial',1196400,99700)]]
with sync_playwright() as pw:
 browser=pw.chromium.launch(args=['--no-sandbox'])
 page=browser.new_page(reduced_motion='reduce')
 page.set_default_timeout(3500)
 page.on('pageerror',lambda error: print('ERROR',error))
 events=[]
 def route(r):
  d=json.loads(r.request.post_data)
  if d['mode']=='event':events.append(d)
  if d['mode']=='preview' and d['city']=='Erro':return r.abort()
  r.fulfill(json={'plans':plans,'event':{'ok':True},'wait':{'ok':True},'preview':{'rows':[] if d.get('city')=='Vazio' else [{'city':'Canoas','whatsapp':True}]}}[d['mode']])
 page.route('https://rayus.space/**',route)
 page.goto('http://127.0.0.1:8091/?utm_source=teste')
 page.wait_for_selector('#start a')
 for w,h in [(1440,900),(1024,768),(768,1024),(390,844),(360,640)]:
  page.set_viewport_size({'width':w,'height':h})
  assert page.locator('.hero .btn').bounding_box()['y']+page.locator('.hero .btn').bounding_box()['height']<=h
  print(w,page.evaluate("""()=>[document.documentElement.scrollWidth,document.querySelector('.hero .btn').getBoundingClientRect().bottom,[...document.querySelectorAll('button,a')].filter(e=>e.offsetWidth&&Math.min(e.offsetHeight,e.offsetWidth)<44).map(e=>e.textContent)]"""))
  assert page.evaluate("document.documentElement.scrollWidth===innerWidth")
 page.locator('.consent button').first.click()
 page.click('.hero .btn')
 page.fill('#job','fotografx');page.click('#profession button')
 page.wait_for_selector('#ideas button');print(page.inner_text('#ideas'))
 page.click('#quick button');page.click('#ideas button')
 for city in ['Erro','Vazio','Canoas, RS']:
  page.fill('#city',city);page.click('#search button');page.wait_for_selector('#search button:enabled');print(page.inner_text('#results'))
 page.click('#save');page.click('#prepare')
 page.click('#join');page.fill('#email','qa@example.com');page.check('#wait input[type=checkbox]');page.click('#wait button')
 page.wait_for_selector('#wait',state='hidden')
 page.click('#questions summary')
 page.evaluate("document.querySelector('#start a').addEventListener('click',e=>e.preventDefault())")
 page.click('#start a')
 print(page.get_attribute('#start a','href'),page.inner_text('#planos')[:600],page.evaluate('document.documentElement.scrollWidth'))
 page.reload();page.wait_for_selector('#start a');print([d['name'] for d in events])
 assert sum(e['name']=='lp_view' for e in events)==1
 assert page.locator('#r2 a').count()==0
 assert '1.450,68' in page.inner_text('#start')
 assert '11.964,00' in page.inner_text('#business')
 assert not any('qa@example.com' in str(e) for e in events)
 browser.close()
