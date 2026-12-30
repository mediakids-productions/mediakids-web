import {mkSky,mkDrift} from './snow.js';
import {mkFlight} from './flight.js';

(()=>{
'use strict';
const q=s=>document.querySelector(s), media=matchMedia('(prefers-reduced-motion: reduce)');
const root='/assets/winter-2027/', all=[], drifts=new Map(), home=q('#hero-focus-title');
const widget=document.createElement('div');
widget.className='mk-widget';const thai=navigator.language.startsWith('th');
widget.lang=thai?'th':'en';
widget.innerHTML='<button type="button">เล่นซานต้าซ้ำ</button><button type="button">หยุดหิมะ</button><button type="button">ดูเว็บเดิม</button>';
if(!thai)widget.innerHTML='<button type="button">Replay Santa</button><button type="button">Pause snow</button><button type="button">Classic view</button>';
document.body.append(widget);
const [play,freeze,mode]=widget.children;
const fold=document.createElement('button');
fold.type='button';fold.className='mk-fold';fold.textContent='❄';
function panel(open){
 widget.classList.toggle('expanded',open);
 fold.setAttribute('aria-expanded',String(open));
 fold.setAttribute('aria-label',thai?(open?'ปิดเมนูหิมะ':'เปิดเมนูหิมะ'):(open?'Close snow menu':'Open snow menu'));
 fold.textContent=open?'×':'❄'
}
widget.append(fold);panel(false);
fold.onclick=()=>panel(!widget.classList.contains('expanded'));
document.addEventListener('pointerdown',e=>{if(!widget.contains(e.target)&&widget.classList.contains('expanded'))panel(false)},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')panel(false)});
widget.addEventListener('click',e=>{if(e.target!==fold)panel(false)});
let enabled=false,paused=media.matches,frame=0,fly=-1,prior=0,clock=0,W,H,D,band,headerH=88,fall,flight,cap,pine,greet,ice,active=[],motionDirty=true;
const sky=mkSky();
const compact=matchMedia('(max-width:780px),(pointer:coarse)');
// Bind each patch to the glyph's baseline so the original hover transform carries it.
const titleSnow=[];
function clearTitle(){
 for(const patch of titleSnow)patch.anchor.remove();
 titleSnow.length=0
}
function frostTitle(){
 clearTitle();
 if(!enabled||!home)return;
 const chars=[...home.querySelectorAll('.focus-char')];
 if(!chars.length)return;
 const style=getComputedStyle(chars[0]),em=parseFloat(style.fontSize);
 // Trace the highest ink in each column. Only horizontal and gently sloping
 // shoulders can carry powder; don't span openings between the stems of Y, u or H.
 const density=3,pad=Math.ceil(em*.2),baseline=Math.ceil(em*1.12);
 const mask=document.createElement('canvas');
 mask.width=Math.ceil(em*1.75)*density;mask.height=(baseline+2)*density;
 const ctx=mask.getContext('2d',{willReadFrequently:true});
 ctx.scale(density,density);ctx.font='800 '+em+'px '+style.fontFamily;
 const profiles=new Map();
 function trace(ch){
  if(profiles.has(ch))return profiles.get(ch);
  ctx.clearRect(0,0,mask.width,mask.height);
  ctx.fillText(ch,pad,baseline);
  const {data}=ctx.getImageData(0,0,mask.width,mask.height);
  const roof=new Float32Array(mask.width).fill(Infinity);
  let peak=Infinity;
  for(let i=0;i<mask.width;i++){
   for(let j=0;j<mask.height;j++){
    if(data[4*(j*mask.width+i)+3]<120)continue;
    roof[i]=j/density-baseline;peak=Math.min(peak,roof[i]);break
   }
  }
  const runs=[];
  for(let i=0;i<roof.length;){
   if(!isFinite(roof[i])||roof[i]>peak+em*.084){i++;continue}
   const a=i++;
   while(i<roof.length&&roof[i]<=peak+em*.084&&Math.abs(roof[i]-roof[i-1])<1.25)i++;
   if(i-a<em*.06*density)continue;
   const b=i-1;
   const sample=k=>roof[Math.max(a,Math.min(b,k))];
   const edge=k=>(sample(k-2)+2*sample(k-1)+3*sample(k)+2*sample(k+1)+sample(k+2))/9;
   runs.push({a,b,edge})
  }
  profiles.set(ch,runs);return runs
 }
 chars.forEach((span,index)=>{
  const ch=span.textContent.trim();
  if(!ch||ch==='i'||ch==='!')return;
  const anchor=document.createElement('span');
  anchor.className='mk-anchor';anchor.setAttribute('aria-hidden','true');
  const capital=/[A-Z]/.test(ch);
  for(const {a,b,edge} of trace(ch)){
   const phase=index*2.41+a*.027;
   const length=(b-a+1)/density;
   const over=Math.min(1.2,em*.018);
   const w=2*Math.max(2,Math.round((length+2*over)/2));
   const x=(a+b+1)/2/density-pad-w/2;
   const h=Math.min(w*.43,em*(capital?.109:.087)*(.96+.21*Math.sin(phase)));
   const seat=Math.min(1.25,em*.017);
   const y=edge(Math.round((a+b)/2))+seat;
   const profile=Array.from({length:w/2+1},(_,i)=>edge(Math.round((x+pad+2*i)*density))+seat-y);
   const e=document.createElement('canvas');
   size(e,w+130,184);place(e,x-64,y-100);
   anchor.append(e);
   const patch={anchor,e,s:mkDrift(w,h,phase,false,profile)};
   titleSnow.push(patch);drawDrift(patch)
  }
  if(anchor.firstChild)span.prepend(anchor)
 })
}

document.fonts.ready.then(frostTitle);
document.fonts.addEventListener('loadingdone',frostTitle);
let quiet=[],targets=[],scan=true;
const frames='#hero-slideshow,.stats-frame,.blog-card-media,.blog-hero-image,.job-card,.glass-card,.program-card,.gallery-card,.semester-card,.article-image,.journey-step-image-wrap,.feature-photo,.preview-photo,.moments-preview-photo,.sticky-image-container';
function scanImages(){
 const found=new Set(document.querySelectorAll(frames));
 for(const img of document.querySelectorAll('main img,article img,figure img')){
  if(img.closest(frames+',nav,footer,form,dialog,[role=dialog],[aria-hidden="true"],.hidden,.sr-only'))continue;
  const parent=img.parentElement;
  found.add(getComputedStyle(parent).overflow==='hidden' && parent.childElementCount<5 ? parent : img);
 }
 targets=Array.from(found);scan=false
}
const narrow=()=>innerWidth<780;
function el(tag,cls){
 const e=document.createElement(tag);e.className='mk-'+cls;e.setAttribute('aria-hidden','true');document.body.append(e);all.push(e);return e
}
function canvas(cls,w,h){
 const e=el('canvas',cls);size(e,w,h);return e
}
function size(e,w,h){
 e.width=Math.ceil(w*D);e.height=Math.ceil(h*D);
 e.style.width=w+'px';e.style.height=h+'px';e.getContext('2d').setTransform(D,0,0,D,0,0)
}
function place(e,x,y){
 e.style.left=x+'px';e.style.top=y+'px'
}
function drawDrift(d){
 const c=d.e.getContext('2d');c.clearRect(0,0,d.s.W+130,184);c.save();c.translate(64,100);d.s.draw(c);c.restore()
}
// The browser scrolls this layer with the document. No fixed-to-page coordinate
// corrections during momentum scrolling. The floor alone belongs to the viewport.
let layer,skyHeight,quietPage=[],settleResize;
const seeds=new WeakMap();
let serial=1;
function ridge(key,x,y,w,h,host=layer){
 w=Math.floor(w);
 if(w<30)return;
 const full=key==='bottom';
 let d=drifts.get(key);
 if(!d||d.s.W!==w||d.s.H!==h){
  if(d)d.e.remove();
  const id=typeof key==='string'?host:key;
  if(!seeds.has(id))seeds.set(id,serial++);
  const seed=full?0:seeds.get(id)*.87;
  const e=document.createElement('canvas');
  e.className=full?'mk-drift mk-floor':'mk-drift mk-bank';
  e.setAttribute('aria-hidden','true');
  size(e,w+130,184);
  d={s:mkDrift(w,h,seed,full),e};
  drifts.set(key,d);drawDrift(d)
 }
 if(!full)place(d.e,x-64,y-100);
 if(d.e.parentNode!==host)host.append(d.e);
 active.push(d)
}
function layout(){
 motionDirty=false;
 const logo=q('#logo-image'),bar=q('#main-header'),hero=q('#hero-slideshow');
 const origin=layer.getBoundingClientRect();
 const relative=r=>({left:r.left-origin.left,top:r.top-origin.top,right:r.right-origin.left,bottom:r.bottom-origin.top,width:r.width,height:r.height});
 headerH=bar?Math.max(0,bar.getBoundingClientRect().bottom):0;
 if(scan)scanImages();
 // Read all boxes before writing. Keep hit-testing separate from placement.
 const cards=q('#login-form,#status-search-form')?[]:targets.map(card=>{
  const box=relative(card.getBoundingClientRect());
  if(box.width<125||box.height<72||box.width>W*.985)return;
  if(card.matches('img')&&(!card.complete||!card.naturalWidth||card.naturalWidth<130))return;
  const host=card.matches('.stats-frame,.journey-step-image-wrap,.sticky-image-container')?card:card.closest('.program-slide');
  const base=host?relative(host.getBoundingClientRect()):null;
  return {card,box,host,base}
 }).filter(Boolean);
 quietPage=[];
 for(const e of document.querySelectorAll('main h1, #home p, #home a, .mk-greeting, .stats-row, form, .article-body p, main h2, main button, .blog-card-body')){
  const r=relative(e.getBoundingClientRect());
  if(r.height)quietPage.push({...r,opacity:e.matches('a,button,form')?0:.17})
 }
 const rHero=hero&&relative(hero.getBoundingClientRect());
 const twigWidth=hero?Math.min(226,rHero.width*.37):(narrow()?80:139);
 const twigX=hero?Math.min(W-twigWidth+3,rHero.right-twigWidth+15):W-twigWidth+2;
 const twigY=hero?rHero.top-twigWidth*.19:88;
 const reserve={left:twigX-11,right:twigX+twigWidth+11,top:twigY-10,bottom:twigY+twigWidth*.5+10,opacity:0};
 quietPage.push(reserve);
 cap.hidden=!logo;
 if(logo&&cap.parentElement!==logo.parentElement)logo.parentElement.append(cap);
 pine.style.width=twigWidth+'px';place(pine,twigX,twigY);
 active=[];
 ridge('bottom',0,0,W,narrow()?25:40,document.body);
 const used=[];
 for(const {card,box:r,host,base} of cards){
  if(!host&&(r.right<0||r.left>W))continue;
  if(used.some(b=>Math.abs(b.top-r.top)<10&&Math.min(b.right,r.right)-Math.max(b.left,r.left)>60))continue;
  used.push(r);
  const big=card===hero,stats=card.matches('.stats-frame');
  const inset=stats?Math.min(48,r.width*.07):4;
  const margin=r.top+42>=reserve.top&&r.top-50<=reserve.bottom&&r.right>=reserve.left
    ? Math.max(0,r.right-reserve.left+5):0;
  const x=r.left+inset-(base?.left||0)-(stats?1:0),y=r.top+1-(base?.top||0)-(stats?1:0);
  if(stats&&r.width>600&&!margin){
   ridge('leftstat',x,y,Math.min(250,r.width*.31),23,host);
   const right=Math.min(235,r.width*.27);
   ridge('rightstat',x+r.width-2*inset-right,y,right,23,host)
  }else{
   ridge(card,x,y,r.width-inset-(margin||inset),big?(narrow()?31:46):(narrow()?21:27),host||layer)
  }
 }
 for(const [key,d] of drifts)if(!active.includes(d)){d.e.remove();drifts.delete(key)}
}
function resize(){
 const width=document.documentElement.clientWidth;
 const changed=width!==W||!skyHeight;
 W=width;H=innerHeight;D=Math.min(1.5,devicePixelRatio||1);
 band=home?(narrow()?83:110):narrow()?57:80;
 if(changed){
  size(flight,W,band);place(fall,0,0);
  skyHeight=0
 }
 // Browser chrome may resize the visual viewport on every swipe. Give
 // flakes headroom instead of redistributing them on each resize event.
 if(!skyHeight||H>skyHeight||H<skyHeight*.55){
  skyHeight=H+(narrow()?155:80);
  size(fall,W,skyHeight)
 }
 if(changed){layout();flakes()}
}
function flakes(){
 const c=fall.getContext('2d');c.clearRect(0,0,W,skyHeight);
 const y=scrollY;
 quiet.length=0;
 for(const r of quietPage)if(r.bottom>y+headerH-18&&r.top<y+H+18)
  quiet.push({left:r.left,right:r.right,top:r.top-y,bottom:r.bottom-y,opacity:r.opacity});
 sky(c,W,skyHeight,headerH,clock,quiet)
}

let lastSnow=0;
function wake(){if(enabled&&!frame&&!document.hidden)frame=requestAnimationFrame(loop)}
function loop(now){
 frame=0;if(!enabled)return;
 const dt=prior?Math.min(.055,(now-prior)/1000):0;prior=now;
 if(motionDirty){layout();if(paused)flakes()}
 if(!paused){
  clock+=dt;
  if(now-lastSnow>=1000/60-1){flakes();lastSnow=now}
  if(!compact.matches){
   pine.style.transform='rotate('+Math.sin(clock*1.44)*1.75+'deg)';
   cap.style.transform='rotate('+(-19+1.5*Math.sin(clock*2.9))+'deg) scaleX(-1)'
  }
 }
 let anim=false;
 for(const d of active)if(d.s.active){d.s.step(dt);drawDrift(d);anim=true}
 for(const d of titleSnow)if(d.s.active){d.s.step(dt);drawDrift(d);anim=true}
 if(fly>=0){
  const c=flight.getContext('2d');c.clearRect(0,0,W,band);
  const time=(now-fly)/1000;
  place(flight,0,headerH-Math.min(150,scrollY));
  if(scrollY>band*1.2||(time>.23&&!mkFlight(c,time,W,band)))fly=-1
 }
 if(!paused||fly>=0||anim||motionDirty)wake()
}
function replay(){
 if(!enabled)return;
 if(scrollY>8)window.scrollTo({top:0,behavior:'instant'});
 fly=performance.now()+140;motionDirty=true;wake()
}
function remember(key,value){try{sessionStorage.setItem('mk.winter2027.'+key,value)}catch{}}
function read(key){try{return sessionStorage.getItem('mk.winter2027.'+key)}catch{return null}}
function toggle(value){
 enabled=value;remember('theme',value?'on':'off');
 document.body.classList.toggle('mk-winter',enabled);
 mode.textContent=thai?(value?'ดูเว็บเดิม':'เปิดธีมปีใหม่'):(value?'Classic view':'Winter view');
 freeze.hidden=play.hidden=!enabled;
 if(!value){
  clearTitle();
  clearTimeout(settleResize);skyHeight=0;
  for(const d of drifts.values())d.e.remove();
  cancelAnimationFrame(frame);frame=0;fly=-1;
  for(const e of all)e.remove();all.length=0;active=[];drifts.clear();greet?.remove();return
 }
 D=1;layer=el('div','sheet');ice=el('div','ice');fall=canvas('fall',1,1);flight=canvas('flight',1,1);
 cap=el('img','cap');cap.src=root+'hat.webp';cap.alt='';
 pine=el('img','sprig');pine.src=root+'pine.webp';pine.alt='';layer.append(pine);
 if(home){
  greet=document.createElement('div');greet.className='mk-greeting';
  greet.innerHTML='<b aria-hidden="true">❄</b> Merry Christmas &amp; Happy New Year 2027';
  home.before(greet)
 }
 resize();frostTitle();freeze.textContent=thai?(paused?'เปิดหิมะ':'หยุดหิมะ'):(paused?'Resume snow':'Pause snow');wake();
 if(!paused&&!read('seen')&&!q('#login-form,#status-search-form')&&scrollY<8){
  remember('seen','yes');fly=performance.now()+480
 }
}
let previous,contact;
function brush(e){
 if(!enabled||!(e.target instanceof Element)||e.target.closest('input,textarea,select,.mk-widget,dialog,[role=dialog]'))return;
 const {clientX:x,clientY:y,timeStamp:t}=e;
 if(e.pointerType==='touch'){
  if(!e.isPrimary){contact=null;return}
  if(e.type==='pointerdown'){
   contact={x,y,id:e.pointerId};previous={x,y,t,id:e.pointerId};return
  }
  if(!contact||contact.id!==e.pointerId)return;
  if(!contact.swipe){
   const dx=Math.abs(x-contact.x),dy=Math.abs(y-contact.y);
   if(Math.max(dx,dy)<7)return;
   if(dx<=dy){contact=null;return}
   contact.swipe=true
  }
 }
 const prev=previous&&t-previous.t<140&&previous.id===e.pointerId?previous:{x,y};
 previous={x,y,t,id:e.pointerId};
 const ms=Math.max(8,t-prev.t||16);
 const speed=Math.min(1,Math.hypot(x-prev.x,y-prev.y)/ms/1.25);
 const n=Math.max(1,Math.min(42,Math.ceil(Math.hypot(x-prev.x,y-prev.y)/8)));
 if(titleSnow.length){
  const box=home.getBoundingClientRect();
  if(Math.max(prev.y,y)>box.top-32&&Math.min(prev.y,y)<box.bottom+12&&Math.min(x,prev.x)<box.right+32){
   const radius=e.pointerType==='touch'?23:18;
   for(const d of titleSnow){
    const rect=d.e.getBoundingClientRect(),scale=rect.height/184;
    if(!scale)continue;
    const left=rect.left+64*scale,base=rect.top+100*scale;
    if(Math.max(prev.x,x)<left-radius||Math.min(prev.x,x)>left+d.s.W*scale+radius)continue;
    for(let i=1;i<=n;i++)d.s.wipe((prev.x+(x-prev.x)*i/n-left)/scale,(prev.y+(y-prev.y)*i/n-base)/scale,radius,Math.sign(x-prev.x),speed,!paused)
   }
  }
 }
 for(const d of active){
  const rect=d.e.getBoundingClientRect(),left=rect.left+64,base=rect.top+100;
  if(Math.min(prev.y,y)>base+54||Math.max(prev.y,y)<base-d.s.H-40)continue;
  for(let i=1;i<=n;i++)d.s.wipe(prev.x+(x-prev.x)*i/n-left,prev.y+(y-prev.y)*i/n-base,e.pointerType==='touch'?34:40,Math.sign(x-prev.x),speed,!paused);
 }
 wake()
}
function invalidate(){if(enabled){motionDirty=true;wake()}}
addEventListener('resize',()=>{
 if(!enabled)return;
 const oldWidth=W;resize();
 if(oldWidth!==W)frostTitle();
 clearTimeout(settleResize);
 settleResize=setTimeout(invalidate,160);
 wake()
});
addEventListener('load',invalidate);
document.addEventListener('visibilitychange',()=>{prior=0;wake()});
window.addEventListener('pointermove',brush,{passive:true,capture:true});
window.addEventListener('pointerdown',brush,{passive:true,capture:true});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
 if(contact?.id===e.pointerId){contact=null;previous=null}
},{passive:true,capture:true});
document.addEventListener('click',invalidate,{passive:true});
document.fonts.ready.then(invalidate);
media.addEventListener('change',()=>{paused=media.matches;freeze.textContent=thai?(paused?'เปิดหิมะ':'หยุดหิมะ'):(paused?'Resume snow':'Pause snow');if(paused){fly=-1;flight?.getContext('2d').clearRect(0,0,W,band)}wake()});
play.onclick=replay;
freeze.onclick=()=>{paused=!paused;remember('pause',paused?'yes':'no');freeze.textContent=thai?(paused?'เปิดหิมะ':'หยุดหิมะ'):(paused?'Resume snow':'Pause snow');if(paused){fly=-1;flight.getContext('2d').clearRect(0,0,W,band)}wake()};
mode.onclick=()=>toggle(!enabled);
paused=media.matches||read('pause')==='yes';
toggle(read('theme')!=='off');
const main=q('main')||q('article');
if(main){
 new MutationObserver(records=>{
  for(const record of records){
   const external=node=>node.nodeType===1&&!node.matches('.mk-drift,.mk-anchor,.mk-greeting');
   if([...record.addedNodes,...record.removedNodes].some(external)){
    scan=true;invalidate();break
   }
  }
 }).observe(main,{childList:true,subtree:true});
 new ResizeObserver(invalidate).observe(main);
 main.addEventListener('load',invalidate,true);
 main.addEventListener('transitionend',e=>{
  if(e.propertyName==='transform'&&e.target.matches('[data-aos],.journey-step-row'))invalidate()
 },true);
 main.addEventListener('animationend',e=>{if(e.target.id==='hero-slideshow')invalidate()},true);
}
window.addEventListener('dragstart',e=>{
 if(enabled&&active.some(d=>{
  const r=d.e.getBoundingClientRect();
  return e.clientX>=r.left+64&&e.clientX<=r.left+64+d.s.W&&Math.abs(e.clientY-r.top-100)<46
 }))e.preventDefault()
},true);
})();
