import * as T from 'three'
const TAU=Math.PI*2,{sin,cos,pow}=Math
const v=(...args)=>new T.Vector3(...args)
const mix=T.MathUtils.lerp
const smooth=(x,a,b)=>T.MathUtils.smootherstep(x,a,b)

window.createWinter=function(surface){
 const gpu=new T.WebGLRenderer({canvas:surface,alpha:true,antialias:true})
 const world=new T.Scene(),camera=new T.PerspectiveCamera(45,1,5,3000)
 let seed=27
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function add(parent,obj,x=0,y=0,z=0){
  parent.add(obj);obj.position.set(x,y,z);return obj
 }
 const group=(parent,...p)=>add(parent,new T.Group(),...p)
 const mesh=(parent,geo,material,...p)=>add(parent,new T.Mesh(geo,material),...p)
 const finish=(color,shine=30)=>new T.MeshPhongMaterial({color,shininess:shine,specular:0x66554a})
 const hemi=add(world,new T.HemisphereLight(0xb7d9ff,0x986177,1.15))
 add(world,new T.DirectionalLight(0xfff1ca,2.1),4,7,6)
 add(world,new T.DirectionalLight(0x78caff,2),-4,4,-3)
 const warm=add(world,new T.PointLight(0xffbc51,0,400),0,100,220)
 const burst=add(world,new T.PointLight(0xffc251,0,260))
 const trunk=mesh(world,new T.CylinderGeometry(3,15,410,12),finish(0x301811),0,205)
 // Tapered sprays of needles in radial whorls, packed into one static draw.
 const verts=[],colors=[]
 function blade(p,q,w,c,f){
  verts.push(p.x-w.x,p.y-w.y,p.z-w.z,p.x+w.x,p.y+w.y,p.z+w.z,q.x,q.y,q.z)
  for(const k of [.26,.46,f])colors.push(c.r*k,c.g*k,c.b*k)
 }
 const palette=[0x1b7251,0x247856,0x146344,0x42875d,0x17635b].map(n=>new T.Color(n))
 const axis=v(0,1,0)
 for(let row=0;row<27;row++){
  const t=row/26,r=10+143*pow(t,.92),count=7+Math.floor(14*t)
  for(let b=0;b<count;b++){
   const a=b*TAU/count+row*2.4+rand()*.14
   const out=v(sin(a),0,cos(a)),side=v(cos(a),0,-sin(a))
   const start=v(0,405-t*339+rand()*9,0),length=r*(.84+.19*rand())
   const branch=f=>start.clone().addScaledVector(out,f*length).addScaledVector(axis,(-48*t+11)*f+17*f*f*f)
   for(let j=0;j<17;j++){
    const f=j/17,p=branch(f)
    blade(p,branch(f+.11),side.clone().multiplyScalar(2),palette[2],.6)
    for(const sign of [-1,1]){
     const d=out.clone().multiplyScalar(.57).addScaledVector(side,sign*(.34+rand()*.55)).addScaledVector(axis,rand()*.62-.13)
     const len=(.32+t*.78)*(1-f*.52)*(19+rand()*21)
     const tint=palette[Math.floor(rand()*palette.length)]
     const lateral=v().crossVectors(axis,d).normalize()
     blade(p,p.clone().addScaledVector(d,len),lateral.clone().multiplyScalar(2.5),tint,.72)
     for(let k=0;k<10;k++){
      const base=p.clone().addScaledVector(d,len*k/10)
      const tip=base.clone().addScaledVector(d,4+rand()*6).addScaledVector(lateral,(k%2?1:-1)*(3+rand()*6)).addScaledVector(axis,rand()*8-2)
      const width=lateral.clone().multiplyScalar(1.35).addScaledVector(axis,rand()*1.5-1)
      blade(base,tip,width,tint,(.56+f*.7)*(.65+rand()*.75))
     }
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const foliage=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 mesh(world,geo,foliage)
 verts.length=colors.length=0
 // A small procedurally painted studio panorama for moving specular reflections.
 const pano=document.createElement('canvas')
 pano.width=512;pano.height=256
 const ctx=pano.getContext('2d')
 const sky=ctx.createLinearGradient(0,0,0,256)
 ;['#577ca1','#222137','#070611','#bf8b70','#211c34'].forEach((s,i)=>sky.addColorStop(i/4,s))
 ctx.fillStyle=sky;ctx.fillRect(0,0,512,256)
 for(let i=0;i<50;i++){
  ctx.fillStyle=i%3?'#fffadd':'#9edcff'
  ctx.fillRect(rand()*512,40+rand()*106,3+rand()*13,4+rand()*20)
 }
 const env=new T.CanvasTexture(pano)
 env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace
 const metal=color=>new T.MeshStandardMaterial({color,envMap:env,envMapIntensity:2.5,metalness:.74,roughness:.17})
 const gold=metal(0xffba3a)
 const ball=new T.SphereGeometry(1,24,16)
 const dummy=new T.Object3D()
 function instance(batch,i,x,y,z,size,color){
  dummy.position.set(x,y,z);dummy.scale.setScalar(size);dummy.updateMatrix()
  batch.setMatrixAt(i,dummy.matrix)
  if(color!==undefined)batch.setColorAt(i,new T.Color(color))
 }
 const ornaments=add(world,new T.InstancedMesh(ball,metal(0xffffff),82))
 const caps=add(world,new T.InstancedMesh(new T.CylinderGeometry(.28,.32,.38,10),gold,82))
 for(let i=0;i<82;i++){
  const t=Math.sqrt((i+.6)/82),a=i*2.39996+rand()*.25,r=24+135*t
  const x=sin(a)*r,y=405-351*t,z=cos(a)*r,size=(.56+.46*t)*(7+rand()*5)
  instance(ornaments,i,x,y,z,size,[0xf60a20,0xff9c13,0x186ecc,0xffdb77,0xc40044,0xf32120,0xdcdffa][i%7])
  instance(caps,i,x,y+size,z,size)
 }
 function radial(){
  const img=document.createElement('canvas');img.width=img.height=128
  const c=img.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
  ;[1,.52,.23,.08,0].forEach((a,i)=>g.addColorStop(i/4,'rgba(255,255,255,'+a+')'))
  c.fillStyle=g;c.fillRect(0,0,128,128)
  return new T.CanvasTexture(img)
 }
 const halo=radial()
 function shine(parent,color,size,...pos){
  const sprite=add(parent,new T.Sprite(new T.SpriteMaterial({map:halo,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),...pos)
  sprite.scale.setScalar(size);return sprite
 }
 function shadow(x,z,w,h){
  const s=mesh(world,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:halo,color:0x08091e,transparent:true,opacity:.92,depthWrite:false}),x,0,z)
  s.rotation.x=-Math.PI/2
 }
 shadow(0,0,680,510)
 const bulbs=[],cord=[]
 for(let j=0;j<=480;j++){
  const t=j/480,a=t*TAU*7.4,r=27+145*t
  const p=v(sin(a)*r,408-362*t+10*sin(a*2),cos(a)*r)
  cord.push(p)
  if(!bulbs.length||bulbs.at(-1).distanceTo(p)>13)bulbs.push(p)
 }
 mesh(world,new T.TubeGeometry(new T.CatmullRomCurve3(cord),600,.82,5,false),finish(0x32412b))
 const lamps=add(world,new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshBasicMaterial(),bulbs.length))
 const lightColors=bulbs.map((p,i)=>{
  instance(lamps,i,p.x,p.y,p.z,3.65,0x302530)
  return new T.Color([0xff5745,0xffde72,0x75eaff,0xff93db,0xffeda6,0x6bff9b][i%6])
 })
 function points(count,size){
  const g=new T.BufferGeometry()
  for(const attr of ['position','color'])g.setAttribute(attr,new T.BufferAttribute(new Float32Array(count*3),3))
  const obj=add(world,new T.Points(g,new T.PointsMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,vertexColors:true,depthWrite:false,size})))
  obj.frustumCulled=false
  return obj
 }
 const glows=points(bulbs.length,52)
 bulbs.forEach((p,i)=>glows.geometry.attributes.position.setXYZ(i,p.x,p.y,p.z))
 const sparkle=points(185,12)
 const flakes=points(460,5)
 for(let i=0;i<460;i++){
  flakes.geometry.attributes.position.setXYZ(i,rand()*1800-900,rand()*1250-250,rand()*920-500)
  flakes.geometry.attributes.color.setXYZ(i,.72,.86,1)
 }
 const star=group(world)
 const shape=new T.Shape()
 for(let i=0;i<10;i++){
  const a=i*TAU/10,r=i%2?12:25
  shape[i?'lineTo':'moveTo'](sin(a)*r,cos(a)*r)
 }
 shape.closePath()
 const face=finish(0xffcb37,48);face.emissive.setHex(0xff9c17)
 mesh(star,new T.ExtrudeGeometry(shape,{depth:6,bevelThickness:2.5,bevelSize:2.4,bevelSegments:3}),[face,gold],0,0,-3)
 const aura=shine(world,0xffad31,128)
 const flare=group(world)
 const beams=[0,Math.PI/2].map(angle=>{
  const beam=shine(flare,0xffefaf,1)
  beam.material.rotation=angle
  return beam
 })
 const cube=new T.BoxGeometry()
 function block(parent,material,w,h,d,x,y,z){
  const obj=mesh(parent,cube,material,x,y,z);obj.scale.set(w,h,d);return obj
 }
 function gift(x,z,size,color,yaw,main=false){
  const base=group(world,x,1,z),paper=finish(color,55)
  base.rotation.y=yaw;base.scale.setScalar(size)
  shadow(x,z,180*size,185*size)
  for(const sign of [-1,1]){
   block(base,paper,80,61,3,0,31,sign*38.5)
   block(base,paper,3,61,74,sign*38.5,31,0)
  }
  for(const sign of [-1,1]){
   block(base,gold,14,61,1,0,31,sign*40)
   block(base,gold,1,61,14,sign*40,31,0)
  }
  block(base,paper,79,1,79,0,2,0)
  const lid=group(base,0,65,0)
  block(lid,paper,86,17,86,0,0,0)
  block(lid,gold,15,18,87,0,0,0)
  block(lid,gold,87,18,15,0,0,0)
  for(const sign of [-1,1]){
   const loop=mesh(lid,new T.TorusGeometry(12,2.75,10,36),gold,sign*12,18,0)
   loop.scale.set(1.22,.69,1);loop.rotation.z=sign*.55
  }
  if(main){
   const tag=document.createElement('canvas');tag.width=320;tag.height=144
   const c=tag.getContext('2d')
   c.fillStyle='#ffe1a3';c.beginPath();c.roundRect(0,0,320,144,22);c.fill()
   c.textAlign='center';c.fillStyle='#8b1813';c.font='bold 78px serif';c.fillText('送給你',160,99)
   const map=new T.CanvasTexture(tag);map.colorSpace=T.SRGBColorSpace
   mesh(base,new T.PlaneGeometry(68,31),new T.MeshBasicMaterial({map,transparent:true}),0,29,41)
  }
  return {base,lid}
 }
 gift(-102,139,.75,0x095b41,-.36)
 gift(-68,187,.44,0xff9425,.34)
 gift(19,156,.7,0x172a60,-.33)
 const {base,lid}=gift(94,158,.94,0xb60713,-.16,true)
 const lining=mesh(base,new T.PlaneGeometry(74,74),new T.MeshBasicMaterial({color:0xffdb80}),0,57,0)
 lining.rotation.x=-Math.PI/2
 const flash=shine(world,0xffcc64,1,94,70,160)
 const flight=new T.CatmullRomCurve3([v(-28,29,214),v(-85,92,216),v(27,194,206),v(92,294,100),v(15,416,68),v(0,486,0),v(0,466,0)])
 const trail=Array.from({length:185},()=>[rand()*TAU,rand(),rand(),rand()])
 const pathTime=x=>x*x*(3-2*x)
 const col=new T.Color()
 const projected=v()
 function place(button,pos,radius,w,h){
  projected.copy(pos).project(camera)
  button.style.left=(projected.x+1)*w/2+'px'
  button.style.top=(1-projected.y)*h/2+'px'
  const depth=-projected.copy(pos).applyMatrix4(camera.matrixWorldInverse).z
  button.style.setProperty('--size',Math.max(52,camera.projectionMatrix.elements[5]*h*radius/depth)+'px')
 }
 function draw({a,b,t,W,H,stage,clear,scale}){
  const flightTime=pathTime(T.MathUtils.clamp((a-.12)/2.02,0,1))
  const far=smooth(a,0,2.24),close=smooth(a,3.1,4.6),end=smooth(b,.77,2.76)
  const drift=.009*sin(t*.72)
  const yaw=-.08+.39*sin(far*Math.PI)-.20*close+.20*end+drift
  const pitch=.16-.084*far+.16*close-.13*end
  const distance=750+287*far-402*close+465*end
  const finalZoom=Math.min(.74,(.755*H-clear-16)/(505*scale))
  const zoom=scale*(1.16-.22*far+.51*close-(1.45-Math.max(.19,finalZoom))*end)
  const focus=v(12+close*55-end*67,0,close*103-end*103)
  camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(distance).add(focus)
  camera.lookAt(focus)
  camera.fov=2*Math.atan(H/(2*zoom*distance))*180/Math.PI
  camera.setViewOffset(W,H,0,H*(.5-(.71+.063*far-.039*close+.02*end)),W,H)
  camera.updateMatrixWorld()
  flight.getPointAt(flightTime,star.position)
  star.position.y+=sin(t*2.3)*2.1
  star.rotation.y=.32*sin(t*1.8)+flightTime*TAU*2
  star.rotation.z=.15*cos(t*1.3)*(1-far)+.55*sin(flightTime*TAU)
  const pulse=sin(Math.PI*smooth(a,1.87,2.54))
  star.scale.setScalar(1+.24*pulse+.08*sin(Math.PI*smooth(a,0,.36)))
  aura.position.copy(star.position);aura.scale.setScalar(132+pulse*131+11*sin(t*3))
  flare.position.copy(star.position);flare.position.z+=9
  for(const beam of beams)beam.scale.set(94+205*pulse,3+8*pulse,1)
  face.emissiveIntensity=.55+.2*sin(t*2)+pulse
  warm.position.copy(star.position);warm.position.z+=36;warm.intensity=13000+25000*pulse
  hemi.intensity=.97+smooth(a,1.9,3)*.68
  foliage.color.setScalar(.53+.55*smooth(a,1.9,3))
  const glow=glows.geometry.attributes.color
  bulbs.forEach((p,i)=>{
   const start=1.88+(422-p.y)*.0025
   const bright=smooth(a,start,start+.28)
   const k=bright*(.77+.23*sin(t*3.2+i*5))
   col.copy(lightColors[i]).multiplyScalar(k)
   glow.setXYZ(i,col.r*.68,col.g*.68,col.b*.68)
   col.addScalar(.014+.14*k);lamps.setColorAt(i,col)
  })
  lamps.instanceColor.needsUpdate=glow.needsUpdate=true
  const spring=smooth(b,.32,1.58)
  const bounce=sin(Math.PI*smooth(b,1.58,1.91))
  base.rotation.z=.055*sin(36*b)*sin(Math.PI*smooth(b,0,.43))
  base.scale.y=.94-.1*sin(Math.PI*smooth(b,.08,.44))+.06*sin(Math.PI*smooth(b,.44,.72))
  lid.position.set(87*spring,65-53*spring+145*4*spring*(1-spring)+10*bounce,30*spring)
  lid.rotation.set(-TAU*spring,0,-.5*sin(spring*Math.PI)+.13*bounce)
  const pop=smooth(b,.29,.61)*(1-smooth(b,.72,1.92))
  burst.position.set(94,81,163);burst.intensity=23000*pop
  flash.scale.setScalar(.01+pop*215);flash.visible=pop>0
  const sparks=sparkle.geometry.attributes
  const q=v()
  trail.forEach(([angle,speed,delay,offset],i)=>{
   let power
   if(b>0){
    const u=Math.max(0,b-.37-delay*.41)
    q.set(94+cos(angle)*speed*u*166,69+u*(210+145*offset)-143*u*u,161+sin(angle)*speed*u*127)
    power=smooth(u,0,.08)*(1-smooth(u,1,2.08))*smooth(q.y,0,45)
   }else{
    const f=Math.max(0,flightTime-delay*.205)
    flight.getPointAt(f,q)
    q.x+=cos(angle)*speed*delay*30;q.y-=offset*delay*37;q.z+=sin(angle)*19
    power=smooth(a,.11,.4)*(1-smooth(a,1.82,2.32))*(1-delay*.7)
   }
   power*=1.3+.65*sin(i+t*10)
   sparks.position.setXYZ(i,q.x,q.y,q.z)
   sparks.color.setXYZ(i,power,power*.71,power*.22)
  })
  sparks.position.needsUpdate=sparks.color.needsUpdate=true
  sparkle.visible=(a>0&&a<2.34)||(b>0&&b<2.8)
  flakes.position.x=sin(t*.38)*16
  const snow=flakes.geometry.attributes.position
  for(let i=0;i<snow.count;i++)snow.setY(i,((i*79.63-t*(13+i%15))%1100+1100)%1100-225)
  snow.needsUpdate=true
  if(stage===0)place(document.getElementById('star'),v(-28,29,214),35,W,H)
  if(stage===2)place(document.getElementById('gift'),v(89,39,196),45,W,H)
  gpu.render(world,camera)
 }
 return {draw,resize(w,h,dpr){
  gpu.setPixelRatio(Math.min(dpr,1.65,Math.sqrt(2450000/(w*h))))
  gpu.setSize(w,h,false)
 }}
}
