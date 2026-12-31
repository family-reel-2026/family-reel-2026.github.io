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
 clearTimeout(previewTimer);clearInterval(cycle);cancelAnimationFrame(frame)
 if(active?.tagName==='VIDEO')active.pause()
 active=null;mode=view;main.replaceChildren();main.onpointermove=null;main.onpointerleave=null
 hero=source=null;main.dataset.mode=view
 $('footer').hidden=view!=='show'
 $('#home span').hidden=view==='intro'
 $('#gallery').ariaLabel=view==='wall'?'목록 닫기':'전체 보기'
 $('#gallery').innerHTML=view==='wall'?icon('close'):icon('grid')
}
let tiles=[],field,source,hero,resizeTimer,previewTimer
// Keep the collage mounted while moving between photographs.
function put(tile,n){
 tile.dataset.index=n
 tile.ariaLabel='배경 '+label(all[n])
 const img=new Image()
 img.alt=''
 img.src=thumb(all[n])
 tile.replaceChildren(img)
}
function makeField(){
 field=document.createElement('div')
 field.className='field'
 tiles=[]
 main.prepend(field)
 const ratio=innerWidth/innerHeight
 const cols=Math.min(12,Math.max(4,Math.round(Math.sqrt(50*ratio))))
 const rows=Math.max(4,Math.min(10,Math.round(50/cols)))
 const count=cols*rows
 const space=innerWidth<700?5:9
 const order=all.map((_,i)=>i*37%all.length)
 const first=order.indexOf(0)
 const featured=order.findIndex(i=>all[i].cover)
 const start=Math.floor(rows*.25)
 ;[order[start],order[first]]=[order[first],order[start]]
 ;[order[rows+1],order[featured]]=[order[featured],order[rows+1]]
 for(let c=0;c<cols;c++){
  const weights=Array.from({length:rows},(_,r)=>1+.26*Math.sin(c*4.6+r*2.5))
  const sum=weights.reduce((a,b)=>a+b,0)
  let y=-3
  for(let r=0;r<rows;r++){
   const i=tiles.length,h=weights[r]*106/sum
   const slot=document.createElement('div')
   slot.className='float'
   slot.style.cssText='left:calc('+(-1+c*102/cols)+'% + '+space/2+'px);top:calc('+y+'% + '+space/2+'px);width:calc('+102/cols+'% - '+space+'px);height:calc('+h+'% - '+space+'px);--z:'+(6+i%5*2)+';--time:'+(4+i%7*.52)+'s;--offset:-'+i*.74+'s;--delay:'+(i*17%count)*.014+'s'
   const b=button('',()=>{if(mode==='intro')playing=true;show(+b.dataset.index)},'')
   put(b,order[i])
   tiles.push(b);slot.append(b);field.append(slot)
   y+=h
  }
 }
 let k=0,n=0
 clearInterval(cycle)
 if(reduce.matches)return
 cycle=setInterval(()=>{
  if(document.hidden||mode!=='intro')return
  const tile=tiles[k++*13%tiles.length]
  if(tile.matches(':hover,:focus')||+tile.dataset.index===0)return
  while(tiles.some(b=>+b.dataset.index===n)||all[n].v)n=(n+1)%all.length
  const next=n;n=(n+1)%all.length
  const fade=tile.firstChild.animate([{opacity:1},{opacity:0,transform:'translateY(-12px)'}],{duration:300})
  fade.onfinish=()=>{
   if(!tile.isConnected||mode!=='intro')return
   put(tile,next)
   tile.firstChild.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1}],{duration:530})
  }
 },800)
 function move(x,y){field.style.setProperty('--px',x);field.style.setProperty('--py',y)}
 main.onpointermove=e=>move(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5)
 main.onpointerleave=()=>move(0,0)
}
function intro(){
 reset('intro')
 makeField()
 const center=document.createElement('div')
 center.className='center'
 center.innerHTML='<h1><span>우리가족의</span> 2026</h1>'
 center.append(button('앨범 재생',()=>{playing=true;show(0)},icon('play'),'circle'))
 main.append(center)
}
function findTile(i){
 let tile=tiles.find(b=>+b.dataset.index===i)
 if(tile)return tile
 // Introduce unseen shots along the edges where the next opening is visible.
 const candidates=tiles.filter(b=>{
  const r=b.getBoundingClientRect()
  return !b.classList.contains('out')&&(r.left+r.width/2<innerWidth*.21||r.right-r.width/2>innerWidth*.79)
 })
 tile=candidates[i*11%candidates.length]
 put(tile,i)
 return tile
}
// Cue the next frame in a visible margin before the current frame retracts.
function cueNext(){
 if(mode!=='show'||!all[idx+1]||!hero?.isConnected)return
 const next=idx+1
 const bounds=hero.getBoundingClientRect()
 const visible=tiles.filter(b=>{
  const r=b.getBoundingClientRect()
  const x=r.left+r.width/2,y=r.top+r.height/2
  return !b.matches(':hover,:focus,.out')&&y>42&&y<innerHeight-52&&
   (x<bounds.left||x>bounds.right||y<bounds.top||y>bounds.bottom)
 })
 const current=tiles.find(b=>+b.dataset.index===next)
 if(!visible.length||visible.includes(current)||current?.matches(':hover,:focus,.out'))return
 const target=visible[(next*17+Math.floor(next/2))%visible.length]
 if(current)put(current,+target.dataset.index)
 put(target,next)
 if(!reduce.matches)target.firstChild.animate([{opacity:0},{opacity:.88}],{duration:480})
}
function fitHero(node,tile){
 const img=tile.firstChild
 const aspect=img.naturalWidth/img.naturalHeight||.8
 const stage=node.parentElement
 const width=Math.min(stage.clientWidth,stage.clientHeight*aspect)
 node.style.width=width+'px'
 node.style.height=width/aspect+'px'
}
function fly(node,tile,opening,delay=0){
 const done=()=>{
  if(!opening){node.remove();if(source!==tile)tile.classList.remove('out')}
 }
 if(reduce.matches){done();return}
 // Match the tile's cover crop, then reveal the full uncropped frame.
 const from=tile.getBoundingClientRect(),to=node.getBoundingClientRect()
 const dx=from.left+from.width/2-to.left-to.width/2
 const dy=from.top+from.height/2-to.top-to.height/2
 const scale=Math.max(from.width/to.width,from.height/to.height)
 const cx=Math.max(0,1-from.width/(scale*to.width))*50
 const cy=Math.max(0,1-from.height/(scale*to.height))*100
 const folded={transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')',clipPath:'inset('+cy*.4+'% '+cx+'% '+cy*.6+'% '+cx+'%)',opacity:.32}
 const mid={transform:'translate3d('+dx*.56+'px,'+dy*.56+'px,0) rotateY('+(dx<0?10:-10)+'deg) scale('+(scale+.44*(1-scale))+')',opacity:.94}
 const open={transform:'translate3d(0,0,0) scale(1)',clipPath:'inset(0% 0% 0% 0%)',opacity:1}
 const animation=node.animate(opening?[folded,mid,open]:[open,mid,folded],{
  duration:opening?690:440,delay,fill:'backwards',
  easing:opening?'cubic-bezier(.22,.68,.25,1)':'cubic-bezier(.5,0,.75,.5)'
 })
 animation.onfinish=done
}
function openFrame(i,a,el){
 let stage=$('.stage')
 if(!stage){
  stage=document.createElement('section')
  stage.className='stage';main.append(stage)
 }
 const old=hero,oldTile=source
 const tile=findTile(i)
 source=tile
 if(old){
  old.disabled=true;old.ariaHidden='true';old.classList.add('leaving')
  for(const motion of old.getAnimations())motion.cancel()
  fly(old,oldTile,false)
 }
 tile.classList.add('out')
 hero=button(label(a)+' 확대',zoom,'','hero')
 hero.append(el);stage.append(hero)
 const node=hero
 const start=()=>{
  if(node!==hero||!node.isConnected)return
  fitHero(node,tile)
  fly(node,tile,true,old?165:0)
  previewTimer=setTimeout(cueNext,950)
 }
 if(tile.firstChild.naturalWidth)start()
 else{
  node.style.visibility='hidden'
  tile.firstChild.decode().catch(()=>{}).then(()=>{node.style.visibility='';start()})
 }
}
addEventListener('resize',()=>{
 clearTimeout(resizeTimer)
 resizeTimer=setTimeout(()=>{
  if(!field?.isConnected)return
  field.remove();makeField()
  if(mode==='show'){
   source=findTile(idx);source.classList.add('out')
   fitHero(hero,source)
   source.firstChild.decode().then(()=>{if(hero?.isConnected)fitHero(hero,source)}).catch(()=>{})
  }
 },180)
})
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
 if(mode==='show'&&idx===i)return
 if(mode!=='intro'&&mode!=='show'){reset('show');makeField()}
 clearTimeout(previewTimer);clearInterval(cycle);cancelAnimationFrame(frame)
 if(active?.tagName==='VIDEO')active.pause()
 $('.center')?.remove()
 mode='show';main.dataset.mode=mode
 $('footer').hidden=false;$('#home span').hidden=false
 idx=i;elapsed=0;ready=false
 const a=all[i],page=Math.floor(i/per),start=page*per
 const strip=$('#strip')
 strip.replaceChildren()
 all.slice(start,start+per).forEach((item,j)=>{
  const b=button(label(item),()=>show(start+j),preview(item))
  if(start+j===idx){b.setAttribute('aria-current','true');progress=document.createElement('i');b.append(progress)}
  strip.append(b)
 })
 const el=document.createElement(a.v?'video':'img')
 if(a.v){el.muted=true;el.playsInline=true;el.poster=thumb(a)}
 else{el.alt=label(a);el.src=thumb(a)}
 openFrame(i,a,el);active=el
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
  $('header').hidden=false;intro()
 }catch{
  main.innerHTML='<div id="message"></div>'
  $('#message').textContent=location.hash?'연결 상태와 링크를 확인해 주세요.':'가족에게 받은 전체 링크로 열어 주세요.'
 }
}
init()
