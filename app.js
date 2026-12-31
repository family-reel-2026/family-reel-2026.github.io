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
let key,all,mode='intro',before='intro',idx=0,playing=true,frame,elapsed=0,last=0,active,ready=false,progress
const cache=new Map()
async function read(name){
 const r=await fetch(name+'.bin?v='+(name==='index'?'sydney11':'12e2b5d'))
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
 cancelAnimationFrame(frame)
 if(active?.tagName==='VIDEO')active.pause()
 active=null;mode=view;main.replaceChildren();main.onpointermove=null;main.onpointerleave=null
 hero=null;main.dataset.mode=view
 $('footer').hidden=view!=='show'
 $('#home span').hidden=view==='intro'
 updateTools()
 $('#gallery').ariaLabel=view==='wall'?'목록 닫기':'전체 보기'
 $('#gallery').innerHTML=view==='wall'?icon('close'):icon('grid')
}
let tiles=[],field,hero,resizeTimer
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
 const rows=Math.max(4,Math.ceil(49/cols))
 const count=cols*rows
 const space=innerWidth<700?5:9
 const order=all.map((_,i)=>i).sort((a,b)=>((a*37)%101)-((b*37)%101))
 const first=order.indexOf(0)
 const featured=order.findIndex(i=>all[i].cover)
 const start=Math.floor(rows*.25)
 if(order.length>start)[order[start],order[first]]=[order[first],order[start]]
 if(featured>=0&&order.length>rows+1)[order[rows+1],order[featured]]=[order[featured],order[rows+1]]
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
   put(b,order[i%order.length])
   tiles.push(b);slot.append(b);field.append(slot)
   y+=h
  }
 }
 for(let c=0;c<cols;c++){
  const column=tiles.slice(c*rows,(c+1)*rows)
  const height=field.clientHeight*1.06
  for(const b of column){
   const slot=b.parentNode
   const speed=(innerWidth<700?18:30)*(1+(c*3%5)*.18)
   if(!reduce.matches&&mode==='intro'){
    const extra=document.createElement('div')
    extra.className='float'
    extra.style.cssText=slot.style.cssText
    const other=button('',()=>{playing=true;show(+other.dataset.index)},'')
    put(other,order[(tiles.indexOf(b)+count)%order.length])
    extra.append(other);field.append(extra)
    for(const [k,node] of [slot,extra].entries()){
     const dir=c%2?1:-1
     const half=height/speed*1000
     node.animate([{translate:'0 '+(-dir*height)+'px'},{translate:'0 '+(dir*height)+'px'}],{duration:half*2,delay:k?0:-half,iterations:Infinity})
    }
   }
  }
 }
 function move(x,y){field.style.setProperty('--px',x);field.style.setProperty('--py',y)}
 main.onpointermove=e=>move(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5)
 main.onpointerleave=()=>move(0,0)
}
function intro(){
 reset('intro')
 makeField()
 const center=document.createElement('div')
 center.className='center'
 center.innerHTML='<h1><span>우리가족의 2026</span>우리 넷이 모이면<svg viewBox="0 0 340 40" aria-hidden="true"><path d="M5 29Q81 6 233 15Q270 17 288 24Q280 26 244 27M299 19C281 -4 315 -4 311 21C322 -3 344 2 329 18L308 34Q306 28 299 19"/></svg></h1>'
 center.append(button('앨범 재생',()=>{playing=true;show(0)},icon('play'),'circle'))
 main.append(center)
}
function stamp(a){
 const [,m,d]=a.date.split('.')
 return Number(d)+' '+['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'][m-1]+'  ·  2026'
}
function fanPosition(n){
 const {clientWidth:w,clientHeight:h}=main
 const side=Math.sign(n),k=Math.abs(n)-1
 const width=Math.min(w*.44,h*.264)
 const gap=Math.min(w*.068,h*.062)
 const dx=side*(width*.315+gap*k)
 const dy=h*.745+gap*k*k*.031
 return {dx,dy,width,angle:side*(4+k*3.5),turn:side*(54+k*1.5)}
}
function arrange(b,n){
 const {dx,dy,width,angle,turn}=fanPosition(n)
 b.style.width=width+'px'
 b.style.zIndex=10-Math.abs(n)
 b.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) rotateZ('+angle+'deg) rotateY('+turn+'deg)'
}
function layoutCard(node){
 const w=main.clientWidth,h=main.clientHeight
 const ratio=+node.dataset.ratio
 const margin=Math.min(h*.115,w*.235)
 const width=Math.min(w*.726,h*.78,(h*.56-margin)/(.9/ratio+.05))
 node.style.width=width+'px'
 node.style.height=(width*(.9/ratio+.05)+margin)+'px'
 node.style.setProperty('--margin',margin+'px')
 node.style.top=h*.367+'px'
}
function spread(i){
 const fan=$('#strip')
 const prior=new Map([...fan.children].map(b=>[+b.dataset.i,b]))
 const origin=+(prior.get(i)?.dataset.slot||0)
 const size=Math.min(all.length-1,per*2)
 const first=-Math.floor(size/2)
 for(let n=first;n<=size+first;n++){
  if(!n)continue
  const j=(i+n+all.length)%all.length
  const a=all[j]
  let b=prior.get(j)
  if(!b){
   b=button(label(a),()=>show(j),preview(a)+'<span>'+stamp(a)+'</span>','mini')
   b.dataset.i=j
   fan.append(b)
   if(!reduce.matches)b.animate([{opacity:0},{opacity:1}],{duration:260,delay:origin&&n===-origin?385:0,fill:'backwards'})
  }
  prior.delete(j)
  b.dataset.slot=n
  arrange(b,n)
 }
 for(const b of prior.values())b.remove()
 return origin
}
function setScenery(i){
 const bg=$('.scenery')
 const page=Math.floor(i/per)
 if(bg.dataset.page===String(page))return
 bg.dataset.page=page
 const group=all.slice(page*per,page*per+per)
 const a=(page===0&&all.find(x=>x.cover&&!x.v))||group.find(x=>!x.v)||all[i]
 const image=new Image()
 image.alt='';image.src=thumb(a)
 bg.append(image)
 if(!a.v)media(a).then(url=>{if(bg.lastChild===image)image.src=url}).catch(()=>{})
 if(!reduce.matches)image.animate([{opacity:0},{opacity:1}],{duration:850})
 setTimeout(()=>{while(image.previousSibling)image.previousSibling.remove()},880)
}
function transfer(node,n,enter){
 const {dx,dy,width,angle,turn}=fanPosition(n)
 const dir=Math.sign(n),y=dy-parseFloat(node.style.top)
 const scale=width/node.offsetWidth
 const start='translate('+dx+'px,'+y+'px) rotateZ('+angle+'deg) rotateY('+turn+'deg) scale('+scale+','+(width*1.22/node.offsetHeight)+')'
 const mid='translate('+dx*.58+'px,'+y*.5+'px) rotateZ('+dir*8+'deg) rotateY('+dir*34+'deg) rotateX(-9deg) scale(.84)'
 const anim=node.animate([
  {transform:start,filter:'brightness(.72)',offset:0},
  {transform:mid,filter:'brightness(.94)',offset:.4},
  {transform:'translateY(-1.2vh) rotateZ('+(-dir*1.8)+'deg) rotateY(0deg) scale(1.015)',filter:'brightness(1.02)',offset:.84},
  {transform:'none',filter:'brightness(1)'}
 ],{duration:enter?620:465,direction:enter?'normal':'reverse',easing:enter?'cubic-bezier(.18,.55,.24,1)':'ease-in-out',fill:'backwards',delay:enter?95:0})
 if(!enter)anim.onfinish=()=>node.remove()
}
function openFrame(a,el,back){
 let stage=$('.stage')
 if(!stage){
  main.innerHTML='<div class="scenery"></div><nav id="strip" aria-label="주변 사진"></nav><div class="stage"></div>'
  stage=$('.stage')
 }
 setScenery(idx)
 const origin=spread(idx)
 stage.querySelectorAll('.leaving').forEach(n=>n.remove())
 const previous=hero
 if(previous){
  previous.classList.add('leaving')
  previous.disabled=true
  previous.setAttribute('aria-hidden','true')
  previous.getAnimations().forEach(x=>x.cancel())
  if(reduce.matches)previous.remove()
  else transfer(previous,-origin||(back?1:-1),false)
 }
 const node=hero=button(label(a)+' 확대',zoom,'','print')
 const date=document.createElement('time')
 date.textContent=stamp(a)
 date.dateTime=a.date.replaceAll('.','-')
 const margin=document.createElement('span')
 margin.className='margin'
 margin.append(date)
 if(a.caption){
  const line=document.createElement('span')
  line.textContent=a.caption
  margin.append(line)
  node.setAttribute('aria-description',a.caption)
 }
 node.append(el,margin)
 stage.append(node)
 const measure=new Image()
 measure.src=thumb(a)
 const place=()=>{
  if(node!==hero||!node.isConnected)return
  node.dataset.ratio=Math.max(.68,Math.min(1.8,measure.naturalWidth/measure.naturalHeight||1))
  layoutCard(node)
  node.style.visibility='visible'
  if(!reduce.matches)transfer(node,origin||(back?-1:1),true)
 }
 if(measure.naturalWidth)place()
 else{node.style.visibility='hidden';measure.decode().catch(()=>{}).then(place)}
}
addEventListener('resize',()=>{
 clearTimeout(resizeTimer)
 resizeTimer=setTimeout(()=>{
  if(mode==='intro'&&field?.isConnected){field.remove();makeField()}
  if(mode==='show'&&hero?.dataset.ratio){
   layoutCard(hero)
   for(const b of $('#strip').children)arrange(b,+b.dataset.slot)
  }
 },100)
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
  b.style.animationDelay=Math.min(i*12,450)+'ms'
  const box=document.createElement('div');box.className='box'
  b.insertAdjacentHTML('beforeend','<span>'+a.date+'</span>')
  box.append(b)
  if(editing)box.append(button('삭제 '+label(a),()=>changeItem(a,true),'×','delete'))
  grid.append(box)
 })
 main.append(grid)
}
const [secret,adminToken,snapshot]=location.hash.slice(1).split('.')
const EDITING=true

const encoder=new TextEncoder()
const digest=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(text))),b=>b.toString(16).padStart(2,'0')).join('')
let originals,editing=false,shareKey,hiddenIds=[],busy=false
const localName='reel2026-v1'
let shared
async function copyAlbum(){
 try{
  const data=JSON.stringify({hidden:hiddenIds})
  const token=(await seal(data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
  const link=location.origin+location.pathname+'?v=12#'+secret+'..'+token
  if(link.length>16000)return message('댓글이 많아 링크에 모두 담을 수 없습니다.')
  await navigator.clipboard.writeText(link)
  message('현재 사진을 담은 가족용 링크를 복사했습니다.')
 }catch{message('링크를 복사하려면 클립보드 접근을 허용해 주세요.')}
}

async function storage(op='list',data={}){
 const record=JSON.parse(localStorage.getItem(localName)||'{"hidden":[]}')
 if(op==='set'&&editing){
  record.hidden=data.hidden
  localStorage.setItem(localName,JSON.stringify(record))
 }
 return shared||record
}
async function seal(data){
 const iv=crypto.getRandomValues(new Uint8Array(12))
 const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},shareKey,encoder.encode(data))
 return btoa(String.fromCharCode(...iv,...new Uint8Array(sealed)))
}
async function unpack(body){
 const buf=Uint8Array.from(atob(body),c=>c.charCodeAt(0))
 return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},shareKey,buf.slice(12))))
}
async function setup(){
 editing=EDITING&&!!adminToken&&await digest(adminToken)==='b2cbd3d7f3cd3cb2226e848049a1ec91f89a93e0a6b2bc55676eabef9de8858b'
 shareKey=await crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',encoder.encode('note:'+secret)),'AES-GCM',false,['encrypt','decrypt'])
 originals=all
 if(snapshot&&!adminToken){
  shared=await unpack(snapshot.replaceAll('-','+').replaceAll('_','/'))
  if(!Array.isArray(shared.hidden)||shared.hidden.length>=all.length)throw Error('link')
 }
 const record=await storage()
 hiddenIds=record.hidden
 all=originals.filter(a=>!hiddenIds.includes(a.id))
 $('#copy').onclick=copyAlbum
 $('#bin').onclick=trash
 $('#remove').onclick=()=>changeItem(all[idx],true)
}
function updateTools(){
 $('#copy').hidden=!editing
 $('#info').hidden=mode!=='show'
 $('#remove').hidden=!editing
 $('#bin').hidden=!editing||!hiddenIds.length

}
function message(text){
 $('#notice').textContent=text
 clearTimeout(message.timer)
 message.timer=setTimeout(()=>$('#notice').textContent='',4000)
}
function askRemoval(a){
 const box=$('#confirm')
 box.querySelector('time').textContent=a.date
 box.querySelector('img').src=thumb(a)
 box.returnValue=''
 box.showModal()
 return new Promise(resolve=>box.onclose=()=>resolve(box.returnValue==='yes'))
}
async function changeItem(a,remove){
 if(!editing||busy)return
 if(remove&&all.length===1)return message('마지막 한 장은 남겨 주세요.')
 const wasPlaying=playing
 if(mode==='show'){playing=false;sync()}
 if(remove&&!await askRemoval(a)){
  playing=wasPlaying;sync();return
 }
 busy=true
 const current=mode
 const pos=idx
 try{
  message('저장 중…')
  const hidden=remove?[...new Set([...hiddenIds,a.id])]:hiddenIds.filter(id=>id!==a.id)
  const record=await storage('set',{hidden})
  hiddenIds=record.hidden
  all=originals.filter(f=>!hiddenIds.includes(f.id))
  playing=false
  if(current==='trash'&&hiddenIds.length)trash()
  else if(current==='wall'){reset('intro');wall()}
  else if(current==='show'){reset('intro');show(Math.min(pos,all.length-1))}
  else intro()
  message((remove?'앨범에서 삭제했습니다.':'복원했습니다.')+' 이 브라우저에 저장됩니다.')
 }catch{message('저장하지 못했습니다. 다시 시도해 주세요.')}
 finally{busy=false}
}
function trash(){
 reset('trash')
 const grid=document.createElement('div');grid.className='wall'
 for(const a of originals.filter(f=>hiddenIds.includes(f.id))){
  grid.append(button('복원 '+label(a),()=>changeItem(a,false),preview(a)+'<span>복원</span>','cell'))
 }
 main.append(grid)
}
function end(){
 reset('end')
 const a=all.find(a=>a.cover&&!a.v)||all.find(a=>!a.v)||all.at(-1)
 main.innerHTML='<div class="closing"><section><img alt="우리 가족" src="'+thumb(a)+'"><p>우리 가족, 2026년 한 해 정말 수고 많았어요.<br>내년에도 우리 넷, 자주 웃고 건강해요.</p></section></div>'
 const el=$('.closing img')
 if(!a.v)media(a).then(u=>el.src=u).catch(()=>{})
 $('.closing section').append(button('처음부터 다시 보기',intro,icon('again')))
}
function show(i){
 if(busy&&mode==='show')return
 if(i<0)return intro()
 if(i>=all.length)return end()
 if(mode==='show'&&idx===i)return
 const back=i<idx
 if(mode!=='show'){reset('show')}
 cancelAnimationFrame(frame)
 if(active?.tagName==='VIDEO')active.pause()
 $('.center')?.remove()
 mode='show';main.dataset.mode=mode
 $('footer').hidden=false;$('#home span').hidden=false
 idx=i;elapsed=0;ready=false;updateTools()
 const a=all[i]
 progress=$('#progress')
 progress.style.transform='scaleX(0)'
 const el=document.createElement(a.v?'video':'img')
 if(a.v){el.muted=true;el.playsInline=true;el.poster=thumb(a)}
 else{el.alt=label(a);el.src=thumb(a)}
 openFrame(a,el,back);active=el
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
  if(running()){const video=active;video.play().catch(()=>{if(active===video&&video.paused&&running()){playing=false;sync()}})}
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
 const el=active.cloneNode(true);dialog.dataset.date=all[idx].date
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
 if(!all||dialog.open||mode==='wall'||mode==='trash'||busy)return
 if(mode==='intro'){if(d>0){playing=true;show(0)}}
 else if(mode==='end'){if(d<0)show(all.length-1);else intro()}
 else show(idx+d)
}
for(const [name,d] of [['prev',-1],['next',1]]){
 $('#'+name).innerHTML=icon(name);$('#'+name).onclick=()=>step(d)
}
document.onvisibilitychange=sync
onkeydown=e=>{
 if(dialog.open||$('#confirm').open||!all||e.target.matches('input,textarea'))return
 if(e.key==='ArrowRight')step(1)
 if(e.key==='ArrowLeft')step(-1)
 if(e.key==='Escape'){if(mode==='wall')wall();else intro()}
 if(e.code==='Space'&&mode==='show'&&e.target===document.body){e.preventDefault();$('#toggle').click()}
}
let x,y
main.ontouchstart=e=>{x=e.touches[0].clientX;y=e.touches[0].clientY}
main.ontouchend=e=>{if(mode==='end')return;const t=e.changedTouches[0],dx=x-t.clientX;if(Math.abs(dx)>Math.max(50,Math.abs(t.clientY-y)*1.5))step(Math.sign(dx))}
async function init(){
 try{
  const raw=atob(secret.replaceAll('-','+').replaceAll('_','/'))
  key=await crypto.subtle.importKey('raw',Uint8Array.from(raw,c=>c.charCodeAt(0)),'AES-GCM',false,['decrypt'])
  all=JSON.parse(new TextDecoder().decode(await read('index'))).flat()
  await setup();$('header').hidden=false;intro()
 }catch{
  main.innerHTML='<div id="message"></div>'
  $('#message').textContent=location.hash?'연결 상태와 링크를 확인해 주세요.':'가족에게 받은 전체 링크로 열어 주세요.'
 }
}
init()

addEventListener('hashchange',()=>location.reload())
