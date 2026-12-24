'use strict'

// Both fireworks and lettering follow time since the lid opened. Never queue
// timeouts: a replay, a link change or reduced motion cancels the whole shot.
window.createFinale=function(canvas,heading,requestPaint){
 const ctx=canvas.getContext('2d')
 const {sin,cos,PI,exp,min,max,sqrt,floor}=Math
 const tau=2*PI
 const clamp=v=>min(1,max(0,v))
 const smooth=(t,a,b)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)}
 const mix=(a,b,t)=>a+(b-a)*t
 let seed=228
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function tile(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d',{willReadFrequently:true})
 }
 function light(color){
  const c=tile(48,48)
  const g=c.createRadialGradient(24,24,0,24,24,24)
  g.addColorStop(0,'#ffffff');g.addColorStop(.092,'#fffce5')
  g.addColorStop(.185,color);g.addColorStop(.34,color+'66')
  g.addColorStop(1,color+'00')
  c.fillStyle=g;c.fillRect(0,0,48,48)
  return c.canvas
 }
 const palette=['#ffbf52','#ff5285','#62ffcf','#89bcff','#e091ff','#ffefac']
 const stars=palette.map(light)
 const seeds=Array.from({length:126},(_,i)=>{
  const angle=i*2.39996323, z=rand()*2-1,r=sqrt(1-z*z)*(.81+.26*rand())
  return {x:cos(angle)*r,y:sin(angle)*r,z,f:rand(),phase:rand()*tau}
 })
 const shows=[
  [2.76,.83,213,1,77],[3.35,.19,246,2,63],[3.89,.55,97,0,74],
  [5.06,.87,181,4,61],[5.55,.14,145,3,88],[6.16,.77,283,0,52],
  [7.96,.25,209,1,86],[8.74,.86,119,2,74],[10.18,.11,310,0,59],
  [11.52,.69,167,3,94],[11.88,.35,110,4,55],[13.58,.15,203,2,72],
  [14.12,.9,252,1,83],[15.52,.6,85,5,59]
 ]
 let time=0,frozen=false
 function fireworks(c,span){
  if(time<1.7)return
  c.save()
  c.globalCompositeOperation='lighter'
  c.lineCap='round'
  let strongest
  for(const [launch,xFrac,y,shade,size] of shows){
   const t=frozen ? .63 : (time-launch+17)%16-1
   if(t<-.87||t>2.25||(frozen&&launch>3.36))continue
   const x=(xFrac-.5)*min(span,1360),r=size*min(1.5,span/390)**.68
   const color=palette[shade]
   if(t<0){
    const up=smooth(t,-.87,.06)
    const ox=x*1.26+sin(t*3)*30
    for(let j=0;j<28;j++){
     const u=clamp(up-j*.005)
     c.globalAlpha=(1-j/28)**2
     c.drawImage(stars[0],mix(ox,x,u)+1.6*sin(j*5)-3,mix(496,y,u)-3,6,6)
    }
    continue
   }
   const flash=exp(-t*3.9)*.57
   if(!strongest||strongest.power<flash)strongest={power:flash,x,color}
   c.globalAlpha=flash*.47
   c.drawImage(stars[shade],x-r*1.8,y-r*1.8,3.6*r,3.6*r)
   // A spherical shell with exponentially decaying velocity and falling embers.
   const drift=u=>r*1.19*(1-exp(-u*2.66))
   const radius=drift(t)
   for(const s of seeds){
    const fade=1-smooth(t,.42+s.f*.39,1.09+s.f*1.12)
    if(fade<=0)continue
    const k=1+s.z*.12
    const px=x+s.x*radius*k+t*t*5,py=y+s.y*radius*k+t*t*22
    const old=max(0,t-.095-.15*s.f)
    const ox=x+s.x*drift(old)*k+old*old*5,oy=y+s.y*drift(old)*k+old*old*22
    const flicker=.82+.18*sin(s.phase+24*t)
    c.strokeStyle=s.f<.23?'#ffe898':color
    c.globalAlpha=.8*fade*flicker
    c.lineWidth=.56+.52*s.f
    c.beginPath();c.moveTo(px,py);c.quadraticCurveTo((ox+px)/2,(py+oy)/2-(t-old)*t*6,ox,oy);c.stroke()
    const w=(4+5.5*s.f)*flicker
    c.globalAlpha=fade*.93
    c.drawImage(stars[s.f<.23?5:shade],px-w/2,py-w/2,w,w)
    if(s.f>.58&&t>.21){
     c.globalAlpha*=.66
     c.drawImage(stars[0],ox-2+sin(s.phase+t*9),oy-2,4,4)
    }
   }
  }
  c.restore()
  return frozen?null:strongest
 }

 // Rasterise the actual display face. Sampling the same glyphs for the
 // spark destinations keeps the final reveal registered on all devices.
 const face=tile(1200,396),ink=tile(1200,396)
 const gold=tile(1200,396),illuminated=tile(1344,540)
 const dust=[]
 let version=0
 let rect,w,h,ratio
 function glyphs(c){
  c.setTransform(1,0,-.118,1,22,0)
  c.font='900 255px "Winter Title","Songti TC",serif'
  c.textAlign='center';c.textBaseline='alphabetic'
  c.lineJoin='round'
 }
 function text(c,y,stroke,width){
  const words=Array.from(heading.textContent.trim())
  c.lineWidth=width||1
  if(stroke)c.strokeStyle=stroke
  for(let j=0;j<words.length;j++){
   const x=600+(j-(words.length-1)/2)*267
   if(stroke)c.strokeText(words[j],x,y)
   else c.fillText(words[j],x,y)
  }
 }
 function buildTitle(){
  for(const c of [ink,face,gold]){c.resetTransform();c.clearRect(0,0,1200,396)}
  glyphs(ink);ink.fillStyle='#fff';text(ink,289)
  glyphs(face)
  face.shadowBlur=33;face.shadowColor='#ff9d34'
  text(face,301,'#753305',16)
  face.shadowBlur=0
  text(face,302,'#371320',14)
  for(let y=300;y>289;y-=2)text(face,y,y%4?'#ad5720':'#dc8335',10)
  text(face,289,'#491b19',12);text(face,288,'#fff3b0',6)
  text(face,290,'#a75a20',3)
  const gradient=face.createLinearGradient(0,68,0,315)
  for(const [v,color] of [[0,'#ffd675'],[.18,'#fffef2'],[.43,'#ffeda2'],[.55,'#edab49'],[.77,'#ffd878'],[.96,'#fff6c1'],[1,'#ffc65b']])gradient.addColorStop(v,color)
  face.fillStyle=gradient;text(face,289)
  illuminated.clearRect(0,0,1344,540)
  illuminated.shadowColor='#ffad448f';illuminated.shadowBlur=40
  illuminated.drawImage(face.canvas,72,72)
  const pixels=ink.getImageData(0,0,1200,396).data
  dust.length=0;version++
  for(let y=25;y<365;y+=8){
   for(let x=28;x<1172;x+=8){
    if(pixels[(y*1200+x)*4+3]<130)continue
    dust.push({x:x/1200,y:y/396,m:rand(),angle:rand()*tau,delay:rand(),v:rand()})
   }
  }
 }
 document.fonts.load('900 88px "Winter Title"','聖誕快樂').catch(()=>{}).then(()=>{
  buildTitle()
  if(frozen&&time>0)requestPaint()
 })
 function resize(W,H,d,accelerated=false){
  w=W;h=H;ratio=d
  if(!accelerated){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  canvas.style.height=h+'px'
  rect=null
 }
 function glint(x,y,size,k){
  ctx.save();ctx.translate(x,y);ctx.globalAlpha=k
  ctx.globalCompositeOperation='lighter'
  ctx.drawImage(stars[0],-size,-size,size*2,size*2)
  for(const angle of [0,PI/2]){
   ctx.rotate(angle)
   ctx.drawImage(stars[5],-size*1.4,-size*.11,size*2.8,size*.22)
  }
  ctx.restore()
 }
 function draw(b,still,accelerated=false){
  if(!b&&!time)return
  frozen=still;time=still&&b?6:b
  if(!time){
   rect=null;ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);return
  }
  if(!version&&time>=1.25)buildTitle()
  if(!rect||!rect.width){
   const bounds=heading.getBoundingClientRect()
   rect={left:bounds.left,top:bounds.top,width:bounds.width,height:bounds.height,viewportWidth:w}
  }
  if(accelerated)return
  ctx.setTransform(ratio,0,0,ratio,0,0)
  ctx.clearRect(0,0,w,h)
  if(time<1.28)return
  const {left,top,width:tw,height:th}=rect
  const u=min(w/375,h/800)
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  if(time<4.54){
   for(const p of dust){
    const rise=smooth(time,1.27+p.delay*.88,2.54+p.delay*.59)
    if(!rise)continue
    const align=smooth(time,2.39+p.delay*.78,3.45+p.delay*.54)
    const fade=smooth(time,3.59+p.v*.3,4.36)
    const scatterX=left+tw*(.5+cos(p.angle)*p.m*.56)
    const scatterY=top+th*(.5+sin(p.angle)*p.m*1.34)
    const x=mix(mix(w*.67,scatterX,rise)+sin(rise*PI)*35*u*sin(p.angle),left+p.x*tw,align)
    const y=mix(mix(h*.69,scatterY,rise)-sin(rise*PI)*71*u,top+p.y*th,align)
    const r=(1.7+2.8*p.v)*u
    ctx.globalAlpha=(1-fade)*(.6+.36*sin(p.angle+time*6))*(.25+.75*rise)
    ctx.drawImage(stars[p.v>.7?5:0],x-r,y-r,r*2,r*2)
   }
  }
  ctx.restore()
  if(time<3.36)return
  ctx.save()
  const reveal=smooth(time,3.36,4.13)
  ctx.globalAlpha=reveal
  ctx.imageSmoothingQuality='medium'
  const margin=tw*72/1200
  ctx.drawImage(illuminated.canvas,left-margin,top-margin,tw+2*margin,th+2*margin)
  const sweep=(time-3.82)%6.4
  if(sweep<1.55&&sweep>0&&!still){
   const x=-180+sweep*1050
   gold.clearRect(0,0,1200,396)
   gold.globalCompositeOperation='source-over'
   gold.drawImage(ink.canvas,0,0)
   gold.globalCompositeOperation='source-in'
   const band=gold.createLinearGradient(x-146,0,x+146,116)
   band.addColorStop(0,'#fff0bf00');band.addColorStop(.5,'#fffff6ed');band.addColorStop(1,'#fffbca00')
   gold.fillStyle=band;gold.fillRect(0,0,1200,396)
   ctx.drawImage(gold.canvas,left,top,tw,th)
  }
  for(const [x,y,delay] of [[.139,.25,0],[.42,.61,.41],[.644,.217,.84],[.873,.72,1.28]]){
   const k=still?.48:exp(-(((time-4.16-delay+4.8)%4.8-.22)**2)*23)
   if(k>.02)glint(left+tw*x,top+th*y,(12+15*k)*u,k)
  }
  ctx.restore()
 }
 return {draw,resize,fireworks,shows,seeds,palette,dust,art:illuminated.canvas,mask:ink.canvas,get version(){return version},get rect(){return rect}}
}
