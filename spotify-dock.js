(()=>{
if(window.SpotifyDock)return;
const css=`
#sdock{--g:#1ed760;position:fixed;inset:0;z-index:60;pointer-events:none;font-family:Inter,system-ui,sans-serif}
#sdock *{box-sizing:border-box}
.sd-fab{position:fixed;right:14px;bottom:calc(98px + env(safe-area-inset-bottom));width:52px;height:52px;border-radius:18px;border:1px solid #ffffff2a;pointer-events:auto;cursor:pointer;display:grid;place-items:center;color:#fff;
 background:linear-gradient(145deg,#2a2160,#15122a);box-shadow:0 14px 30px -10px #000c,inset 0 1px #ffffff30;transition:transform .5s cubic-bezier(.34,1.56,.64,1),opacity .3s}
.sd-fab:active{transform:scale(.9)}
.sd-open .sd-fab{transform:scale(.6);opacity:0;pointer-events:none}
.sd-eq{display:flex;gap:3px;align-items:flex-end;height:20px}.sd-eq i{width:4px;height:6px;border-radius:2px;background:var(--g);transform-origin:bottom}
.sd-playing .sd-eq i{animation:sdeq .9s ease-in-out infinite}.sd-playing .sd-eq i:nth-child(2){animation-delay:.2s}.sd-playing .sd-eq i:nth-child(3){animation-delay:.4s}
@keyframes sdeq{0%,100%{height:5px}50%{height:20px}}
.sd-card{position:fixed;left:10px;right:10px;margin:0 auto;max-width:420px;bottom:calc(94px + env(safe-area-inset-bottom));padding:12px;border-radius:24px;pointer-events:none;
 background:color-mix(in srgb,#15122a 90%,transparent);backdrop-filter:blur(26px) saturate(1.5);-webkit-backdrop-filter:blur(26px) saturate(1.5);border:1px solid #ffffff1f;box-shadow:0 24px 60px -16px #000d,inset 0 1px #ffffff24;
 opacity:0;transform:translateY(26px) scale(.95);transform-origin:bottom right;transition:transform .55s cubic-bezier(.32,.72,0,1),opacity .3s}
.sd-open .sd-card{opacity:1;transform:none;pointer-events:auto}
.sd-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;color:#f6f5fa}.sd-top b{font-size:14px}
.sd-x{width:34px;height:34px;border-radius:11px;border:1px solid #ffffff22;background:#ffffff0d;color:#f6f5fa;cursor:pointer;font-size:15px}
.sd-embed{border-radius:14px;overflow:hidden;min-height:0}.sd-embed iframe{display:block;border:0;width:100%}
.sd-ctl{display:flex;gap:10px;align-items:center;margin-top:8px}
.sd-pp{width:44px;height:44px;border-radius:50%;border:0;background:var(--g);color:#06220f;font-size:16px;font-weight:800;cursor:pointer;flex:none;transition:transform .4s cubic-bezier(.34,1.56,.64,1)}.sd-pp:active{transform:scale(.88)}
.sd-seek{flex:1;accent-color:var(--g)}.sd-t{font-size:11px;color:#a29fbd;min-width:36px;text-align:right;font-variant-numeric:tabular-nums}
.sd-link{display:flex;gap:8px;margin-top:8px}.sd-link input{flex:1;min-width:0;padding:10px 12px;border-radius:12px;border:1px solid #2b2650;background:#0b0916;color:#f6f5fa;font-size:13px}
.sd-link button{padding:0 14px;border-radius:12px;border:0;background:#7c5cf4;color:#fff;font-weight:700;cursor:pointer}
.sd-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.sd-chips button{padding:6px 11px;border-radius:999px;border:1px solid #2b2650;background:#1d1940;color:#f6f5fa;font-size:12px;cursor:pointer}
.sd-note{margin-top:8px;font-size:11px;line-height:1.4;color:#a29fbd}
body.editor-open #sdock .sd-fab{bottom:16px}body.editor-open #sdock .sd-card{bottom:12px}
.sd-studio .sd-fab{top:calc(62px + env(safe-area-inset-top));bottom:auto}.sd-studio .sd-card{top:calc(62px + env(safe-area-inset-top));bottom:auto;transform-origin:top right}
@media(min-width:900px){.sd-fab{right:112px;bottom:22px}.sd-card{right:112px;left:auto;margin:0;bottom:84px}}
@media(prefers-reduced-motion:reduce){.sd-card,.sd-fab{transition:none}.sd-playing .sd-eq i{animation:none}}
body.no-motion #sdock *{transition:none!important;animation:none!important}`;
const st=document.createElement('style');st.textContent=css;document.head.append(st);
const root=document.createElement('div');root.id='sdock';if(/studio\.html/.test(location.pathname))root.classList.add('sd-studio');
root.innerHTML=`<button class="sd-fab" aria-label="Buka pemutar musik"><span class="sd-eq"><i></i><i></i><i></i></span></button>
<div class="sd-card" role="region" aria-label="Pemutar Spotify"><div class="sd-top"><b>♫ Musik Spotify</b><button class="sd-x" aria-label="Sembunyikan pemutar">▾</button></div>
<div class="sd-embed" hidden><div id="sdHost"></div></div>
<div class="sd-ctl" hidden><button class="sd-pp" aria-label="Putar atau jeda">▶</button><input class="sd-seek" type="range" min="0" max="1000" value="0" aria-label="Posisi lagu"><span class="sd-t">0:00</span></div>
<form class="sd-link"><input type="url" placeholder="Tempel link lagu / playlist Spotify" aria-label="Link Spotify"><button>Putar</button></form>
<div class="sd-chips"></div>
<p class="sd-note">Musik tetap jalan saat kamu mengedit. Login Spotify di browser ini untuk memutar lagu penuh; tanpa login hanya cuplikan.</p></div>`;
document.body.append(root);
const q=s=>root.querySelector(s),LS=localStorage;
let ctrl=null,api=null,pending=null,playing=false,dur=0,seeking=false;
const uriOf=u=>{const m=String(u||'').match(/(?:open\.spotify\.com\/(?:intl-[a-z]+\/)?|embed\/)(track|album|playlist|episode|show|artist)\/([A-Za-z0-9]+)/)||String(u||'').match(/^spotify:(track|album|playlist|episode|show|artist):([A-Za-z0-9]+)/);return m?`spotify:${m[1]}:${m[2]}`:null};
const mmss=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const setOpen=o=>{root.classList.toggle('sd-open',o);try{LS.setItem('me_dock_open',o?'1':'0')}catch{}};
const setPlaying=p=>{playing=p;root.classList.toggle('sd-playing',p);q('.sd-pp').textContent=p?'❚❚':'▶'};
function create(uri){if(!api||ctrl)return;q('.sd-embed').hidden=false;q('.sd-ctl').hidden=false;
 api.createController(q('#sdHost'),{uri,width:'100%',height:80},c=>{ctrl=c;
  c.addListener('playback_update',e=>{const d=e.data||{};setPlaying(!d.isPaused);dur=d.duration||0;if(!seeking){q('.sd-seek').value=dur?Math.round(d.position/dur*1000):0}q('.sd-t').textContent=mmss(d.position||0)});
  c.addListener('ready',()=>{});setTimeout(()=>{try{c.play()}catch{}},700)})}
function load(url,autoplay){const uri=uriOf(url);if(!uri){note('Link Spotify tidak valid.');return false}
 try{LS.setItem('me_dock_last',url)}catch{}pending=uri;setOpen(true);
 if(ctrl){ctrl.loadUri(uri);autoplay!==false&&setTimeout(()=>ctrl.play(),400)}else if(api)create(uri);else note('Memuat pemutar Spotify…');return true}
function note(m){const n=q('.sd-note');n.textContent=m;n.style.color='#ffc857'}
q('.sd-fab').onclick=()=>setOpen(true);q('.sd-x').onclick=()=>setOpen(false);
q('.sd-pp').onclick=()=>ctrl&&ctrl.togglePlay();
const sk=q('.sd-seek');sk.oninput=()=>{seeking=true};sk.onchange=()=>{seeking=false;ctrl&&dur&&ctrl.seek(Math.round(sk.value/1000*dur/1000))};
q('.sd-link').onsubmit=e=>{e.preventDefault();const i=q('.sd-link input');if(load(i.value.trim()))i.value=''};
function chips(){const c=q('.sd-chips');c.innerHTML='';let l=[];try{l=JSON.parse(LS.getItem('me_music')||'[]')}catch{}
 l.slice(0,5).forEach((m,i)=>{const b=document.createElement('button');b.textContent='♫ '+(m.title||m.name||('Lagu '+(i+1)));b.type='button';b.onclick=()=>load(m.url);c.append(b)})}
chips();root.addEventListener('pointerdown',()=>{},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')setOpen(false)});
window.onSpotifyIframeApiReady=a=>{api=a;pending&&create(pending)};
const sc=document.createElement('script');sc.src='https://open.spotify.com/embed/iframe-api/v1';sc.async=true;sc.onerror=()=>note('Tidak bisa memuat Spotify. Cek koneksi internet.');document.head.append(sc);
window.SpotifyDock={load,show:()=>{chips();setOpen(true)},hide:()=>setOpen(false),isPlaying:()=>playing};
q('.sd-fab').addEventListener('click',chips);
})();
