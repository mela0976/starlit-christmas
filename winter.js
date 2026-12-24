import * as T from 'three'
import {parcels} from './wrapping.js'
import {atmosphere} from './atmosphere.js'
const TAU=Math.PI*2,{sin,cos,pow}=Math
const v=(...args)=>new T.Vector3(...args)
const smooth=(x,a,b)=>T.MathUtils.smootherstep(x,a,b)

window.createWinter=function(surface,finale){
 // Keep the full shot on small GPUs. Trade interior detail and multisampling
 // for bandwidth before reducing screen resolution or external silhouettes.
 const compact=navigator.deviceMemory<=2||navigator.hardwareConcurrency<=3
 const gpu=new T.WebGLRenderer({canvas:surface,alpha:true,antialias:!compact})
 const world=new T.Scene(),camera=new T.PerspectiveCamera(45,1,5,3000)
 const air=atmosphere(world,finale)
 let renderHeight=1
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
 mesh(world,new T.CylinderGeometry(3,15,410,12),finish(0x301811),0,205)
 // Tapered sprays of needles in radial whorls, packed into one static draw.
 const verts=new Float32Array((compact?60000:120000)*9)
 const colors=new Float32Array(verts.length)
 let countFloats=0
 function blade(p,q,w,c,f){
  const i=countFloats
  verts[i]=p.x-w.x;verts[i+1]=p.y-w.y;verts[i+2]=p.z-w.z
  verts[i+3]=p.x+w.x;verts[i+4]=p.y+w.y;verts[i+5]=p.z+w.z
  q.toArray(verts,i+6)
  for(let j=0;j<3;j++){
   const k=j===0 ? .26 : j===1 ? .46 : f,m=i+j*3
   colors[m]=c.r*k;colors[m+1]=c.g*k;colors[m+2]=c.b*k
  }
  countFloats+=9
 }
 const scratchBase=v(),scratchTip=v(),scratchWidth=v()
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
     blade(p,p.clone().addScaledVector(d,len),lateral.clone().multiplyScalar(compact?3.2:2.5),tint,.72)
     for(let k=0;k<11;k++){
      const base=scratchBase.copy(p).addScaledVector(d,len*k/11)
      const tip=scratchTip.copy(base).addScaledVector(d,4+rand()*6).addScaledVector(lateral,(k%2?1:-1)*(3+rand()*6)).addScaledVector(axis,rand()*8-2)
      const width=scratchWidth.copy(lateral).multiplyScalar(1.1).addScaledVector(axis,rand()*1.5-1)
      const reflectance=(.56+f*.7)*(.65+rand()*.75)
      // Fewer sub-pixel blades deep behind the outer sprays.
      if(compact){
       if(j>4&&k%2===0&&out.z>-.44)blade(base,tip,width.multiplyScalar(1.6),tint,reflectance)
      }else if(j>6||k%3===0)blade(base,tip,width,tint,reflectance)
     }
    }
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(verts.subarray(0,countFloats),3))
 geo.setAttribute('color',new T.BufferAttribute(colors.subarray(0,countFloats),3))
 // Use canopy depth, moon direction and the moving star to shade each spray.
 const lightState={starPos:{value:v()},charge:{value:0},giftPower:{value:0},seconds:{value:0}}
 const foliage=new T.ShaderMaterial({
  side:T.DoubleSide,vertexColors:true,uniforms:lightState,
  vertexShader:`
   attribute vec3 bulbTint;
   uniform vec3 starPos;
   uniform float charge,giftPower,seconds;
   varying vec3 needle;
   void main(){
    vec3 p=position;
    float radius=22.+.38*(420.-p.y);
    float outer=smoothstep(.43,1.08,length(p.xz)/radius);
    float moon=clamp(.48-.52*p.x/radius+.12*sin(.17*p.y),0.,1.);
    p.x+=outer*outer*(.32*sin(.06*p.y+seconds*1.35)+.23*sin(.05*p.z+seconds*1.87));
    float lit=smoothstep(p.y-34.,p.y+10.,charge);
    vec3 d=p-starPos;
    vec3 box=p-vec3(94.,90.,160.);
    float hot=11000./(1900.+dot(d,d))+giftPower*9500./(3200.+dot(box,box));
    vec3 light=vec3(.042,.056,.105)+outer*vec3(.44,.67,1.49)*moon;
    light+=lit*vec3(.83,.54,.22)*outer;
    light+=hot*vec3(2.9,1.15,.31);
    needle=(color+vec3(.031,.012,.022))*light*(.19+.81*outer);
    needle+=bulbTint*lit*(.072+color.g)*(.89+.11*sin(.061*p.y+seconds*2.));
    needle+=vec3(.11,.16,.22)*outer*outer*moon*color.g;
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
 // The trim shares a lightweight highlight instead of a runtime HDR bake.
 const gold=finish(0xfabc47,55)
 gold.specular.setHex(0xffeba0)
 seed=337227623 // Separate the ornament scatter from needle tessellation.
 const ball=new T.SphereGeometry(1,compact?12:18,compact?8:12)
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
    vec3 col=tint*(.027+.080*r.y*r.y+.10*glow+hot*.13);
    col+=vec3(.45,.65,1.)*glint(r,vec3(-.42,.8,-.44))*.55;
    col+=lamps*(tint*1.05+vec3(.019,.009,.004))*(.76+.24*glow);
    col+=glint(r,delta)*hot*vec3(1.,.69,.28);
    col+=rim*(vec3(.11,.13,.24)+tint*.65);
    float snowBand=smoothstep(-.8,-.62,r.y)*(1.-smoothstep(-.62,-.32,r.y));
    col+=snowBand*(.085*tint+vec3(.012,.017,.025));
    col+=giftPower*vec3(.44,.14,.036)*max(0.,1.-distance(P,vec3(94.,86.,165.))/165.);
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
 mesh(world,new T.TubeGeometry(new T.CatmullRomCurve3(cord),compact?306:600,.82,compact?3:5,false),finish(0x32412b))
 const lamps=add(world,new T.InstancedMesh(new T.IcosahedronGeometry(1,compact?0:1),new T.MeshBasicMaterial(),bulbs.length))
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
 geo.boundingSphere=new T.Sphere(v(0,226,0),303)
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
 // The ridges of the star catch light independently while turning.
 const facets=[],tones=[]
 for(let i=0;i<10;i++){
  const a=i*TAU/10,b=(i+1)*TAU/10
  const r=i%2?11:24,R=i%2?24:11
  const k=i%2 ? .55 : 1
  facets.push(0,0,12,sin(a)*r,cos(a)*r,5.65,sin(b)*R,cos(b)*R,5.65)
  tones.push(1,.88,.41,k,k*.57,.045,k,k*.67,.08)
 }
 const gem=new T.BufferGeometry()
 gem.setAttribute('position',new T.Float32BufferAttribute(facets,3))
 gem.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 mesh(star,gem,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 const wrap=parcels(lightState)
 function gift(x,z,size,color,yaw,main=false){
  const base=group(world,x,1,z)
  base.rotation.y=yaw;base.scale.setScalar(size)
  shadow(x,z,210*size,205*size)
  shadow(x,z+10*size,141*size,124*size)
  const lid=group(base,0,65,0)
  wrap(base,false,color);wrap(lid,true,color)
  if(main){
   const stars=add(base,new T.InstancedMesh(new T.OctahedronGeometry(1),gold,14))
   for(let i=0;i<14;i++)instance(stars,i,-34+11*(i%7),i<7?7:51,40.7,1.8)
   const tag=document.createElement('canvas');tag.width=320;tag.height=144
   const c=tag.getContext('2d')
   const cream=c.createLinearGradient(0,0,0,144)
   cream.addColorStop(0,'#fff0c7');cream.addColorStop(1,'#eeb968')
   c.fillStyle=cream;c.beginPath();c.roundRect(0,0,320,144,22);c.fill()
   c.strokeStyle='#aa622b';c.lineWidth=4;c.beginPath();c.roundRect(7,7,306,130,17);c.stroke()
   c.textAlign='center';c.fillStyle='#8b1813';c.font='bold 78px serif';c.fillText('送給你',160,99)
   const map=new T.CanvasTexture(tag);map.colorSpace=T.SRGBColorSpace
   mesh(base,new T.PlaneGeometry(68,31),new T.MeshBasicMaterial({map,transparent:true}),0,29,41)
  }
  return {base,lid}
 }
 gift(-102,139,.75,0x095b41,-.36)
 gift(-68,187,.44,0xff9425,.34)
 gift(9,137,.76,0x172a60,-.33)
 const {base,lid}=gift(94,158,.94,0xb30717,-.23,true)
 const lining=mesh(base,new T.PlaneGeometry(74,74),new T.MeshBasicMaterial({color:0xffdb80}),0,57,0)
 lining.rotation.x=-Math.PI/2
 const shaft=mesh(world,new T.CylinderGeometry(78,29,590,36,1,true),new T.ShaderMaterial({
  uniforms:lightState,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying float h;
   void main(){h=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float h;uniform float giftPower;
   void main(){gl_FragColor=vec4(1.,.66,.26,giftPower*(.31-.22*h)*(1.-smoothstep(.64,1.,h)));}`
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
 // Reduce only the render buffer after persistent missed deadlines. One-off
 // GC, hidden tabs or orientation changes must not cause quality oscillation.
 let tier=compact?2:0,measured=0,late=0,cooldown=18
 const tiers=[2,1.60,1.30,1]
 function adjustResolution(delta){
  if(tier===tiers.length-1||delta<3||delta>1000)return
  if(cooldown>0){cooldown--;return}
  measured++
  if(delta>22)late++
  if(measured<42)return
  if(late>=10){
   const current=gpu.getPixelRatio()
   while(tier<tiers.length-1&&tiers[tier]>=current-.04)tier++
   if(current>tiers[tier]){
    gpu.setPixelRatio(tiers[tier])
    renderHeight=surface.height
   }
   cooldown=48
  }
  measured=late=0
 }
 const col=new T.Color(),focus=v(),q=v(),starHit=v(-12,29,214),giftHit=v(89,39,196)
 const projected=v()
 function place(button,pos,radius,w,h){
  projected.copy(pos).project(camera)
  const x=Math.round((projected.x+1)*w/2),y=Math.round((1-projected.y)*h/2)
  if(button.style.left!==x+'px')button.style.left=x+'px'
  if(button.style.top!==y+'px')button.style.top=y+'px'
  const depth=-projected.copy(pos).applyMatrix4(camera.matrixWorldInverse).z
  const size=Math.max(52,Math.round(camera.projectionMatrix.elements[5]*h*radius/depth))+'px'
  if(button.style.getPropertyValue('--size')!==size)button.style.setProperty('--size',size)
 }
 function draw({a,b,t,W,H,stage,clear,scale,still,delta}){
  if(!still) adjustResolution(delta)
  const flightTime=pathTime(T.MathUtils.clamp((a-.07)/3.52,0,1))
  const far=smooth(a,.18,3.12),close=smooth(a,4.45,6.32),end=smooth(b,.62,2.86)
  const drift=.009*sin(t*.72)
  const yaw=.16-.25*far-.14*close+.33*end+drift
  const pitch=.15-.078*far+.142*close-.12*end
  const distance=750+287*far-402*close+465*end
  const finalZoom=Math.min(.66,(.758*H-clear-10)/(505*scale))
  const zoom=scale*(1.15-.25*far+.45*close-(1.35-Math.max(.19,finalZoom))*end)
  focus.set(-12+12*far+77*close-77*end,0,close*103-end*103)
  camera.position.set(sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)).multiplyScalar(distance).add(focus)
  camera.lookAt(focus)
  camera.fov=2*Math.atan(H/(2*zoom*distance))*180/Math.PI
  camera.setViewOffset(W,H,0,H*(.5-(.72+.075*far-.115*close+.074*end)),W,H)
  camera.updateMatrixWorld()
  flight.getPoint(flightTime,star.position)
  star.position.y+=sin(t*2.3)*2.1
  star.rotation.y=.38*sin(t*1.8)+flightTime*TAU*3+smooth(a,3.6,5.7)*TAU
  star.rotation.z=.15*cos(t*1.3)*(1-far)+.55*sin(flightTime*TAU)
  const pulse=sin(Math.PI*smooth(a,3.36,4.24))
  star.scale.setScalar(1+.24*pulse+.08*sin(Math.PI*smooth(a,0,.36)))
  aura.position.copy(star.position);aura.scale.setScalar(132+pulse*131+11*sin(t*3))
  flare.position.copy(star.position);flare.position.z+=9
  for(const beam of beams)beam.scale.set(94+205*pulse,3+8*pulse,1)
  face.emissiveIntensity=.55+.2*sin(t*2)+pulse
  warm.position.copy(star.position);warm.position.z+=36;warm.intensity=8500+14000*pulse
  hemi.intensity=.97+smooth(a,1.5,3.65)*.68
  lightState.seconds.value=t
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
  const spring=smooth(b,.12,1.01)
  const bounce=sin(Math.PI*smooth(b,.93,1.18))
  base.rotation.z=.055*sin(36*b)*sin(Math.PI*smooth(b,0,.43))
  base.scale.y=.94-.1*sin(Math.PI*smooth(b,.08,.44))+.06*sin(Math.PI*smooth(b,.44,.72))
  lid.position.set(9*spring,65+112*spring+8*bounce,-26*spring)
  lid.rotation.set(1.36*spring,.18*spring,.24*spring+.1*bounce)
  lid.scale.setScalar(1-smooth(b,.72,1.24))
  const pop=lightState.giftPower.value
  ribbonLight.material.opacity=smooth(a,5.6,6.3)*(.72+.25*sin(t*3))
  shaft.visible=pop>0||t<.15
  pool.material.opacity=pop*.67
  lining.material.color.setRGB(1,.65+pop,.18+pop)
  burst.position.set(94,81,163);burst.intensity=8200*pop
  flash.scale.setScalar(.01+pop*186);flash.material.opacity=.68;flash.visible=pop>0
  const sparks=sparkle.geometry.attributes
  sparkle.visible=(a>0&&a<4)||(b>0&&b<3.1)
  if(sparkle.visible)trail.forEach(([angle,speed,delay,offset],i)=>{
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
  if(sparkle.visible)sparks.position.needsUpdate=sparks.color.needsUpdate=true
  flakes.position.x=sin(t*.38)*16
  const snow=flakes.geometry.attributes.position
  for(let i=0;i<snow.count;i++)snow.setY(i,((i*79.63-t*(13+i%15))%1100+1100)%1100-225)
  snow.needsUpdate=true
  if(stage===0)place(document.getElementById('star'),starHit,35,W,H)
  if(stage===2)place(document.getElementById('gift'),giftHit,45,W,H)
  air.update(t,b,far,close,end,W*800/H,renderHeight/800,still,star.position.x,star.position.y)
  gpu.render(world,camera)
 }
 return {draw,resize(w,h,dpr,layers){
  air.resize(layers)
  measured=late=0;cooldown=18
  gpu.setPixelRatio(Math.min(dpr,tiers[tier],Math.sqrt(2150000/(w*h))))
  gpu.setSize(w,h,false)
  renderHeight=surface.height
 }}
}
