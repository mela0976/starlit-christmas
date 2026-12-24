'use strict'

// The backdrop is painted in a virtual 800-high camera frame. Cache the
// expensive geometry at device resolution and move the planes independently.
window.createLandscape = function(width, height, density) {
 const {sin, cos, min, max, PI, exp, floor, abs} = Math
 const unit=height/800, span=width/unit
 const left=-span/2-162, right=-left
 const d=min(2.6,unit*density,Math.sqrt(4800000/((right-left)*955)))
 let state=7117
 const random=()=> (state=state*16807%2147483647)/2147483647
 function plane(w=right-left,h=955,ratio=d) {
  const image=document.createElement('canvas')
  image.width=Math.ceil(w*ratio); image.height=Math.ceil(h*ratio)
  // Keep source bitmaps available if a GPU reset switches to Canvas 2D.
  const c=image.getContext('2d',{willReadFrequently:true})
  c.scale(ratio,ratio)
  if(w===right-left)c.translate(-left,0)
  return c
 }
 function gradient(c,x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
 }
 function ellipse(c,x,y,w,h,fill){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=fill;c.fill()
 }
 function haze(c,x,y,w,h,color){
  c.save();c.translate(x,y);c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  ellipse(c,0,0,1,1,g);c.restore()
 }
 function path(c,points){
  c.beginPath()
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
 }
 function fill(c,color,...xy){path(c,xy);c.fillStyle=color;c.fill()}
 function stroke(c,color,w,...xy){
  path(c,xy);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 const sky=plane(right-left,555)
 sky.fillStyle=gradient(sky,0,0,0,550,'#02071e','#0b1c42','#183969','#485e89','#aa8baa')
 sky.fillRect(left,0,right-left,555)
 haze(sky,-span*.28,140,305,265,'#4470be44')
 for(let i=0;i<span*1.65;i++){
  const x=random()*(right-left)+left,y=random()*455,k=random()**8
  if(k>.68)haze(sky,x,y,5,5,'#abcfff68')
  ellipse(sky,x,y,.29+.75*k,.29+.75*k,random()<.16?'#ffdc9cc7':'#e0f1ff9c')
  if(k>.88){
   stroke(sky,'#e3faff77',.5,x-3,y,x+3,y)
   stroke(sky,'#e3faff77',.5,x,y-4,x,y+4)
  }
 }
 // Moon and small maria, with two scales of atmospheric bloom.
 const moonX=-min(span*.326,392),moonY=111
 haze(sky,moonX,moonY,172,172,'#86c8ff55')
 haze(sky,moonX,moonY,79,79,'#b0dfffaa')
 haze(sky,moonX,moonY,45,45,'#f6f7ffea')
 ellipse(sky,moonX,moonY,24,24,gradient(sky,moonX-19,moonY-16,moonX+18,moonY+21,'#fffdfa','#f4f8ff','#bbdaf9'))
 for(let i=0;i<170;i++){
  const a=random()*PI*2,r=23*Math.sqrt(random())
  ellipse(sky,moonX+r*cos(a),moonY+r*sin(a),.3+random()*2.3,.4+random()*2,'#86a3dd19')
 }

 const ridge=plane(right-left,570)
 // Subdivide the mountain skyline and extend shaded snow gullies downhill.
 function mountains(base,amplitude,hue,lit){
  const pts=[]
  function split(x,y,X,Y,n){
   if(n===0){pts.push([x,y]);return}
   const mid=(x+X)*.5, m=(y+Y)*.5+(random()-.5)*(X-x)*.63
   split(x,y,mid,m,n-1);split(mid,m,X,Y,n-1)
  }
  let y=base
  for(let x=left;x<right;x+=100){
   const next=base-random()*amplitude
   split(x,y,x+100,next,6);y=next
  }
  fill(ridge,gradient(ridge,0,base-amplitude,0,510,hue,'#617baa'),left,530,...pts.flat(),right,530)
  for(let i=1;i<pts.length;i++){
   const [x,y]=pts[i-1],[X,Y]=pts[i],k=(base-y)*.7+6
   if(Y<y)fill(ridge,lit,x,y,X,Y,x-k*.52+random()*14,y+k*random())
  }
 }
 mountains(453,116,'#52659d','#c7e2fc62')
 mountains(469,90,'#243968','#b2caff42')
 haze(ridge,0,458,span,59,'#abbaf569')

 const land=plane()
 // Silhouettes are assembled from weighted boughs and smaller, snow-laden tips.
 function fir(c,x,y,h,depth){
  const w=h*(.126+.078*random()),lean=h*(random()-.5)*.12
  const ink=['#293f70','#162c53','#091d3d','#05142c'][depth]
  const blue=['#6580ad','#5572a0','#426198','#294674'][depth]
  const frost=['#839ac6','#819ed0','#87a7dc','#adcafa'][depth]
  stroke(c,ink,max(.75,h*.02),x,y,x+lean,y-h)
  const turns=depth<2?12:30
  c.lineCap='round'
  for(let j=turns;j>=1;j--){
   const f=j/turns,bx=x+lean*(1-f),by=y-h+h*f*.86
   for(const sign of [-1,1]){
    const dx=sign*w*(.04+.96*f**.82)*(.57+random()*.65)
    const droop=(.018+.055*random())*h
    if(depth<2){
     fill(c,ink,bx,by-h*.072,bx+dx,by+droop,bx,by+droop*.76)
     stroke(c,blue,.8,bx,by-h*.052,bx+dx,by+droop)
     continue
    }
    const count=10+floor(f*10)
    const stem=by-h*.04
    const sun=random()
    const shade=sun<.32?ink:blue
    const cover=random()>.24
    const rx=sign*h*.007
    fill(c,ink,bx,stem-h*.03,bx+dx*.8,by+droop,bx,by+h*.065)
    stroke(c,ink,h*.006,bx,stem,bx+dx*.6,by+droop*.8,bx+dx,by+droop)
    for(let k=0;k<=count;k++){
     const u=k/count,tx=bx+dx*u,ty=stem+(droop+h*.04)*sin(u*1.64)
     const l=h*(.009+random()*.049)*(1.4-u*.8)
     const tip=tx+sign*l*.68
     fill(c,ink,tx-rx,ty-h*.007,tip,ty+l*.18,tip,ty+l*.91,tx,ty+l*.4)
     for(let n=0;n<4;n++){
      const tail=tip+random()*rx*1.85
      const v=ty+l*(n/6)
      stroke(c,n>1?ink:shade,max(.48,h*.002),tx,v,tail,v+l*(random()*.39-.07))
     }
     if(cover&&k%5!==4){
      const rad=h*(.0015+random()*.0038)
      const z=ty+random()*rad
      stroke(c,blue,rad*2,tx,z,tx+rx*2,z+rad)
      stroke(c,sun<.67?frost:'#c1d6ff',rad,tx,z-rad,tx+rx*1.8,z)
     }
    }
   }
  }
 }
 for(let k=0;k<2;k++){
  for(let x=left;x<right;x+=6+random()*14){
   fir(ridge,x,484+k*12,(22+random()*58)*(1+k*.38),k)
  }
 }
 for(let x=left;x<right;x+=25+random()*41){
  const h=(85+random()*156)*min(1,.48+abs(x)/260)
  fir(land,x,496+random()*12,h,2)
 }
 for(const side of [-1,1]){
  const near=min(span*.46,470)
  for(let x=near;x<right;x+=40+random()*46)fir(land,side*x,526+random()*11,220+random()*195,3)
 }
 const snowStart=477
 function snowbank(y,amp,colors,offset){
  const edge=[]
  for(let x=left;x<=right+5;x+=4){
   const v=x+offset
   edge.push(x,y+amp*(.57*sin(v/111)+.33*cos(v/54)+.1*sin(v/23)))
  }
  fill(land,gradient(land,0,y-amp,0,y+88,...colors),...edge,right,956,left,956)
 }
 snowbank(snowStart,11,['#c3d8fa','#697eb2','#486297'],20)
 snowbank(509,16,['#92acdb','#475d91','#334473'],165)
 snowbank(564,18,['#a7bef0','#758bbc','#5971aa'],365)
 land.fillStyle=gradient(land,0,591,0,818,'#354e8300','#465992b1','#192d61','#0a183e')
 land.fillRect(left,586,right-left,370)
 haze(land,0,626,445,106,'#c0ceff82')
 haze(land,0,638,254,68,'#ffab7977')
 // Snow ripples are finer at the horizon.
 for(let i=0;i<span*13;i++){
  const z=random(),x=left+random()*(right-left),y=512+z*378
  stroke(land,i%3?'#d4eaff21':'#1e356525',.23+z*.56,x,y,x+random()*(1.7+z*7),y+.32*sin(x))
 }

 const cabinX=-min(span*.361,353),cabinY=500
 const size=min(1.35,max(.69,span/570))
 function chalet(c,x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);c.lineJoin='round';c.lineCap='round'
  haze(c,6,0,164,23,'#0c103ac9')
  haze(c,13,19,154,48,'#ffa04bcf')
  for(let i=0;i<3;i++){
   const xx=i*37-35
   fill(c,gradient(c,xx,0,xx+16,63,'#ffe7ab85','#ff984900'),xx-10,0,xx+10,0,xx+49,62,xx+8,62)
  }
  haze(c,14,18,105,38,'#ffb4517a')
  const wood=gradient(c,-80,-50,72,0,'#1b1830','#63362e','#321e29')
  fill(c,wood,-84,0,-84,-69,-31,-122,22,-68,22,0)
  fill(c,'#291b2c',22,0,22,-68,88,-81,88,-6)
  for(let n=0;n<11;n++){
   const Y=-4-n*6
   stroke(c,'#1f142090',2,-84,Y,22,Y,88,Y-8)
   stroke(c,'#c877464d',.9,-84,Y-1.7,22,Y-1.7,88,Y-9.7)
  }
  for(let n=0;n<60;n++){
   const xx=-80+random()*91,Y=-58+random()*52
   stroke(c,'#28112354',.7,xx,Y,xx+4+random()*7,Y)
  }
  // Recesses and beams just below the eaves.
  stroke(c,'#170f20',3,20,-62,20,-3)
  stroke(c,'#e69c555e',1.5,22,-62,22,-3)
  // Chimney and the snow cap.
  c.fillStyle='#392437';c.fillRect(39,-134,17,47)
  for(let j=0;j<5;j++)stroke(c,'#876562',1,39,-128+7*j,56,-128+7*j)
  stroke(c,'#162343',8,37,-133,59,-133)
  stroke(c,'#dbeafc',6,36,-137,59,-137)
  fill(c,'#121c38',-38,-123,34,-133,103,-76,28,-61)
  fill(c,gradient(c,22,-134,28,-74,'#d7ecff','#9cbce5','#6181b3'),-34,-130,34,-141,103,-84,29,-70)
  // A ridge of windblown powder, an exposed brick chimney and its cast shadow.
  fill(c,'#36557d66',38,-120,56,-121,89,-88,76,-86)
  fill(c,'#452b35',39,-145,55,-146,55,-121,39,-119)
  fill(c,'#241c32',55,-146,62,-143,62,-118,55,-121)
  for(let row=0;row<6;row++)stroke(c,'#795356',.75,40,-123-row*4,55,-125-row*4)
  stroke(c,'#19172e',6,38,-145,62,-145)
  stroke(c,'#e5efff',5,37,-149,62,-149)
  for(let j=0;j<45;j++){
   const u=random(),w=random()*7+2
   ellipse(c,28+73*u,-72-13*u,w,w*.61,'#9dbdea')
  }
  stroke(c,'#341d2b',10,-94,-61,-31,-122,31,-62)
  stroke(c,'#b4d1f6',10,-97,-69,-31,-130,31,-70)
  stroke(c,'#e0f1ff',3,-98,-73,-31,-134,32,-74)
  for(let j=0;j<=19;j++){
   const x=-91+6*j,Y=-67-58*(1-abs(x+31)/60)
   if(j%2===0){haze(c,x,Y+6,11,11,'#ff9135ad');ellipse(c,x,Y+6,1.6,1.6,'#fff7bf')}
  }
  for(let j=0;j<12;j++){
   const xx=30+6*j,yy=-63-j
   stroke(c,'#c8edffaf',1.5,xx,yy,xx,yy+random()*8)
   haze(c,xx,yy+3,9,9,'#ff7d3088');ellipse(c,xx,yy+3,1.2,1.2,'#fff7b9')
  }
  function windowPane(x,y,w,h){
   haze(c,x,y,1.95*w,1.62*h,'#ff7a18c9')
   c.fillStyle='#361e25';c.fillRect(x-w/2-3,y-h/2-3,w+6,h+6)
   c.fillStyle=gradient(c,x,y-h/2,x,y+h/2,'#ff952b','#fff7ba','#ffc551')
   c.fillRect(x-w/2,y-h/2,w,h)
   stroke(c,'#914129',1.8,x,y-h/2,x,y+h/2)
   stroke(c,'#8c3920',1.8,x-w/2,y-h*.12,x+w/2,y-h*.12)
   stroke(c,'#ffdfad',2,x-w/2-3,y+h/2+3,x+w/2+3,y+h/2+3)
   haze(c,x,y,w*1.14,h,'#fff38e91')
   c.save();c.globalCompositeOperation='lighter'
   haze(c,x,y,2.1*w,1.32*h,'#ff92233a')
   c.restore()
  }
  windowPane(-31,-84,15,18)
  windowPane(-62,-35,22,26);windowPane(0,-35,23,26)
  windowPane(41,-37,14,24);windowPane(72,-41,14,24)
  c.fillStyle='#211724';c.fillRect(-43,-51,24,49);windowPane(-31,-34,12,17)
  stroke(c,'#bfd3ef',5,-83,-2,-45,1,-8,-3,22,0,87,-6)
  stroke(c,'#2d1828',4,-49,0,-13,0)
  stroke(c,'#b3c2dd',3,-52,2,-10,2)
  stroke(c,'#604454',3,-54,5,-8,5)
  stroke(c,'#e4d2c9',2,-56,7,-6,7)
  for(const X of [-47,-15]){
   stroke(c,'#301621',3,X,-54,X,1)
   stroke(c,'#be7842',1,X+1,-48,X+1,0)
   haze(c,X,-36,13,19,'#ff772bb8')
   ellipse(c,X,-36,1.8,3.1,'#fffba5')
  }
  fill(c,'#351528',-55,-47,-31,-65,-7,-47)
  stroke(c,'#f8eddf',3,-56,-49,-31,-67,-6,-49)
  for(let i=0;i<17;i++){
   const a=i*2*PI/17
   ellipse(c,-31+5*cos(a),-36+5*sin(a),1.6,1.6,i%4?'#283727':'#be3720')
  }
  haze(c,-25,-40,122,76,'#ff81312f')
  c.restore()
 }
 chalet(land,cabinX,cabinY,size)
 // Low fence and snow drifts give the approach to the cabin a scale reference.
 for(let i=0;i<9;i++){
  const x=cabinX-154+i*27,y=540+7*sin(i*.38)
  haze(land,x+11,y+1,39,4,'#0e1f4b79')
  stroke(land,'#282338',4,x,y-11,x+27,y-12)
  stroke(land,'#d4e3fd',2,x,y-14,x+27,y-15)
  stroke(land,'#392b3b',5,x,y+2,x,y-21)
  ellipse(land,x,y-21,4,2.6,'#e7eaff')
 }
 for(let i=0;i<25;i++){
  const x=cabinX+125+i*13
  const y=550+i*3
  if(x>-40)break
  ellipse(land,x,y,3,.8,'#4b5281')
 }
 for(let side of [-1,1]){
  for(let x=min(span*.5+59,564);x<right;x+=110){
   const y=575+random()*40
   haze(land,side*x,y,120,11,'#101b46c0')
   fir(land,side*x,y,253+random()*105,3)
   ellipse(land,side*x,y,13,2.4,'#a0b8d9')
  }
 }

 // A meandering lantern trail at the far edge of the clearing.
 if(span>710)for(let i=0;i<6;i++){
  const u=i/5,x=min(span*.35,470)-u*192,y=555-u*74-14*sin(u*PI),r=1-.67*u
  haze(land,x,y,79*r,8*r,'#314273be')
  haze(land,x,y,56*r,13*r,'#ffc177ce')
  stroke(land,'#251b32',3.6*r,x,y,x,y-36*r)
  fill(land,'#100e23',x-6*r,y-35*r,x+6*r,y-35*r,x+8*r,y-54*r,x-8*r,y-54*r)
  fill(land,'#ffe897',x-4*r,y-37*r,x+4*r,y-37*r,x+5*r,y-50*r,x-5*r,y-50*r)
  fill(land,'#22203b',x-11*r,y-52*r,x,y-64*r,x+11*r,y-52*r)
  stroke(land,'#b0cde5',1.8*r,x-10*r,y-53*r,x,y-64*r,x+10*r,y-53*r)
  haze(land,x,y-44*r,31*r,32*r,'#ff9a36d9')
  ellipse(land,x,y-44*r,2*r,5*r,'#fff7c2')
 }
 // Two spectral curtains. Each strip has a tall diffuse halo and a fine bright hem.
 function curtain(colors){
  const c=plane(8,320,1)
  const g=c.createLinearGradient(0,0,0,320)
  for(const [at,color] of colors)g.addColorStop(at,color)
  c.fillStyle=g;c.fillRect(0,0,8,320)
  return c.canvas
 }
 const green=curtain([[0,'#886eff00'],[.25,'#847dff20'],[.6,'#32ddbe68'],[.82,'#13ed99c9'],[.89,'#6bff9ed2'],[.94,'#12ab824b'],[1,'#2d9cc100']])
 const blue=curtain([[0,'#3126b900'],[.4,'#9573f226'],[.8,'#607eff66'],[.89,'#74aaff52'],[1,'#69d9ff00']])
 const veil=plane(Math.ceil(span/2),228,1)
 let veilTime=-100
 function aurora(t){
  if(t>=veilTime&&t-veilTime<.045)return
  veilTime=t
  const c=veil
  c.clearRect(0,0,span,456)
  const step=2
  for(let j=0;j<2;j++){
   for(let x=0;x<span;x+=step){
    const z=x-span*.5,phase=z/154+t*.15+j*1.9
    const knot=phase+.44*sin(phase*1.8+t*.17)+.19*sin(z/51-t*.24)
    const y=266+62*sin(knot)+26*cos(phase*2.2)-j*43
    const h=210+57*cos(knot*.8)+26*sin(z/24+t*.3)
    const rays=.84+.045*cos(z*.35+t*.24)+.085*sin(z*.144-knot)+.028*cos(z*.74+knot)
    c.globalAlpha=(.48+.27*cos(knot*1.75-.7)+.14*sin(z/61+t*.19))*rays
    c.drawImage(j?blue:green,x/2,(y-.87*h)/2,1,h/2)
   }
  }
  c.globalAlpha=1
 }
 const flakes=Array.from({length:min(440,span*.4)},()=>[random(),random(),random()**2])
 const smoke=plane(96,96,1);haze(smoke,48,48,48,48,'#e4f2ff65')
 const crystal=plane(48,48,1);haze(crystal,24,24,24,24,'#ecfafffa')
 function draw(c,t,far,close,end,finale){
  c.save();c.setTransform(density*unit,0,0,density*unit,width*density/2,0)
  const pan=12*far-121*close+115*end, up=-13*far-102*close+99*end
  const paintLayer=(p,s)=>c.drawImage(p.canvas,left+pan*s,up*s,p.canvas.width/d,p.canvas.height/d)
  paintLayer(sky,.2)
  aurora(t)
  c.globalCompositeOperation='lighter';c.drawImage(veil.canvas,-span/2,up*.18,span,456)
  c.globalCompositeOperation='source-over'
  const illumination=finale(c,span)
  paintLayer(ridge,.5)
  paintLayer(land,1)
  const night=c.createLinearGradient(0,235,0,610)
  night.addColorStop(0,'#0a1a4300');night.addColorStop(.56,'#09193038');night.addColorStop(1,'#03133700')
  c.fillStyle=night;c.fillRect(-span/2,235,span,380)
  const chimneyX=cabinX+pan+47*size, chimneyY=cabinY+up-148*size
  for(let i=0;i<22;i++){
   const f=(t*.13+i/22)%1,w=size*(12+f*54)
   const x=chimneyX+47*f*f+sin(t*.95-5*f)*f*12
   c.globalAlpha=(1-f)*.4
   c.drawImage(smoke.canvas,x-w*.5,chimneyY-f*126-w*.5,w,w)
  }
  c.globalCompositeOperation='lighter'
  c.globalAlpha=.43+.13*sin(t*2.1)
  haze(c,cabinX+pan,cabinY+up,98*size,40*size,'#ff8e413a')
  c.globalAlpha=1
  const treeY=610+far*32-close*74+end*46
  haze(c,0,treeY,238,57,'#ffad5b2e')
  if(illumination) {
   c.globalAlpha=illumination.power
   haze(c,illumination.x,treeY,355,154,illumination.color)
   c.fillStyle=illumination.color;c.globalAlpha*=.11;c.fillRect(-span/2,0,span,800)
  }
  for(const [x,y,k] of flakes){
   c.globalAlpha=.44+.2*k
   const xx=x*(span+90)-span/2-45+sin(t*.47+x*77)*(10+k*10)+pan*.28
   const yy=(y*820+t*(7+24*k))%820-10
   const r=.95+k*3.4
   c.drawImage(crystal.canvas,xx-r,yy-r,r*2,r*2)
  }
  c.restore()
 }
 draw.layers={skyMap:sky.canvas,ridgeMap:ridge.canvas,landMap:land.canvas,cabin:[cabinX,cabinY,size]}
 return draw
}
