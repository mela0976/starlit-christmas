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
 for(let row=0;row<24;row++){
  const t=row/23,r=9+147*pow(t,1.1),count=6+Math.floor(13*t)
  for(let b=0;b<count;b++){
   const a=b*TAU/count+row*2.4+rand()*.14
   const out=v(sin(a),0,cos(a)),side=v(cos(a),0,-sin(a))
   const start=v(0,411-t*345+rand()*14,0),length=r*(.83+.27*rand())
   const branch=f=>start.clone().addScaledVector(out,f*length).addScaledVector(axis,(-58*t+9)*f+24*f*f*f)
   for(let j=0;j<16;j++){
    const f=j/16,p=branch(f)
    blade(p,branch(f+.11),side.clone().multiplyScalar(2),palette[2],.6)
    for(const sign of [-1,1]){
     const d=out.clone().multiplyScalar(.57).addScaledVector(side,sign*(.34+rand()*.55)).addScaledVector(axis,rand()*.72-.24)
     const len=(.37+t*.82)*(1-f*.52)*(19+rand()*21)
     const tint=palette[Math.floor(rand()*palette.length)]
     const lateral=v().crossVectors(axis,d).normalize()
     blade(p,p.clone().addScaledVector(d,len),lateral.clone().multiplyScalar(2.5),tint,.72)
     for(let k=0;k<11;k++){
      const base=p.clone().addScaledVector(d,len*k/11)
      const tip=base.clone().addScaledVector(d,4+rand()*6).addScaledVector(lateral,(k%2?1:-1)*(3+rand()*6)).addScaledVector(axis,rand()*8-2)
      const width=lateral.clone().multiplyScalar(1.02).addScaledVector(axis,rand()*1.5-1)
      blade(base,tip,width,tint,(.56+f*.7)*(.65+rand()*.75))
     }
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 // Use canopy depth, moon direction and the moving star to shade each spray.
 const lightState={starPos:{value:v()},charge:{value:0},giftPower:{value:0}}
 const foliage=new T.ShaderMaterial({
  side:T.DoubleSide,vertexColors:true,uniforms:lightState,
  vertexShader:`
   attribute vec3 bulbTint;
   uniform vec3 starPos;
   uniform float charge,giftPower;
   varying vec3 needle;
   void main(){
    vec3 p=position;
    float radius=22.+.38*(420.-p.y);
    float outer=smoothstep(.43,1.08,length(p.xz)/radius);
    float moon=clamp(.48-.52*p.x/radius+.12*sin(.17*p.y),0.,1.);
    float lit=smoothstep(p.y-34.,p.y+10.,charge);
    vec3 d=p-starPos;
    vec3 box=p-vec3(94.,90.,160.);
    float hot=13000./(1400.+dot(d,d))+giftPower*21000./(2400.+dot(box,box));
    vec3 light=vec3(.042,.056,.105)+outer*vec3(.45,.74,1.74)*moon;
    light+=lit*vec3(.86,.58,.21)*outer;
    light+=hot*vec3(2.9,1.15,.31);
    needle=(color+vec3(.031,.012,.022))*light*(.19+.81*outer);
    needle+=bulbTint*lit*(.06+color.g);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   varying vec3 needle;
   void main(){
    gl_FragColor=vec4(needle,1.);
    #include <colorspace_fragment>
   }`
 })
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
 // Reflect soft point sources and the pale snow in the lacquered globes.
 const mirror=new T.ShaderMaterial({
  uniforms:lightState,
  vertexShader:`
   varying vec3 N,P,tint;
   void main(){
    N=normalize(mat3(instanceMatrix)*normal);
    P=(instanceMatrix*vec4(position,1.)).xyz;
    tint=instanceColor;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
  fragmentShader:`
   uniform vec3 starPos;
   uniform float charge,giftPower;
   varying vec3 N,P,tint;
   float glint(vec3 r,vec3 lamp){
    float f=max(0.,dot(r,normalize(lamp)));
    return pow(f,13.)*.52+pow(f,98.)*3.6;
   }
   void main(){
    vec3 n=normalize(N),eye=normalize(cameraPosition-P);
    vec3 r=reflect(-eye,n);
    float rim=pow(1.-max(dot(n,eye),0.),3.);
    float lamps=glint(r,vec3(-.88,.54,.22))+glint(r,vec3(.8,.6,.3))
      +glint(r,vec3(.18,.23,.97))+glint(r,vec3(-.34,-.72,.55));
    vec3 delta=starPos-P;
    float hot=8500./(2500.+dot(delta,delta));
    float glow=smoothstep(P.y-25.,P.y+20.,charge);
    vec3 col=tint*(.021+.085*r.y*r.y+.13*glow+hot*.15);
    col+=vec3(.45,.65,1.)*glint(r,vec3(-.42,.8,-.44))*.55;
    col+=lamps*(tint*1.05+vec3(.057,.031,.012))*(.76+.24*glow);
    col+=glint(r,delta)*hot*vec3(1.,.69,.28);
    col+=rim*(vec3(.11,.13,.24)+tint*.65);
    col+=giftPower*vec3(.96,.45,.12)*max(0.,1.-distance(P,vec3(94.,86.,165.))/165.);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 const ornaments=add(world,new T.InstancedMesh(ball,mirror,64))
 const caps=add(world,new T.InstancedMesh(new T.CylinderGeometry(.28,.32,.38,10),gold,64))
 for(let i=0;i<64;i++){
  const t=Math.sqrt((i+.6)/64),a=i*2.39996+rand()*.66,r=18+139*t
  const x=sin(a)*r,y=405-351*t,z=cos(a)*r,size=(.59+.45*t)*(8+rand()*5)
  instance(ornaments,i,x,y,z,size,[0xd80008,0xf18205,0x01265a,0xf89b18,0x8f0057,0xe9000a,0xa9a8a6][i%7])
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
  const t=j/480,a=t*TAU*5.65,r=17+149*t
  const p=v(sin(a)*r,418-374*t+7*sin(a*2+.7),cos(a)*r)
  cord.push(p)
  if(!bulbs.length||bulbs.at(-1).distanceTo(p)>17)bulbs.push(p)
 }
 mesh(world,new T.TubeGeometry(new T.CatmullRomCurve3(cord),600,.82,5,false),finish(0x32412b))
 const lamps=add(world,new T.InstancedMesh(new T.SphereGeometry(1,9,6),new T.MeshBasicMaterial(),bulbs.length))
 const lightColors=bulbs.map((p,i)=>{
  instance(lamps,i,p.x,p.y,p.z,3.65,0x302530)
  return new T.Color([0xff5745,0xffde72,0x75eaff,0xff93db,0xffeda6,0x6bff9b][i%6])
 })
 // Bake only the nearby bulbs into the needle vertices, once at startup.
 const tint=new Float32Array(geo.attributes.position.count*3)
 const probe=v()
 for(let i=0;i<tint.length;i+=9){
  probe.fromBufferAttribute(geo.attributes.position,i/3)
  if(Math.hypot(probe.x,probe.z)<.35*(420-probe.y)-30)continue
  for(let j=0;j<bulbs.length;j++){
   const lamp=bulbs[j]
   if(Math.abs(lamp.y-probe.y)>36)continue
   const d=lamp.distanceToSquared(probe)
   if(d>1296)continue
   const k=(1-d/1296)**3*1.3
   const c=lightColors[j]
   for(let n=i;n<i+9;n+=3){
    tint[n]+=k*c.r;tint[n+1]+=k*c.g;tint[n+2]+=k*c.b
   }
  }
 }
 geo.setAttribute('bulbTint',new T.BufferAttribute(tint,3))
 function points(count,size){
  const g=new T.BufferGeometry()
  for(const attr of ['position','color'])g.setAttribute(attr,new T.BufferAttribute(new Float32Array(count*3),3))
  const obj=add(world,new T.Points(g,new T.PointsMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,vertexColors:true,depthWrite:false,size})))
  obj.frustumCulled=false
  return obj
 }
 const glows=points(bulbs.length,54)
 // Preserve the alpha of the transparent scene when accumulating light over the sky.
 Object.assign(glows.material,{blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,
  blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
 bulbs.forEach((p,i)=>glows.geometry.attributes.position.setXYZ(i,p.x,p.y,p.z))
 const sparkle=points(185,17)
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
   const stars=add(base,new T.InstancedMesh(new T.OctahedronGeometry(1),gold,14))
   for(let i=0;i<14;i++)instance(stars,i,-34+11*(i%7),i<7?7:51,40.7,1.8)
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
 gift(11,143,.74,0x172a60,-.33)
 const {base,lid}=gift(94,158,.94,0x90030b,-.23,true)
 const lining=mesh(base,new T.PlaneGeometry(74,74),new T.MeshBasicMaterial({color:0xffdb80}),0,57,0)
 lining.rotation.x=-Math.PI/2
 const shaft=mesh(world,new T.CylinderGeometry(78,29,590,36,1,true),new T.ShaderMaterial({
  uniforms:lightState,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying float h;
   void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float h;uniform float giftPower;
   void main(){gl_FragColor=vec4(1.,.66,.26,giftPower*(.51-.37*h)*(1.-smoothstep(.7,1.,h)));}`
 }),94,351,158)
 const pool=shine(world,0xffb557,285,94,14,157)
 const ribbonLight=shine(lid,0xffc045,48,0,24,12)
 const flash=shine(world,0xffcc64,1,94,70,160)
 // Climb around the canopy, slowing down for the landing.
 const flight=new T.CatmullRomCurve3([v(-12,29,214),v(94,64,206),v(147,97,45),v(32,140,-179),
  v(-134,176,-42),v(-108,217,113),v(28,246,137),v(108,280,48),v(50,310,-97),
  v(-70,338,-61),v(-65,369,54),v(33,399,71),v(42,437,-4),v(0,485,0),v(0,466,0)])
 const trail=Array.from({length:185},()=>[rand()*TAU,rand(),rand(),rand()])
 const pathTime=x=>x*x*(3-2*x)*.43+x*.57
 const background=document.getElementById('sky')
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
  const flightTime=pathTime(T.MathUtils.clamp((a-.07)/3.52,0,1))
  const far=smooth(a,.18,3.12),close=smooth(a,4.45,6.32),end=smooth(b,.62,2.86)
  const drift=.009*sin(t*.72)
  const yaw=.16-.25*far-.14*close+.33*end+drift
  const pitch=.15-.078*far+.142*close-.12*end
  const distance=750+287*far-402*close+465*end
  const finalZoom=Math.min(.68,(.77*H-clear-10)/(505*scale))
  const zoom=scale*(1.15-.25*far+.45*close-(1.35-Math.max(.19,finalZoom))*end)
  const focus=v(-12+12*far+77*close-77*end,0,close*103-end*103)
  const shift=10+14*far-79*close+74*end
  background.style.transform='translate('+shift*scale+'px,'+(-38+7*far-103*close+99*end)*scale+'px) scale(1.42)'
  camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(distance).add(focus)
  camera.lookAt(focus)
  camera.fov=2*Math.atan(H/(2*zoom*distance))*180/Math.PI
  camera.setViewOffset(W,H,0,H*(.5-(.72+.075*far-.115*close+.09*end)),W,H)
  camera.updateMatrixWorld()
  flight.getPoint(flightTime,star.position)
  star.position.y+=sin(t*2.3)*2.1
  star.rotation.y=.32*sin(t*1.8)+flightTime*TAU*3+smooth(a,3.6,5.7)*TAU
  star.rotation.z=.15*cos(t*1.3)*(1-far)+.55*sin(flightTime*TAU)
  const pulse=sin(Math.PI*smooth(a,3.36,4.24))
  star.scale.setScalar(1+.24*pulse+.08*sin(Math.PI*smooth(a,0,.36)))
  aura.position.copy(star.position);aura.scale.setScalar(132+pulse*131+11*sin(t*3))
  flare.position.copy(star.position);flare.position.z+=9
  for(const beam of beams)beam.scale.set(94+205*pulse,3+8*pulse,1)
  face.emissiveIntensity=.55+.2*sin(t*2)+pulse
  warm.position.copy(star.position);warm.position.z+=36;warm.intensity=13000+25000*pulse
  hemi.intensity=.97+smooth(a,1.5,3.65)*.68
  lightState.starPos.value.copy(star.position)
  lightState.charge.value=a===0?-40:star.position.y-16
  lightState.giftPower.value=smooth(b,.12,.48)*(1-smooth(b,1.78,2.76))
  const glow=glows.geometry.attributes.color
  bulbs.forEach((p,i)=>{
   const bright=smooth(lightState.charge.value,p.y-18,p.y+10)
   const k=bright*(.84+.16*sin(t*2.2+i*5))
   col.copy(lightColors[i]).multiplyScalar(k)
   glow.setXYZ(i,col.r*.85,col.g*.85,col.b*.85)
   col.addScalar(.005+.19*k);lamps.setColorAt(i,col)
  })
  lamps.instanceColor.needsUpdate=glow.needsUpdate=true
  const spring=smooth(b,.12,.93)
  const bounce=sin(Math.PI*smooth(b,.93,1.18))
  base.rotation.z=.055*sin(36*b)*sin(Math.PI*smooth(b,0,.43))
  base.scale.y=.94-.1*sin(Math.PI*smooth(b,.08,.44))+.06*sin(Math.PI*smooth(b,.44,.72))
  lid.position.set(17*spring,65+118*spring+8*bounce,-30*spring)
  lid.rotation.set(1.18*spring,.14*spring,.21*spring+.1*bounce)
  lid.scale.setScalar(1-smooth(b,.64,1.06))
  const pop=lightState.giftPower.value
  ribbonLight.material.opacity=smooth(a,5.6,6.3)*(.72+.25*sin(t*3))
  shaft.visible=pop>0
  pool.material.opacity=pop*.67
  lining.material.color.setRGB(1,.65+pop,.18+pop)
  burst.position.set(94,81,163);burst.intensity=23000*pop
  flash.scale.setScalar(.01+pop*215);flash.visible=pop>0
  const sparks=sparkle.geometry.attributes
  const q=v()
  trail.forEach(([angle,speed,delay,offset],i)=>{
   let power
   if(b>0){
    const u=Math.max(0,b-.11-delay*.86)
    q.set(94+cos(angle)*speed*u*95,69+u*(250+192*offset)-75*u*u,161+sin(angle)*speed*u*81)
    power=smooth(u,0,.08)*(1-smooth(u,1.25,2.36))*smooth(q.y,0,45)
   }else{
    const f=Math.max(0,flightTime-delay*.062)
    flight.getPoint(f,q)
    q.x+=cos(angle)*speed*delay*30;q.y-=offset*delay*37;q.z+=sin(angle)*19
    power=smooth(a,.11,.4)*(1-smooth(a,3.43,3.98))*(1-delay*.7)
   }
   power*=1.6+.65*sin(i+t*10)
   sparks.position.setXYZ(i,q.x,q.y,q.z)
   sparks.color.setXYZ(i,power,power*.71,power*.22)
  })
  sparks.position.needsUpdate=sparks.color.needsUpdate=true
  sparkle.visible=(a>0&&a<4)||(b>0&&b<3.1)
  flakes.position.x=sin(t*.38)*16
  const snow=flakes.geometry.attributes.position
  for(let i=0;i<snow.count;i++)snow.setY(i,((i*79.63-t*(13+i%15))%1100+1100)%1100-225)
  snow.needsUpdate=true
  if(stage===0)place(document.getElementById('star'),v(-12,29,214),35,W,H)
  if(stage===2)place(document.getElementById('gift'),v(89,39,196),45,W,H)
  gpu.render(world,camera)
 }
 return {draw,resize(w,h,dpr){
  gpu.setPixelRatio(Math.min(dpr,1.65,Math.sqrt(2450000/(w*h))))
  gpu.setSize(w,h,false)
 }}
}
