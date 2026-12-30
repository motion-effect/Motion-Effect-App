import json, subprocess, time
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8766','-d','www'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
M=dict(version='9.0.0',bundleId='9.0.0',url='https://motion-effect-app.web.app/updates/b.zip',checksum='a'*64,signature='s',size=2097152,releaseDate='2027-01-01',releaseNotes='Uji',minimumNativeVersion=1)
fake="""localStorage.setItem('me_projects','[{"id":"t1","name":"Uji"}]');
const ids=[];window.Capacitor={isNativePlatform:()=>true,Plugins:{LiveUpdate:{getVersionCode:async()=>({versionCode:'1'}),addListener:async(n,f)=>(window.prog=f,{remove(){}}),getBundles:async()=>({bundleIds:ids}),
downloadBundle:async o=>{prog({progress:.5});ids.push(o.bundleId)},getCurrentBundle:async()=>({bundleId:null}),setNextBundle:async()=>{},reload:async()=>{window.reloaded=1},ready:async()=>({rollback:false}),deleteBundle:async()=>{}}}};"""
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':390,'height':800})
    pg.route('**/*',lambda r: r.fulfill(json=M,headers={'Access-Control-Allow-Origin':'*'}) if 'manifest.json?' in r.request.url else r.continue_() if 'localhost' in r.request.url else r.abort())
    pg.add_init_script(fake); pg.goto('http://localhost:8766/app.html'); pg.wait_for_timeout(2500)
    print('notifikasi',pg.locator('#meUpdateBanner').count()==1)
    pg.get_by_role('button',name='Update sekarang').click(); pg.wait_for_timeout(1000)
    pg.get_by_role('button',name='Pasang sekarang').click(); pg.wait_for_timeout(300)
    print('pasang',pg.evaluate('window.reloaded')==1,'proyek utuh','Uji' in pg.evaluate('localStorage.me_projects'))
    b.close()
finally: srv.terminate()
