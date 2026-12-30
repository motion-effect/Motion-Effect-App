import json, subprocess, time, struct, zlib
from playwright.sync_api import sync_playwright
def png(w=200,h=200):
    c=lambda t,d: struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    return b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+c(b'IDAT',zlib.compress((b'\0'+b'\xff\0\0'*w)*h))+c(b'IEND',b'')
srv=subprocess.Popen(['python3','-m','http.server','8765','-d','www'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1)
ok=lambda n,v: print(('LULUS ' if v else 'GAGAL ')+n)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':900}); errs=[]
    pg.on('pageerror',lambda e: errs.append(e.stack[:300]))
    pg.route('**/*',lambda r: r.continue_() if 'localhost' in r.request.url else r.abort())
    pg.add_init_script("""if(!localStorage.getItem('me_projects'))localStorage.setItem('me_projects',JSON.stringify([{id:'t1',name:'Uji',resolution:'720x1280',fps:30}]))""")
    pg.goto('http://localhost:8765/app.html'); pg.wait_for_timeout(1500)
    def openp(): pg.evaluate("window.VideoEditor.open('t1')"); pg.wait_for_timeout(1000)
    clips=lambda: pg.evaluate("JSON.parse(localStorage.me_projects)[0].editor?.clips||[]")
    def seek(t): pg.eval_on_selector('#veSeek',"(e,t)=>{e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))}",t); pg.wait_for_timeout(400)
    def act(sel): pg.eval_on_selector(sel,'e=>e.click()'); pg.wait_for_timeout(500)
    def field(n,v): pg.eval_on_selector(f'[data-field="{n}"]',"(e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))}",v); pg.wait_for_timeout(500)
    # tengah area merah pada preview, sebagai pecahan lebar
    cx=lambda: pg.evaluate("""()=>{const c=document.querySelector('#vePreview'),d=c.getContext('2d').getImageData(0,c.height/2|0,c.width,1).data;let s=0,n=0;for(let x=0;x<c.width;x++)if(d[4*x]>200&&d[4*x+1]<50){s+=x;n++}return n?s/n/c.width:null}""")
    openp()
    pg.set_input_files('#veImport',{'name':'m.png','mimeType':'image/png','buffer':png()}); pg.wait_for_timeout(1500)
    kf=lambda i=0: clips()[i].get('keyframes',[])
    act('[data-action="kf-add"]'); seek(4); field('x',30); seek(0); seek(1); lin=None
    lin=cx(); seek(0)
    h=pg.locator('#meGraph [data-h="0"]'); h.scroll_into_view_if_needed(); bb=h.bounding_box(); g=pg.locator('#meGraph').bounding_box()
    pg.mouse.move(bb['x']+bb['width']/2,bb['y']+bb['height']/2); pg.mouse.down(); pg.mouse.move(g['x']+g['width']*.85,g['y']+g['height']*.74,steps=5); pg.mouse.up(); pg.wait_for_timeout(600)
    e=kf()[0]['ease']; ok('tarik handle bezier',isinstance(e,list) and e[0]>.8)
    pg.fill('#mePreset','Punyaku'); act('[data-action="kf-save"]'); ok('simpan preset',pg.get_by_role('button',name='Punyaku').count()==1)
    seek(1); curved=cx(); print('t=1 linear',lin,'bezier',curved); ok('preview ikut kurva',curved<lin-.02)
    with pg.expect_download(timeout=40000) as d: act('[data-action="export"]')
    raw=subprocess.run(['ffmpeg','-v','error','-i',str(d.value.path()),'-vf','fps=10,scale=180:320','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    xs=[]
    for f in range(len(raw)//(180*320*3)):
        row=raw[f*172800+160*540:f*172800+161*540]; r=[x for x in range(180) if row[3*x]>180 and row[3*x+1]<70]; xs.append(sum(r)/len(r)/180 if r else None)
    want=[]
    for t in (1,2,3): seek(t); want.append(cx())
    got=[xs[t*10] if len(xs)>t*10 else None for t in (1,2,3)]; print('frame',len(xs),'ekspor',got,'preview',want)
    ok('isi ekspor cocok dengan preview',all(a is not None and abs(a-b)<.04 for a,b in zip(got,want)))
    seek(0); act('[data-action="kf-copyall"]'); seek(0)
    pg.set_input_files('#veImport',{'name':'n.png','mimeType':'image/png','buffer':png()}); pg.wait_for_timeout(1500)
    start=clips()[1]['start']; seek(start); act('[data-action="kf-paste"]')
    ok('tempel ke klip lain',len(kf(1))==2 and kf(1)[0]['ease']==e)
    act('[data-action="undo"]'); ok('undo tempel',not kf(1))
    seek(0); n=pg.evaluate("JSON.stringify(JSON.parse(localStorage.me_projects)[0].editor.clips)")
    pg.locator('.ve-clip').first.click(); pg.wait_for_timeout(500); ok('klik klip tidak mengubah data',n==pg.evaluate("JSON.stringify(JSON.parse(localStorage.me_projects)[0].editor.clips)"))
    pg.reload(); pg.wait_for_timeout(1500); openp(); pg.locator('.ve-clip').first.click(); pg.wait_for_timeout(500); seek(0)
    ok('preset dan kurva tersimpan',pg.get_by_role('button',name='Punyaku').count()==1 and kf()[0]['ease']==e)
    print('error halaman',set(errs))
    b.close()
finally: srv.terminate()
