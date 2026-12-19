const el=s=>document.querySelector(s)
const data=await fetch('./src/data/event.json').then(r=>r.json())
function add(tag,parent,text){const node=document.createElement(tag);node.textContent=text;parent.append(node);return node}
for(const artist of data.artists){
  const item=add('li',el('#artists ul'),'')
  const profile=add('article',item,'');profile.className='artist-profile'
  if(artist.photo){
    const media=add('div',profile,'');media.className='artist-media'
    const photo=add('img',media,'');photo.className='artist-photo'
    photo.alt=artist.photoAlt??'';photo.loading='lazy';photo.decoding='async'
    photo.addEventListener('error',()=>photo.remove(),{once:true});photo.src=artist.photo
    if(artist.secondPhoto){
      const next=add('img',media,'')
      next.className='artist-photo second-photo'
      next.alt='';next.loading='lazy';next.decoding='async'
      next.addEventListener('load',()=>media.classList.add('photos-ready'),{once:true})
      next.src=artist.secondPhoto
    }
  }
  add('h3',profile,artist.name)
  if(artist.bio)add('p',profile,artist.bio)
}
if(data.concept){
 const section=el('#concept')
 section.querySelector('p').textContent=data.concept
 for(const paragraph of data.conceptParagraphs??[]){
  const copy=add('p',section,'')
  copy.className='concept-copy'
  for(const line of paragraph.split('\n'))add('span',copy,line)
 }
 section.hidden=false
}
if(data.description){el('#about').hidden=false;el('#about p').textContent=data.description}
el('time').dateTime=data.date
el('.venue-line').textContent=data.venue.name
el('time').append(data.date.replaceAll('-','.'))
add('span',el('time'),new Intl.DateTimeFormat('en',{weekday:'short',timeZone:'UTC'}).format(new Date(data.date))+'.')
const schedule=[
 ['OPEN',data.doorsTime],
 ['START',data.startTimeIsPlaceholder?null:data.startTime]
].filter(([,value])=>value)
if(schedule.length){
 const times=add('p',el('#information'),'')
 times.className='show-times'
 times.textContent=schedule.map(([label,value])=>label+' '+value).join(' ／ ')
}
if(data.tickets.tiers?.length){
 const details=el('#ticket')
 details.hidden=false
 for(const {label,amount} of data.tickets.tiers){
  const row=add('div',el('.admission'),'')
  add('dt',row,label)
  add('dd',row,amount===0?'無料':amount.toLocaleString('ja-JP')+'円')
 }
 const notes=add('div',details,'')
 notes.className='admission-notes'
 for(const note of data.tickets.notes??[])add('p',notes,'※ '+note)
}
if(data.tickets.reservationUrl){el('#ticket').hidden=false;add('a',el('#ticket'),'予約する').href=data.tickets.reservationUrl}
el('#venue').textContent=data.venue.name+' ↗';el('#venue').href=data.venue.website
el('#access .address').textContent=data.venue.address
el('#access .station').textContent=data.venue.access
const mapQuery=encodeURIComponent(data.venue.name+' '+data.venue.address.replace(/\s+/g,' '))
el('.map-link').href='https://www.google.com/maps/search/?api=1&query='+mapQuery
el('.venue-map').src='https://maps.google.com/maps?q='+mapQuery+'&z=16&output=embed'
const goodsDialog=el('#goods-dialog')
const goodsDetail=el('.goods-detail')
function goodsPhoto(parent,product){
 const media=add('div',parent,'coming soon...')
 media.className='goods-media'
 if(!product.photo)return
 const image=new Image()
 image.alt=product.photoAlt||product.name||''
 image.loading=parent===goodsDetail?'eager':'lazy'
 image.addEventListener('load',()=>media.replaceChildren(image),{once:true})
 image.addEventListener('error',()=>image.remove(),{once:true})
 media.append(image)
 image.src=product.photo
}
function showGoods(product,price){
 goodsDetail.replaceChildren()
 goodsPhoto(goodsDetail,product)
 add('h3',goodsDetail,product.name||'Goods').id='goods-title'
 if(price)add('p',goodsDetail,price).className='goods-price'
 if(product.description)add('p',goodsDetail,product.description)
 if(product.details)add('p',goodsDetail,product.details)
 if(!product.description&&!product.details)add('p',goodsDetail,'商品の詳細は後日お知らせします。')
 goodsDialog.showModal()
 goodsDialog.scrollTop=0
}
goodsDialog.addEventListener('click',event=>{
 if(event.target!==goodsDialog)return
 const r=goodsDialog.getBoundingClientRect()
 if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)goodsDialog.close()
})
for(const [index,product] of (data.goods??[]).entries()){
 const item=add('li',el('#goods ul'),'')
 const price=Number.isFinite(product.price)?product.price.toLocaleString('ja-JP')+'円':''
 if(index===3&&!product.name&&!product.photo&&!price&&!product.description&&!product.details)item.className='goods-spare'
 goodsPhoto(item,product)
 if(product.name)add('h3',item,product.name)
 if(price)add('p',item,price).className='goods-price'
 if(product.description)add('p',item,product.description)
 const open=add('button',item,'')
 open.type='button'
 open.setAttribute('aria-label',(product.name||'グッズ'+(index+1))+'の詳細を見る')
 open.setAttribute('aria-haspopup','dialog')
 open.setAttribute('aria-controls','goods-dialog')
 open.addEventListener('click',()=>showGoods(product,price))
}
for(const notice of data.notices??[])add('li',el('#notes ul'),notice)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const backTop=el('#back-top')
const intro=el('#intro')
const hand=backTop.querySelector('img')
let returning=false
function updateBackTop(){
 const visible=!document.documentElement.classList.contains('gated')&&intro.getBoundingClientRect().bottom<=.5
 backTop.inert=!visible
 backTop.classList.toggle('is-visible',visible)
}
window.addEventListener('scroll',updateBackTop,{passive:true})
window.addEventListener('resize',updateBackTop)
new ResizeObserver(updateBackTop).observe(intro)
const nav=el('nav')
async function fireAndNavigate(target,trigger){
 if(returning)return
 returning=true
 const toTop=target===intro
 let graphic=hand
 try{
  // The header can enter the viewport before the fixed TOP control appears.
  if(backTop.inert&&!reduced.matches){
   graphic=hand.cloneNode()
   graphic.className='action-hand'
   trigger.append(graphic)
  }
  const style=getComputedStyle(toTop?backTop:nav)
  const setting=name=>parseFloat(style.getPropertyValue('--'+name))
  const preload='translateY(4px) rotate('+setting('prep-deg')+'deg)'
  const recoil='translateY(-3px) rotate('+setting('recoil-deg')+'deg)'
  let settling
  if(!reduced.matches){
   const prep=setting('prep-ms'),hold=setting('hold-ms'),duration=prep+hold+setting('fire-ms')
   await graphic.animate([
    {transform:'none',easing:'ease-out'},
    {transform:preload,offset:prep/duration},
    {transform:preload,offset:(prep+hold)/duration,easing:'ease-in'},
    {transform:recoil}
   ],{duration}).finished
   settling=graphic.animate([{transform:recoil},{transform:'rotate(-3deg)',offset:.65},{transform:'none'}],{duration:setting('settle-ms'),easing:'ease-out'}).finished
  }
  if(!target.hasAttribute('tabindex'))target.tabIndex=-1
  target.focus({preventScroll:true})
  const hash=toTop?'':'#'+target.id
  if(location.hash!==hash)history.pushState(null,'',location.pathname+location.search+hash)
  const top=toTop?0:Math.max(0,target.getBoundingClientRect().top+window.scrollY-nav.offsetHeight)
  window.scrollTo({top,behavior:reduced.matches?'instant':'smooth'})
  let previous=window.scrollY,lastChange=performance.now()
  while(!reduced.matches&&Math.abs(window.scrollY-top)>1&&performance.now()-lastChange<300){
   await new Promise(requestAnimationFrame)
   if(window.scrollY!==previous){previous=window.scrollY;lastChange=performance.now()}
  }
  await settling
 }finally{
  if(graphic!==hand)graphic.remove()
  returning=false
 }
}
backTop.addEventListener('click',()=>{if(!backTop.inert)fireAndNavigate(intro,backTop)})
nav.addEventListener('click',event=>{
 const link=event.target.closest('a[href^="#"]')
 if(!link||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
 const target=document.getElementById(link.hash.slice(1))
 if(!target)return
 event.preventDefault()
 fireAndNavigate(target,link)
})
function unlock(){
 document.documentElement.classList.remove('gated','preparing','static-start')
 updateBackTop()
}
function staticStart(){
 if(!document.documentElement.classList.contains('gated'))return
 const button=el('#ignite');button.hidden=false
 document.documentElement.classList.remove('preparing');document.documentElement.classList.add('static-start')
 button.onclick=()=>{button.hidden=true;unlock()}
}
el('#intro-skip').addEventListener('click',()=>{
 unlock();el('#ignite').hidden=true
 window.dispatchEvent(new Event('intro-skip'))
 intro.focus({preventScroll:true})
 window.scrollTo({top:0,left:0,behavior:'instant'})
})
if(reduced.matches)staticStart()
else{
 const timeout=setTimeout(staticStart,12000)
 try{const {start}=await import('./scene.js');await start(reduced,()=>!document.documentElement.classList.contains('preparing'),unlock,staticStart)}
 catch(error){staticStart()}finally{clearTimeout(timeout);if(el('#ignite').hidden)staticStart();document.documentElement.classList.remove('preparing')}
}

// Keep atmospheric motion behind the editorial content.
const air=document.createElement('div');air.className='live-air';air.setAttribute('aria-hidden','true')
el('main').prepend(air)
for(let i=0;i<19;i++){
 const mote=document.createElement('i')
 mote.style.left=(i*47%97)+'%';mote.style.top=(i*31%99)+'%'
 mote.style.setProperty('--drift',(i%2?-1:1)*(12+i%17)+'px')
 mote.style.animationDuration=(5+i%6)+'s';mote.style.animationDelay=(-i*.83)+'s'
 air.append(mote)
}
new IntersectionObserver(([entry])=>air.classList.toggle('active',entry.isIntersecting)).observe(air)

const embers=document.createElement('div')
embers.className='interaction-embers'
embers.setAttribute('aria-hidden','true')
document.body.append(embers)
const between=(min,max)=>min+Math.random()*(max-min)

function emit(x,y,className,frames,duration){
 if(embers.childElementCount>=100)embers.firstElementChild.remove()
 const mote=document.createElement('i')
 mote.className=className
 mote.style.left=x+'px';mote.style.top=y+'px'
 embers.append(mote)
 const animation=mote.animate(frames,{duration,easing:'linear',fill:'forwards'})
 const cleanup=setTimeout(()=>mote.remove(),duration+80)
 animation.onfinish=()=>{clearTimeout(cleanup);mote.remove()}
}

function spark(x,y,angle,speed){
 const dx=Math.cos(angle)*speed,dy=Math.sin(angle)*speed
 const length=between(2,7),fall=between(8,24)
 const point=(t,opacity)=>({
   transform:'translate('+dx*t+'px,'+(dy*t+fall*t*t)+'px) rotate('+Math.atan2(dy+2*fall*t,dx)+'rad) scaleX('+length*(1-.65*t)+')',
   opacity
 })
 emit(x,y,'spark',[{...point(0,1),background:'#ffb057'},{...point(.65,.9),background:'#ff4920'},{...point(1,0),background:'#bc2107'}],between(230,630))
}

let down=null
window.addEventListener('pointerdown',event=>{
 down=event.isPrimary&&event.button===0?{id:event.pointerId,x:event.clientX,y:event.clientY}:null
},{passive:true})
window.addEventListener('pointercancel',()=>down=null)
window.addEventListener('pointerup',event=>{
 const start=down;down=null
 if(!start||event.pointerId!==start.id||reduced.matches||Math.hypot(event.clientX-start.x,event.clientY-start.y)>6)return
 const direction=between(-2.7,-.45),count=Math.floor(between(9,17))
 for(let i=0;i<count;i++){
   const angle=Math.random()<.75?direction+between(-.8,.8):between(-Math.PI,Math.PI)
   spark(event.clientX+between(-2,2),event.clientY+between(-2,2),angle,between(10,78))
 }
},{passive:true})

function followFlame(previous,t){
 const now=performance.now()
 if(reduced.matches)return null
 if(!previous||now-previous.time>200)return {x:t.clientX,y:t.clientY,time:now}
 if(now-previous.time<18)return previous
 const dx=t.clientX-previous.x,dy=t.clientY-previous.y
 const distance=Math.hypot(dx,dy)
 if(distance<2)return previous
 const angle=Math.atan2(dy,dx)*180/Math.PI
 const steps=Math.min(5,Math.ceil(distance/7))
 for(let i=1;i<=steps;i++){
  const x=previous.x+dx*i/steps,y=previous.y+dy*i/steps
  const drift=between(-6,6)
  emit(x,y,'flame-wisp',[
   {transform:'rotate('+angle+'deg) scale(1)',opacity:1},
   {transform:'translate('+drift+'px,-7px) rotate('+(angle+12)+'deg) scale(.60,.55)',opacity:.8,offset:.48},
   {transform:'translate('+2*drift+'px,-19px) rotate('+(angle+25)+'deg) scale(.12)',opacity:0}
  ],between(160,340))
 }
 if(Math.random()<.65)spark(t.clientX,t.clientY,between(-Math.PI,0),between(8,30))
 return {x:t.clientX,y:t.clientY,time:now}
}
let lastTouch=null,lastMouse=null
window.addEventListener('touchstart',event=>{
 const t=event.touches[0]
 lastTouch=event.touches.length===1?{x:t.clientX,y:t.clientY,time:performance.now()-18}:null
},{passive:true})
window.addEventListener('touchmove',event=>{
 lastTouch=event.touches.length===1?followFlame(lastTouch,event.touches[0]):null
},{passive:true})
for(const type of ['touchend','touchcancel'])window.addEventListener(type,()=>lastTouch=null,{passive:true})
window.addEventListener('pointermove',event=>{
 if(event.pointerType==='mouse')lastMouse=followFlame(lastMouse,event)
},{passive:true})
window.addEventListener('pointerout',event=>{
 if(event.pointerType==='mouse'&&!event.relatedTarget)lastMouse=null
},{passive:true})
