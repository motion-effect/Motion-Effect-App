(()=>{
const nav=document.querySelector('.nav');if(!nav)return;
const pill=document.createElement('span');pill.className='nav-pill';pill.setAttribute('aria-hidden','true');nav.prepend(pill);
let raf=0;
const place=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
 const b=nav.querySelector('button.active');
 if(!b||innerWidth>=900){pill.style.opacity=0;return}
 const n=nav.getBoundingClientRect(),r=b.getBoundingClientRect();
 pill.style.opacity=1;pill.style.width=r.width+'px';pill.style.height=r.height+'px';
 pill.style.transform='translate3d('+(r.left-n.left)+'px,'+(r.top-n.top)+'px,0)';
 if(!pill.classList.contains('ready'))requestAnimationFrame(()=>pill.classList.add('ready'))})};
new MutationObserver(place).observe(nav,{attributes:true,subtree:true,attributeFilter:['class']});
addEventListener('resize',place);addEventListener('load',()=>setTimeout(place,80));
if(window.ResizeObserver)new ResizeObserver(place).observe(nav);
place();
})();
