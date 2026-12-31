const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog')
const per=7, duration=2700, reduce=matchMedia('(prefers-reduced-motion:reduce)')
const pad=n=>String(n).padStart(2,'0'),thumb=a=>'data:image/jpeg;base64,'+a.thumb
const shapes={
 play:'<path fill="currentColor" stroke="none" d="M6 3L21 12 6 21Z"/>',
 pause:'<path stroke-width="3" d="M8 5v14m8-14v14"/>',
 prev:'<path d="M21 12H3m7-7-7 7 7 7"/>',
 next:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 grid:'<path stroke="none" fill="currentColor" d="M2 2h8v8H2zm12 0h8v8h-8zM2 14h8v8H2zm12 0h8v8h-8z"/>',
 again:'<path d="M4 10a8 8 0 1 1 2 8M4 4v6h6"/>'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+shapes[k]+'</svg>'
const button=(label,action,html,cls='')=>{
 const el=document.createElement('button')
 el.ariaLabel=label;el.onclick=action;el.innerHTML=html;el.className=cls
 return el
}
let key,all,mode='intro',before='intro',idx=0,playing=true,frame,elapsed=0,last=0,active,ready=false,cycle,progress
const cache=new Map()
async function read(name){
 const r=await fetch(name+'.bin?v=12e2b5d')
 if(!r.ok)throw Error('load')
 const bytes=new Uint8Array(await r.arrayBuffer())
 return crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12))
}
function media(a){
 if(!cache.has(a.id))cache.set(a.id,read(a.id).then(data=>URL.createObjectURL(new Blob([data],{type:a.v?'video/mp4':'image/jpeg'}))).catch(e=>{cache.delete(a.id);throw e}))
 return cache.get(a.id)
}
const label=a=>(a.v?'영상 ':'사진 ')+pad(a.id)
const preview=a=>'<img alt="" src="'+thumb(a)+'">'+(a.v?icon('play'):'')
function reset(view){
 clearInterval(cycle);cancelAnimationFrame(frame)
 if(active?.tagName==='VIDEO')active.pause()
 active=null;mode=view;main.replaceChildren();main.onpointermove=null;main.onpointerleave=null
 $('footer').hidden=$('#pages').hidden=view!=='show'
 $('#home span').hidden=view==='intro'
 $('#gallery').ariaLabel=view==='wall'?'목록 닫기':'전체 보기'
 $('#gallery').innerHTML=view==='wall'?icon('close'):all.length+icon('grid')
}
const narrow=matchMedia('(max-aspect-ratio: 4/5)')
function intro(){
 reset('intro')
 main.innerHTML='<div class="field"></div><div class="center"><h1><span>우리가족의</span> 2026</h1></div>'
 $('.center').append(button('앨범 재생',()=>{playing=true;show(0)},icon('play'),'circle'))
 const field=$('.field')
 // Center coordinates, width and aspect ratio of each independent print.
 const layout=narrow.matches?
 [[8,15,21,.82],[32,11,20,1.24],[56,15,21,.9],[83,14,22,1.35],
 [3,30,20,1.2],[26,28,23,.99],[51,31,18,1.15],[78,30,27,1.35],
 [8,46,20,.88],[94,46,22,.84],[3,60,20,1.25],[88,61,23,1.35],
 [17,74,26,1.18],[45,72,20,.93],[72,76,24,1.18],[96,77,17,.86],
 [3,93,24,1.1],[31,91,22,1.2],[58,94,24,1.2],[85,92,20,1.12]]:
 [[6,23,11,1.32],[18,10,10,1.18],[31,17,12,1.36],[44,8,9,1.2],[56,14,10,.98],[69,10,11,1.35],[82,18,11,1.15],[96,26,12,1.32],
 [3,45,10,1.2],[16,35,12,.95],[30,41,11,1.25],[70,37,11,1.21],[84,43,12,1.08],[97,51,9,.91],
 [5,69,11,.95],[19,61,10,1.18],[32,66,12,1.34],[68,63,11,.96],[81,68,10,1.23],[94,77,12,1.32],
 [16,87,11,1.12],[30,92,10,1.08],[45,84,12,1.25],[57,93,8,1.1],[71,89,12,1.4],[85,95,9,1.06]]
 const photos=all.map((a,i)=>a.v?-1:i).filter(i=>i>=0)
 const ids=layout.map((_,i)=>photos[Math.floor(i*photos.length/layout.length)])
 const cover=photos.find(i=>all[i].cover)
 if(cover!==undefined){const j=ids.indexOf(cover);if(j!==-1)ids[j]=ids[1];ids[1]=cover}
 const slots=layout.map(([l,t,w,r],i)=>{
  const el=document.createElement('div')
  el.className='float'
  el.style.cssText='--left:'+l+'%;--top:'+t+'%;--w:min('+w+'vw,'+(w*1.73)+'svh);--ratio:'+r+';--z:'+(13+i*11%35)+';--time:'+(4+i%5*.65)+'s;--offset:-'+i*.8+'s;--delay:'+(i*7%layout.length)*.055+'s'
  const b=button('',()=>{playing=true;show(+b.dataset.index)},'')
  el.append(b);field.append(el)
  put(b,ids[i]);return b
 })
 function put(b,n){
  b.dataset.index=n;b.ariaLabel=label(all[n]);b.innerHTML='<img alt="" src="'+thumb(all[n])+'">'
 }
 if(reduce.matches)return
 let slot=0,n=0
 cycle=setInterval(()=>{
  const b=slots[slot++%slots.length]
  if(document.hidden||b.matches(':hover,:focus'))return
  while(slots.some(el=>+el.dataset.index===n)||all[n].v)n=(n+1)%all.length
  const img=b.firstChild
  const next=n;n=(n+1)%all.length
  const anim=img.animate([{opacity:.9},{opacity:0,transform:'translateY(-18px) scale(.94)'}],{duration:400,fill:'forwards'})
  anim.onfinish=()=>{
   if(!b.isConnected)return
   put(b,next)
   b.firstChild.animate([{opacity:0,transform:'translateY(24px) scale(.92)'},{opacity:.88,transform:'none'}],{duration:680,easing:'ease-out'})
  }
 },1100)
 function move(x,y){field.style.setProperty('--px',x);field.style.setProperty('--py',y)}
 main.onpointermove=e=>move(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5)
 main.onpointerleave=()=>move(0,0)
}
narrow.onchange=()=>{if(all&&mode==='intro')intro()}
function wall(){
 if(mode==='wall'){
  if(before==='show')show(idx)
  else if(before==='end')end()
  else intro()
  return
 }
 before=mode;reset('wall')
 const grid=document.createElement('div');grid.className='wall'
 all.forEach((a,i)=>{
  const b=button(label(a),()=>{playing=true;show(i)},preview(a),'cell')
  b.style.animationDelay=Math.min(i*12,450)+'ms';grid.append(b)
 })
 main.append(grid)
}
function end(){
 reset('end')
 const a=all.find(a=>a.cover)||all.at(-1)
 main.innerHTML='<div class="closing"><img alt="우리 가족" src="'+thumb(a)+'"><p>우리 가족, 2026년 한 해 정말 수고 많았어요.<br>내년에도 우리 넷, 자주 웃고 건강해요.</p></div>'
 const el=$('.closing img')
 media(a).then(u=>el.src=u).catch(()=>{})
 $('.closing').append(button('처음부터 다시 보기',intro,icon('again')))
}
function show(i){
 if(i<0)return intro()
 if(i>=all.length)return end()
 const dir=i>=idx?1:-1
 reset('show')
 idx=i;elapsed=0;ready=false
 const a=all[i],page=Math.floor(i/per),start=page*per
 const strip=$('#strip')
 strip.replaceChildren()
 Array.from($('#pages').children).forEach((b,j)=>b.setAttribute('aria-current',j===page))
 all.slice(start,start+per).forEach((item,j)=>{
  const b=button(label(item),()=>show(start+j),preview(item))
  if(start+j===idx){b.setAttribute('aria-current','true');progress=document.createElement('i');b.append(progress)}
  strip.append(b)
 })
 const nav=$('#pages');nav.scrollLeft=nav.children[page].offsetLeft-nav.clientWidth/2+18
 const stage=document.createElement('section')
 stage.className='stage';stage.style.setProperty('--dir',dir*6+'vw');stage.style.setProperty('--angle',dir*8+'deg')
 for(const d of [-1,1]){
  const other=all[i+d]
  if(other)stage.append(button(d<0?'이전 장면':'다음 장면',()=>show(i+d),'<img alt="" src="'+thumb(other)+'">','edge '+(d<0?'prev':'after')))
 }
 const hero=button(label(a)+' 확대',zoom,'','hero')
 const el=document.createElement(a.v?'video':'img')
 if(a.v){el.muted=true;el.playsInline=true;el.poster=thumb(a)}
 else{el.alt=label(a);el.src=thumb(a)}
 hero.append(el);stage.append(hero);main.append(stage);active=el
 sync()
 media(a).then(u=>{
  if(el!==active)return
  if(a.v){
   el.oncanplay=()=>{if(active===el&&!ready){ready=true;sync()}}
   el.onended=()=>{if(active===el&&running())show(i+1)}
   el.onerror=()=>{if(active===el){ready=true;sync()}}
  }else{ready=true}
  el.src=u;sync()
 }).catch(()=>{if(el===active){ready=true;sync()}})
 if(all[i+1])media(all[i+1]).catch(()=>{})
}
function running(){return playing&&!document.hidden&&!dialog.open&&mode==='show'}
function sync(){
 cancelAnimationFrame(frame)
 if(mode!=='show')return
 $('#toggle').innerHTML=icon(playing?'pause':'play')
 $('#toggle').ariaLabel=playing?'일시 정지':'자동 재생'
 if(active?.tagName==='VIDEO'&&ready&&!active.error){
  if(running())active.play().catch(()=>{if(active?.paused&&running()){playing=false;sync()}})
  else active.pause()
 }
 if(running()&&ready){last=performance.now();frame=requestAnimationFrame(tick)}
}
function tick(now){
 if(!running())return
 elapsed+=now-last;last=now
 const video=active.tagName==='VIDEO'&&!active.error
 const fraction=video?active.currentTime/active.duration:elapsed/duration
 progress.style.transform='scaleX('+Math.min(1,fraction||0)+')'
 if(!video&&fraction>=1)return show(idx+1)
 frame=requestAnimationFrame(tick)
}
function zoom(){
 const el=active.cloneNode(true)
 if(all[idx].v){el.muted=true;el.controls=true;el.playsInline=true;el.currentTime=active.currentTime;el.autoplay=true}
 dialog.prepend(el);dialog.showModal();sync()
 const item=all[idx]
 media(item).then(u=>{if(el.src!==u)el.src=u}).catch(()=>{})
}
dialog.onclick=e=>{if(!e.target.closest('video'))dialog.close()}
dialog.onclose=()=>{dialog.firstElementChild.remove();sync()}
$('dialog button').innerHTML=icon('close')
$('#toggle').onclick=()=>{playing=!playing;sync()}
$('#home').onclick=intro;$('#gallery').onclick=wall
function step(d){
 if(!all||dialog.open||mode==='wall')return
 if(mode==='intro'){if(d>0){playing=true;show(0)}}
 else if(mode==='end'){if(d<0)show(all.length-1);else intro()}
 else show(idx+d)
}
for(const [name,d] of [['prev',-1],['next',1]]){
 $('#'+name).innerHTML=icon(name);$('#'+name).onclick=()=>step(d)
}
document.onvisibilitychange=sync
onkeydown=e=>{
 if(dialog.open||!all)return
 if(e.key==='ArrowRight')step(1)
 if(e.key==='ArrowLeft')step(-1)
 if(e.key==='Escape'){if(mode==='wall')wall();else intro()}
 if(e.code==='Space'&&mode==='show'&&e.target===document.body){e.preventDefault();$('#toggle').click()}
}
let x,y
main.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
main.ontouchend=e=>{const t=e.changedTouches[0],dx=x-t.clientX;if(Math.abs(dx)>Math.max(50,Math.abs(t.clientY-y)*1.5))step(Math.sign(dx))}
async function init(){
 try{
  const raw=atob(location.hash.slice(1).replaceAll('-','+').replaceAll('_','/'))
  key=await crypto.subtle.importKey('raw',Uint8Array.from(raw,c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt'])
  all=JSON.parse(new TextDecoder().decode(await read('index'))).flat()
  for(let i=0;i<all.length;i+=per){
   const n=i/per+1
   $('#pages').append(button(n+'페이지',()=>show(i),pad(n)))
  }
  $('header').hidden=false;intro()
 }catch{
  main.innerHTML='<div id="message"></div>'
  $('#message').textContent=location.hash?'연결 상태와 링크를 확인해 주세요.':'가족에게 받은 전체 링크로 열어 주세요.'
 }
}
init()
