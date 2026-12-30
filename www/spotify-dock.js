
(()=>{
if(window.SpotifyDock)return;

const css=`
#sdock{
 --accent:#a78bfa;
 position:fixed;inset:0;z-index:100;
 pointer-events:none;
 font-family:Inter,system-ui,sans-serif;
}
#sdock *{box-sizing:border-box}
.sd-fab{
 position:fixed;right:16px;
 bottom:calc(100px + env(safe-area-inset-bottom));
 width:56px;height:56px;border-radius:20px;
 border:1px solid #ffffff35;
 background:linear-gradient(145deg,#30245c,#171329);
 color:white;display:grid;place-items:center;
 pointer-events:auto;cursor:pointer;
 box-shadow:0 12px 35px #0009,inset 0 1px #ffffff35;
 transition:.45s cubic-bezier(.2,.9,.2,1.2);
}
.sd-fab:active{transform:scale(.88)}
.sd-open .sd-fab{opacity:0;transform:scale(.5);pointer-events:none}
.sd-fab-icon{font-size:23px}
.sd-card{
 position:fixed;left:12px;right:12px;
 bottom:calc(94px + env(safe-area-inset-bottom));
 max-width:440px;margin:auto;
 padding:16px;border-radius:27px;
 color:#fff;pointer-events:none;
 background:linear-gradient(145deg,#211b38ed,#100e1df2);
 border:1px solid #ffffff25;
 backdrop-filter:blur(35px) saturate(1.6);
 -webkit-backdrop-filter:blur(35px) saturate(1.6);
 box-shadow:0 25px 70px #000b,inset 0 1px #ffffff20;
 opacity:0;transform:translateY(35px) scale(.94);
 transform-origin:bottom right;
 transition:transform .5s cubic-bezier(.2,.9,.2,1),opacity .3s;
}
.sd-open .sd-card{opacity:1;transform:none;pointer-events:auto}
.sd-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:15px}
.sd-brand{display:flex;align-items:center;gap:9px}
.sd-logo{
 width:35px;height:35px;border-radius:12px;
 display:grid;place-items:center;
 background:linear-gradient(145deg,#a78bfa,#6544c9);
 font-weight:900;font-size:15px;
 box-shadow:0 5px 18px #8b5cf655;
}
.sd-brand b{font-size:14px;letter-spacing:.2px}
.sd-brand small{display:block;font-size:10px;color:#aaa2c3;margin-top:2px}
.sd-x{
 width:34px;height:34px;border-radius:12px;
 border:1px solid #ffffff20;background:#ffffff0c;
 color:white;font-size:18px;cursor:pointer;
}
.sd-track{display:flex;align-items:center;gap:12px;margin:5px 0 15px}
.sd-cover{
 width:58px;height:58px;border-radius:17px;flex:none;
 display:grid;place-items:center;font-size:24px;
 background:linear-gradient(145deg,#514080,#201932);
 border:1px solid #ffffff20;
}
.sd-info{min-width:0;flex:1}
.sd-title{font-size:14px;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sd-artist{font-size:11px;color:#aaa2c3;margin-top:5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sd-status{font-size:10px;color:#b9a4ff;margin-top:5px}
.sd-progress{width:100%;accent-color:#a78bfa;cursor:pointer}
.sd-times{display:flex;justify-content:space-between;color:#9c94b5;font-size:10px;margin-top:3px;font-variant-numeric:tabular-nums}
.sd-controls{display:flex;align-items:center;justify-content:center;gap:24px;margin:14px 0}
.sd-control{
 border:0;background:transparent;color:#fff;
 font-size:19px;cursor:pointer;padding:7px;
}
.sd-play{
 width:49px;height:49px;border-radius:50%;
 background:linear-gradient(145deg,#c4a9ff,#8863ed);
 color:#171027;font-size:19px;font-weight:900;
 box-shadow:0 7px 24px #9369f655;
}
.sd-control:active{transform:scale(.88)}
.sd-bottom{display:flex;align-items:center;justify-content:space-between;gap:10px}
.sd-bottom button{
 border:1px solid #ffffff20;background:#ffffff0b;
 color:#ddd5f6;border-radius:12px;padding:9px 12px;
 font-size:11px;cursor:pointer;
}
.sd-volume{width:80px;accent-color:#a78bfa}
.sd-embed{margin-top:12px;overflow:hidden;border-radius:15px}
.sd-embed iframe{width:100%;height:152px;border:0;display:block}
.sd-note{font-size:10px;color:#9189a8;line-height:1.5;margin:12px 2px 0}
.sd-eq{display:flex;align-items:flex-end;gap:3px;height:19px}
.sd-eq i{width:3px;height:5px;border-radius:5px;background:#c4a9ff}
.sd-playing .sd-eq i{animation:sdwave .8s ease-in-out infinite alternate}
.sd-playing .sd-eq i:nth-child(2){animation-delay:.2s}
.sd-playing .sd-eq i:nth-child(3){animation-delay:.4s}
@keyframes sdwave{to{height:18px}}
body.editor-open #sdock .sd-fab{bottom:25px}
body.editor-open #sdock .sd-card{bottom:16px}
@media(min-width:900px){
 .sd-fab{right:110px;bottom:24px}
 .sd-card{right:110px;left:auto;bottom:90px}
}
@media(prefers-reduced-motion:reduce){
 #sdock *{animation:none!important;transition:none!important}
}
body.no-motion #sdock *{animation:none!important;transition:none!important}
`;

const style=document.createElement('style');
style.textContent=css;
document.head.append(style);

const root=document.createElement('div');
root.id='sdock';
root.innerHTML=`
<button class="sd-fab" aria-label="Buka ME Music">
 <span class="sd-fab-icon">♫</span>
</button>
<div class="sd-card" role="region" aria-label="ME Music Player">
 <div class="sd-head">
  <div class="sd-brand">
   <div class="sd-logo">ME</div>
   <div><b>ME Music</b><small>Your personal music space</small></div>
  </div>
  <button class="sd-x" aria-label="Tutup">×</button>
 </div>
 <div class="sd-track">
  <div class="sd-cover">♫</div>
  <div class="sd-info">
   <div class="sd-title">Belum ada lagu</div>
   <div class="sd-artist">Pilih musik dari library kamu</div>
   <div class="sd-status">READY TO PLAY</div>
  </div>
  <div class="sd-eq"><i></i><i></i><i></i></div>
 </div>
 <input class="sd-progress" type="range" min="0" max="1000" value="0">
 <div class="sd-times"><span class="sd-current">0:00</span><span class="sd-duration">0:00</span></div>
 <div class="sd-controls">
  <button class="sd-control" data-action="restart" aria-label="Mulai ulang">↺</button>
  <button class="sd-control sd-play" data-action="play" aria-label="Putar">▶</button>
  <button class="sd-control" data-action="next" aria-label="Berikutnya">≫</button>
 </div>
 <div class="sd-bottom">
  <button data-action="library">♫ Library</button>
  <label style="font-size:10px;color:#aaa2c3">VOL
   <input class="sd-volume" type="range" min="0" max="1" step=".01" value=".8">
  </label>
 </div>
 <div class="sd-embed" hidden></div>
 <p class="sd-note">ME Music · Local audio player. Musik lokal diputar langsung dari perangkat.</p>
</div>`;
document.body.append(root);

const $=s=>root.querySelector(s);
const audio=new Audio();
audio.preload='metadata';
audio.volume=.8;

let currentURL=null;
let spotifyFrame=null;
let playing=false;
let queue=[];
let queueIndex=-1;

const time=n=>{
 if(!Number.isFinite(n))return '0:00';
 return Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0');
};

function open(v=true){
 root.classList.toggle('sd-open',v);
 try{localStorage.setItem('me_dock_open',v?'1':'0')}catch{}
}
function setPlaying(v){
 playing=v;
 root.classList.toggle('sd-playing',v);
 $('[data-action="play"]').textContent=v?'Ⅱ':'▶';
}
function setTrack(name,artist='Local audio'){
 $('.sd-title').textContent=name||'Unknown track';
 $('.sd-artist').textContent=artist;
 $('.sd-status').textContent='NOW PLAYING';
 $('.sd-cover').textContent='♫';
}
function update(){
 const duration=audio.duration||0;
 const current=audio.currentTime||0;
 $('.sd-progress').value=duration?current/duration*1000:0;
 $('.sd-current').textContent=time(current);
 $('.sd-duration').textContent=time(duration);
}
function showNote(message){
 $('.sd-note').textContent=message;
}
function clearSpotify(){
 spotifyFrame=null;
 $('.sd-embed').hidden=true;
 $('.sd-embed').innerHTML='';
}

function playBlob(blob,name,artist){
 if(!blob)return false;
 try{
  audio.pause();
  if(currentURL)URL.revokeObjectURL(currentURL);
  clearSpotify();
  currentURL=URL.createObjectURL(blob);
  audio.src=currentURL;
  setTrack(name||'Local audio',artist||'Imported music');
  update();
  open(true);
  audio.play().then(()=>setPlaying(true)).catch(()=>{
   setPlaying(false);
   showNote('Tekan tombol Play untuk mulai memutar musik.');
  });
  return true;
 }catch(e){
  showNote('Gagal membuka file audio.');
  return false;
 }
}

function playNext(){
 if(!queue.length)return;
 queueIndex=(queueIndex+1)%queue.length;
 const item=queue[queueIndex];
 if(item&&item.blob)playBlob(item.blob,item.name);
}

function load(url,autoplay=true){
 const match=String(url||'').match(
  /open\.spotify\.com\/(?:intl-[a-z]+\/)?(track|album|playlist|artist|episode)\/([A-Za-z0-9]+)/
 );
 if(!match){
  showNote('Link Spotify tidak valid.');
  return false;
 }
 audio.pause();
 setPlaying(false);
 if(currentURL){URL.revokeObjectURL(currentURL);currentURL=null}
 const embed=document.createElement('iframe');
 embed.src='https://open.spotify.com/embed/'+match[1]+'/'+match[2];
 embed.allow='autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
 embed.loading='lazy';
 $('.sd-embed').innerHTML='';
 $('.sd-embed').append(embed);
 $('.sd-embed').hidden=false;
 setTrack('Spotify content','Diputar melalui Spotify Embed');
 $('.sd-status').textContent='SPOTIFY';
 showNote('Konten Spotify diputar melalui pemutar resmi Spotify.');
 open(true);
 return true;
}

audio.addEventListener('play',()=>setPlaying(true));
audio.addEventListener('pause',()=>setPlaying(false));
audio.addEventListener('timeupdate',update);
audio.addEventListener('loadedmetadata',update);
audio.addEventListener('ended',()=>{
 setPlaying(false);
 if(queue.length)playNext();
});
audio.addEventListener('error',()=>{
 setPlaying(false);
 showNote('File audio tidak dapat diputar.');
});

$('[data-action="play"]').onclick=()=>{
 if(!audio.src)return showNote('Pilih lagu dari Library terlebih dahulu.');
 if(audio.paused)audio.play().catch(()=>showNote('Tidak dapat memutar audio.'));
 else audio.pause();
};
$('[data-action="restart"]').onclick=()=>{
 if(audio.src){audio.currentTime=0;audio.play().catch(()=>{});}
};
$('[data-action="next"]').onclick=playNext;

$('.sd-progress').oninput=e=>{
 if(audio.duration)audio.currentTime=(Number(e.target.value)/1000)*audio.duration;
};
$('.sd-volume').oninput=e=>audio.volume=Number(e.target.value);

$('[data-action="library"]').onclick=()=>{
 open(false);
 const target=document.querySelector('#spotify')||document.querySelector('#library');
 if(target){
  if(typeof window.navigate==='function')window.navigate('spotify');
  else target.scrollIntoView({behavior:'smooth'});
 }
};

$('.sd-fab').onclick=()=>open(true);
$('.sd-x').onclick=()=>open(false);

document.addEventListener('keydown',e=>{
 if(e.key==='Escape')open(false);
});

window.MEMusic={
 playBlob,
 load,
 show:()=>open(true),
 hide:()=>open(false),
 isPlaying:()=>playing,
 pause:()=>audio.pause(),
 resume:()=>audio.play(),
 setQueue(items){
  queue=Array.isArray(items)?items:[];
  queueIndex=-1;
 },
 getAudio:()=>audio
};

// Compatibility for existing Motion Effect code.
window.SpotifyDock=window.MEMusic;

})();
