'use strict'
const el=id=>document.getElementById(id)
const canvas=el('sky'), view=canvas.getContext('2d')
const tau=Math.PI*2, {sin,cos,PI}=Math
let seed=567
const random=()=> (seed=seed*16807%2147483647)/2147483647
const clamp=v=>Math.min(1,Math.max(0,v))
function ease(v){v=clamp(v);return v*v*(3-2*v)}
function layer(w,h,d){
 const a=document.createElement('canvas')
 a.width=w*d;a.height=h*d
 const c=a.getContext('2d',{willReadFrequently:true})
 c.scale(d,d)
 return c
}
function circle(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 circle(c,x,y,r,g)
}
function line(c,x,y,X,Y,color,w){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function ramp(c,x,y,X,Y,...colors){
 const g=c.createLinearGradient(x,y,X,Y)
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function polygon(c,points,color){
 c.fillStyle=color;c.beginPath()
 for(const [x,y] of points)c.lineTo(x,y)
 c.closePath();c.fill()
}
let W,H,scale,landscape,dpr
const finale=createFinale(el('reveal'),el('greeting'),requestPaint)
// Cache the needles and reflective ornaments once. Only the camera and lights move.
let pine
const lights=[]
function buildPine(){
 if(pine)return
 const c=pine=layer(400,640,3)
 line(c,200,155,200,581,'#452422',12)
 for(let row=20;row>=0;row--){
  const t=row/20,y=150+t*350,r=14+145*t
  for(let b=0;b<21;b++){
   const angle=PI+(b+.6*random())*tau/21
   const dx=r*cos(angle)*(.78+.24*random()),dy=20+28*t+sin(angle)*r*.19
   const Y=y+random()*13
   line(c,200,Y,200+dx,Y+dy,'#052127',3)
   for(let j=0;j<24;j++){
    const f=j/24,x=200+dx*f,v=Y+dy*f+sin(f*PI)*8
    const len=(1.3-f*.7)*(9+random()*18)
    const a=Math.atan2(dy+20*cos(f*PI),dx)+(j%2?1:-1)*(.42+random()*.62)
    const u=cos(a)*len,z=sin(a)*len
    line(c,x,v,x+u,v+z,'#0a3633',2)
    for(let n=0;n<14;n++){
     const A=a+(n%2?1:-1)*(.23+random()*.84),l=3+random()*6
     const X=x+u*n/14,V=v+z*n/14
     const shade=random()+.14*sin(angle)+.1*f
     line(c,X,V,X+l*cos(A),V+l*sin(A),shade<.58?'#042222':shade<.86?'#0c493d':shade<1.08?'#24715a':'#86b8a3',.45+random()*.8)
    }
   }
  }
 }
 c.save()
 c.globalCompositeOperation='source-atop'
 c.fillStyle=ramp(c,55,0,345,0,'#12406344','#00131c85','#000812b5','#07302844')
 c.fillRect(0,0,400,640)
 c.restore()
 for(let n=0;n<46;n++){
  const t=Math.sqrt((n+.5)/46),x=200+sin(n*2.4)*t*135,y=155+t*408,r=5+random()*6
  const color=['#ef101e','#fba629','#087dd1','#ffca72','#c20a50'][n%5]
  line(c,x,y-r-3,x,y,'#d39b4c',4)
  glow(c,x+1,y+2,r*1.8,'#000000ee')
  const g=c.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r)
  ;['#fffadd',color,'#200e24',color,'#301020'].forEach((v,i)=>g.addColorStop([0,.27,.68,.91,1][i],v))
  circle(c,x,y,r,g)
  for(const a of [3.8,4.7,5.7,1.6])circle(c,x+cos(a)*r*.66,y+sin(a)*r*.66,r*.13,'#fffdebc9')
 }
 for(let j=0;j<7;j++){
  const r=19+j*20
  for(let i=0;i<=r/7;i++){
   const a=Math.acos(1-2*i/Math.floor(r/7))
   lights.push([200-r*cos(a),176+j*59+r*.2*sin(a)-cos(a)*9,['#ff6762','#ffcf64','#8ffffa','#ff98d2','#94ff81'][i%5]])
  }
 }
}
const surface=el('winter')
let winter
function fallback(){
 winter=null
 canvas.hidden=el('reveal').hidden=false
 if(W){
  canvas.width=W*dpr;canvas.height=H*dpr
  finale.resize(W,H,dpr)
 }
 surface.hidden=true
 buildPine()
}
try{winter=window.createWinter(surface,finale)}catch(error){console.warn(error);fallback()}
if(winter)canvas.hidden=el('reveal').hidden=true
surface.addEventListener('webglcontextlost',()=>{fallback();requestPaint()})
const gold=['#ae590d','#ffdc68','#fff6b0','#ea901d','#ffd968']
function star(c,x,y,r,spin){
 c.save();c.translate(x,y);glow(c,0,0,r*2.5,'#ffb027cc')
 c.scale(.18+.82*Math.abs(cos(spin)),1)
 const points=Array.from({length:10},(_,i)=>{
  const a=i*PI/5,l=i%2?r*.48:r
  return [sin(a)*l,-cos(a)*l]
 })
 for(let i=0;i<10;i++)polygon(c,[[0,0],points[i],points[(i+1)%10]],i%2?'#ffb632':'#fff597')
 c.strokeStyle='#ffe08c';c.lineWidth=1.5;c.beginPath()
 for(const p of points)c.lineTo(...p)
 c.closePath();c.stroke();c.restore()
}
function box(c,x,y,size,color,lift=0,label=false){
 c.save();c.translate(x,y);c.scale(size/80,size/80)
 const ribbon=ramp(c,-11,0,11,0,...gold)
 c.fillStyle=ramp(c,-40,0,40,0,color,'#410e20');c.fillRect(-40,-61,80,61)
 c.fillStyle=ribbon;c.fillRect(-7,-61,14,61)
 polygon(c,[[40,0],[52,-8],[52,-69],[40,-61]],'#450e1a')
 if(label){
  c.fillStyle='#ffde98';c.beginPath();c.roundRect(-34,-42,68,32,4);c.fill()
  c.fillStyle='#8b2815';c.textAlign='center';c.font='bold 18px serif';c.fillText('送給你',0,-20)
 }
 c.globalAlpha=1-ease((lift-.68)/.32)
 c.translate(-lift*27,-lift*119);c.rotate(-lift*.45)
 c.fillStyle=ramp(c,0,-72,0,-50,color,color,'#520812')
 c.fillRect(-43,-72,86,19)
 polygon(c,[[43,-53],[55,-61],[55,-80],[43,-72]],'#650d15')
 polygon(c,[[-43,-72],[-31,-80],[55,-80],[43,-72]],color)
 c.fillStyle=ribbon;c.fillRect(-8,-78,16,25)
 for(const k of [-1,1]){
  c.beginPath();c.ellipse(k*12,-85,14,8,k*.58,0,tau)
  c.strokeStyle=ramp(c,0,-99,0,-74,...gold);c.lineWidth=5;c.stroke()
 }
 c.restore()
}
const flakes=Array.from({length:160},()=>[random(),random(),random()])
let stage,started=0,lastFrame=0,sceneTime=0,still=matchMedia('(prefers-reduced-motion: reduce)').matches,frame=0
const music=el('music')
let muted=false
music.volume=.55
function musicUI(){
 const playing=!music.paused
 el('sound').setAttribute('aria-pressed',String(playing))
 el('sound').ariaLabel=el('sound').title=playing?'暫停音樂':'播放音樂'
 el('sound').querySelector('path').setAttribute('d',playing?
  'M2 9H6L11 5V19L6 15H2ZM15 8Q19 12 15 16M18 5Q25 12 18 19':
  'M2 9H6L11 5V19L6 15H2ZM16 9L22 15M22 9L16 15')
}
music.onplay=music.onpause=musicUI
musicUI()
function play(){music.play().catch(()=>{musicUI();el('hint').textContent='音樂暫時無法播放，請再點音符'})}
el('sound').onclick=()=>{
 muted=!music.paused
 if(muted)music.pause()
 else play()
}
let keyboardFlow=false
function setStage(next){
 stage=next;started=lastFrame=performance.now()
 if(stage===0)finale.draw(0,false)
 document.querySelector('main').dataset.stage=stage
 el('star').hidden=stage!==0
 el('gift').hidden=stage!==2
 el('title').style.opacity=stage===0?1:0
 el('letter').hidden=stage<3
 el('letter').setAttribute('aria-hidden',String(stage!==4))
 el('letter').classList.toggle('open',stage===4)
 el('again').hidden=stage!==4
 el('hint').textContent=['點一下星星，點亮聖誕樹','', '點一下禮物，拆開驚喜','',''][stage]
 if(stage===2&&keyboardFlow)el('gift').focus({preventScroll:true})
 if(stage===4&&keyboardFlow)el('again').focus({preventScroll:true})
 requestPaint()
}
function resetScene(){setStage(0)}
el('star').onclick=event=>{
 keyboardFlow=event.detail===0
 if(!muted&&music.paused)play()
 setStage(still?2:1)
}
el('gift').onclick=event=>{
 keyboardFlow=event.detail===0
 setStage(still?4:3)
}
function motionUI(){
 el('motion').toggleAttribute('data-paused',still)
 el('motion').querySelector('path').setAttribute('d',still?'M6 3L20 12L6 21Z':'M6 4V20M18 4V20')
 el('motion').ariaLabel=el('motion').title=still?'播放動畫':'暫停動畫'
}
el('motion').onclick=()=>{
 still=!still;motionUI()
 if(still&&(stage===1||stage===3))setStage(stage+1)
 requestPaint()
}
motionUI()
function resize(){
 const host=el('title').parentElement
 const width=host.clientWidth,height=host.clientHeight
 if(width===W&&height===H&&dpr===Math.min(devicePixelRatio,2))return
 W=width;H=height
 dpr=Math.min(devicePixelRatio,2)
 if(!winter){canvas.width=W*dpr;canvas.height=H*dpr}
 canvas.style.height=H+'px'
 scale=Math.min(H/760,W/352)
 landscape=createLandscape(W,H,dpr)
 finale.resize(W,H,dpr,!!winter)
 if(winter){
  surface.style.height=H+'px'
  winter.resize(W,H,dpr,landscape.layers)

 }
 requestPaint()
}
function requestPaint(){if(!frame)frame=requestAnimationFrame(paint)}
function paint(now){
 frame=0
 // A throttled or hidden tab must not skip the star flight or the reveal.
 const delta=Math.max(0,now-lastFrame)
 lastFrame=now
 const step=Math.min(100,delta)
 started+=delta-step
 if(!still)sceneTime+=step/1000
 const t=sceneTime
 const elapsed=Math.max(0,now-started)/1000
 if(stage===1&&elapsed>=(winter?6.32:4.6))setStage(2)
 if(stage===3&&elapsed>=4.22)setStage(4)
 const a=stage===0?0:stage===1?elapsed:6.4
 const b=stage===3?elapsed:stage===4?4.22+elapsed:0
 const fly=ease(a/1.85),zoom=ease((a-3.35)/1.25),end=ease((b-.96)/1.7)
 finale.draw(b,still,!!winter)
 const clear=finale.rect?finale.rect.top+finale.rect.height+12:H*.37
 if(winter){
  try{
   winter.draw({a,b,t,W,H,stage,clear,scale,still,delta})
   if(!still)requestPaint()
   return
  }catch(error){console.warn(error);fallback()}
 }
 const distant=ease((a-.18)/2.94),near=ease((a-4.45)/1.87),returning=ease((b-.62)/2.24)
 view.resetTransform()
 view.clearRect(0,0,canvas.width,canvas.height)
 landscape(view,t,distant,near,returning,finale.fireworks)
 const target=clamp((H*.74-clear)/(scale*459))*.92
 const z=scale*(1.32-.32*fly+.64*zoom-(1.64-target)*end)
 const ox=W/2-z*(200+58*(zoom-end))
 const oy=H*.767-z*594+scale*(-14*zoom+14*end)
 const c=view
 c.setTransform(dpr,0,0,dpr,0,0)

 c.save();c.translate(ox,oy);c.scale(z,z)
 c.save();c.translate(200,588);c.scale(1,.22)
 glow(c,0,0,240,'#131133db');glow(c,14,10,185,'#ffc06488');c.restore()
 c.drawImage(pine.canvas,0,0,400,640)
 for(const [x,y,color] of lights){
  const light=clamp((a-1.52-(y-155)*.0025)*5)
  if(light){
   c.globalAlpha=light*(.85+.15*sin(t*3+x))
   c.globalCompositeOperation='lighter'
   glow(c,x,y,15,color+'77');c.globalCompositeOperation='source-over';circle(c,x,y,3.8,color);circle(c,x,y,1.8,'#fff7cf')
   c.globalCompositeOperation='source-over';c.globalAlpha=1
  }else circle(c,x,y,2.4,'#353133')
 }
 box(c,78,604,47,'#0c753f');box(c,126,614,33,'#ffc575');box(c,212,598,55,'#163c85')
 const lift=ease(b/.7)
 box(c,291,618,75,'#ec1219',lift,true)
 if(b>0&&b<2.5){
  c.globalCompositeOperation='lighter';c.globalAlpha=1-ease((b-1)/1.4)
  glow(c,291,555,130*lift,'#ffe177')
  for(let i=0;i<90;i++){
   const f=clamp((b-i%7*.04)/1.8)
   const x=291+sin(i*7)*f*180,y=555-f*(220+i%9*35)+220*f*f
   circle(c,x,y,1+i%3,'#ffdf83')
  }
  c.globalAlpha=1;c.globalCompositeOperation='source-over'
 }
 const sx=166+34*fly+sin(fly*tau)*66,sy=594-459*fly+3*sin(t*2)
 star(c,sx,sy,27+4*sin(fly*PI),fly*tau*2+.42*sin(t*2))
 if(fly>0&&fly<1){
  for(let j=1;j<52;j++){
   const f=clamp(fly-j*.002)
   circle(c,166+34*f+sin(f*tau)*66+6*sin(j*8),594-459*f+4*cos(j),3-j/18,'#ffef98')
  }
 }
 c.restore()
 for(const [x,y,s] of flakes)circle(c,x*W+sin(t+y*40)*8,(y*H+t*(8+s*23))%H,.5+s*1.3,'#ffffff99')
 if(stage===0||stage===2){
  const button=el(stage===0?'star':'gift')
  button.style.left=ox+z*(stage===0?166:291)+'px'
  button.style.top=oy+z*(stage===0?594:579)+'px'
  button.style.setProperty('--size',Math.max(52,z*(stage===0?76:96))+'px')
 }
 if(!still)requestPaint()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  cancelAnimationFrame(frame)
  frame=0
 }else requestPaint()
})
window.addEventListener('resize',resize)
resize()
