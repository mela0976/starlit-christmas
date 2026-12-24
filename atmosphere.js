import * as T from 'three'

// Screen-space layers use the same 800-unit-high projection as the painted
// landscape. Their textures are uploaded only when the viewport changes.
export function atmosphere(world, finale) {
 const u={
  clock:{value:0}, opening:{value:-2}, span:{value:390}, density:{value:1},
  wind:{value:new T.Vector2()},  cabin:{value:new T.Vector3()},
  skyMap:{value:null}, ridgeMap:{value:null}, landMap:{value:null},
  frost:{value:new T.Vector3()}, reflected:{value:new T.Vector4()},
  caption:{value:new T.Vector4()}, reduced:{value:0}
 }
 const backdrop=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:u,depthWrite:false,
  vertexShader:`
   varying vec2 pixel;
   uniform float span;
   void main(){
    pixel=vec2(position.x*span*.5,(1.-position.y)*400.);
    gl_Position=vec4(position.xy,.999999,1.);
   }`,
  fragmentShader:`
   varying vec2 pixel;
   uniform sampler2D skyMap,ridgeMap,landMap;
   uniform vec2 wind;
   uniform vec3 cabin,frost;
   uniform vec4 reflected;
   uniform float span,clock;
   vec4 layer(sampler2D map,float shift,float h){
    vec2 pos=pixel-wind*shift;
    if(pos.y>h)return vec4(0.);
    return texture2D(map,vec2(.5+pos.x/(span+324.),1.-pos.y/h));
   }
   float bloom(vec2 p){return max(0.,1.-length(p));}
   // Narrow luminous lower edge and a broad diffuse fringe. The two
   // sheets have independent phases so the folds drift across each other.
   vec3 aurora(vec2 p,float band){
    float w=clock*.15,pulse=p.x*.007+w+band*2.2;
    float fold=pulse+.42*sin(pulse*1.9+w)+.23*sin(p.x*.019-w*1.7);
    float base=274.+62.*sin(fold)+26.*cos(pulse*2.2)-band*51.;
    float y=(base-p.y)/(212.+55.*cos(fold*.8)+30.*sin(p.x*.041+w*2.));
    float fibers=.85+.056*cos(p.x*.35+w*1.6)+.10*sin(p.x*.144-fold)+.034*cos(p.x*.74+fold);
    float k=clamp(.44+.25*cos(fold*1.75-.7)+.16*sin(p.x*.016+w*1.3),.08,1.);
    float haze=smoothstep(-.23,.09,y)*(1.-smoothstep(.06,.97,y));
    float hem=smoothstep(-.08,.02,y)*(1.-smoothstep(.02,.35,y));
    vec3 tint=mix(vec3(.035,.81,.57),vec3(.23,.31,.64),band);
    return fibers*k*(haze*mix(tint,vec3(.37,.19,.72),clamp(y,0.,1.))*.55+hem*tint*.34);
   }
   void main(){
    vec3 col=layer(skyMap,.20,555.).rgb;
    vec2 air=pixel-wind*.18;
    if(air.y<440.) col+=aurora(air,0.)+aurora(air,1.);
    vec4 ridge=layer(ridgeMap,.5,570.);
    vec4 land=layer(landMap,1.,955.);
    col=mix(col,ridge.rgb,ridge.a);
    col=mix(col,land.rgb,land.a);
    col=mix(col,vec3(.026,.06,.18),.19*bloom(vec2(0.,(pixel.y-420.)/200.)));
    vec2 ground=pixel-wind;
    float fire=bloom((ground-cabin.xy)/(vec2(97.,41.)*cabin.z));
    col+=vec3(.15,.071,.012)*fire*(.79+.09*sin(clock*2.1)+.08*sin(clock*3.7));
    // Warm pool on the snow plus the first bounce of each shell.
    float snow=bloom((pixel-frost.xy)/vec2(225.,70.));
    col+=vec3(.21,.12,.059)*snow*frost.z;
    col+=reflected.rgb*(.06+.53*bloom((pixel-vec2(reflected.a,frost.y))/vec2(303.,164.)));
    gl_FragColor=vec4(col,1.);
   }`
 }))
 // Draw behind the opaque tree, skipping already-covered fragments.
 backdrop.frustumCulled=false
 backdrop.renderOrder=20
 world.add(backdrop)
 function points(attributes,shader,order,depthTest=true){
  const geo=new T.BufferGeometry()
  for(const [name,size,data] of attributes)geo.setAttribute(name,new T.Float32BufferAttribute(data,size))
  const material=new T.ShaderMaterial({
   uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest,
   vertexShader:`
    uniform float span,clock,opening,density,reduced;
    uniform vec2 wind;
    uniform vec4 caption;
    uniform vec3 cabin;
    varying vec3 glow;
    void put(vec2 p,float radius,vec3 color){
     gl_Position=vec4(2.*p.x/span,1.-p.y/400.,.99998,1.);
     gl_PointSize=max(1.,radius*density);
     glow=color;
    }
    void hide(){gl_Position=vec4(-3.,0.,0.,1.);gl_PointSize=1.;glow=vec3(0.);}
   `+shader,
   fragmentShader:`
    varying vec3 glow;
    void main(){
     vec2 q=gl_PointCoord*2.-1.;
     float d=dot(q,q);
     float a=max(0.,1.-d);
     gl_FragColor=vec4(glow*(.19*a*a*a+1.23*exp(-28.*d)),1.);
    }`
  })
  const object=new T.Points(geo,material)
  object.frustumCulled=false;object.renderOrder=order
  world.add(object)
  return object
 }
 // Smoke and flurries use only their initial positions. No snow buffers
 // need to cross from JavaScript to the GPU during the animation.
 const flakes=[]
 for(let i=0;i<490;i++) flakes.push((i*.618034)%1,(i*.417851)%1,(i*.37218)%1)
 points([['position',3,flakes]],`
  void main(){
   if(gl_VertexID<22){
    float f=fract(clock*.13+float(gl_VertexID)/22.);
    vec2 p=cabin.xy+wind+vec2(47.,-148.)*cabin.z;
    p+=vec2(47.*f*f+sin(clock*.95-5.*f)*f*12.,-126.*f);
    put(p,cabin.z*(12.+f*54.),vec3(.033,.039,.045)*(1.-f));
   }else{
    if(float(gl_VertexID)>max(168.,span*.45)){hide();return;}
    float k=position.z*position.z;
    vec2 p=vec2((position.x-.5)*(span+92.),mod(position.y*820.+clock*(7.+24.*k),820.)-10.);
    p.x+=sin(clock*.47+position.x*77.)*(10.+k*10.)+wind.x*.28;
    put(p,2.8+k*6.5,vec3(.38,.47,.61));
   }
  }`,1)
 const fireworks=[],schedule=[],colors=[]
 const shows=finale.shows.map(([at,x,y,index,size])=>{
  const color=new T.Color(finale.palette[index]).convertLinearToSRGB()
  for(const s of finale.seeds){
   for(let j=0;j<7;j++){
    fireworks.push(s.x*(1+s.z*.12),s.y*(1+s.z*.12),s.f)
    schedule.push(at,x-.5,y,size)
    if(s.f<.2)colors.push(1,.79,.38)
    else colors.push(color.r,color.g,color.b)
   }
  }
  return {at,x:x-.5,color}
 })
 const shells=points([['position',3,fireworks],['launch',4,schedule],['tint',3,colors]],`
  attribute vec4 launch;
  attribute vec3 tint;
  void main(){
   float age=mod(opening-launch.x+17.,16.)-1.;
   if(reduced>.5&&opening>0.)age=launch.x<3.36?.63:3.;
   if(opening<1.7||age<-.87||age>2.22){hide();return;}
   vec2 center=vec2(launch.y*min(span,1360.),launch.z);
   float j=mod(float(gl_VertexID),7.)/6.;
   if(age<0.){
    if(gl_VertexID%882>=32){hide();return;}
    float tail=float(gl_VertexID%882)/32.;
    float r=clamp(smoothstep(-.87,.06,age)-tail*.16,0.,1.);
    vec2 p=mix(vec2(center.x*1.26+sin(age*3.)*30.,496.),center,r);
    put(p,5.,vec3(1.,.68,.18)*(1.-tail));return;
   }
   float f=position.z;
   float brightness=1.-smoothstep(.42+f*.39,1.09+f*1.12,age);
   if(brightness<.001){hide();return;}
   float t=max(0.,age-j*(.11+.16*f));
   float radius=launch.w*pow(min(1.5,span/390.),.68)*1.19*(1.-exp(-t*2.66));
   vec2 p=center+position.xy*radius+t*t*vec2(5.,22.);
   float shimmer=.82+.18*sin(f*88.+age*24.);
   vec3 color=mix(tint,vec3(1.,.82,.54),.44*j);
   float power=brightness*shimmer*(1.-j*.88);
   put(p,(6.+f*5.)*(1.-.56*j),color*power*(j==0.?1.1:.61));
  }`,2)
 const targets=new Float32Array(5000*3),params=new Float32Array(5000*3)
 const script=points([['position',3,targets],['grain',3,params]],`
  attribute vec3 grain;
  void main(){
   if(opening<1.2){hide();return;}
   float rise=smoothstep(1.27+grain.x*.88,2.54+grain.x*.59,opening);
   float alignTime=smoothstep(2.39+grain.x*.78,3.45+grain.x*.54,opening);
   float fade=smoothstep(3.59+grain.y*.3,4.36,opening);
   vec2 dir=vec2(cos(grain.z),sin(grain.z));
   vec2 scattered=caption.xy+caption.zw*(.5+dir*vec2(.56,1.34)*position.z);
   vec2 p=mix(vec2(span*.17,552.),scattered,rise);
   p+=sin(rise*3.14159)*vec2(35.*dir.y,-71.);
   p=mix(p,caption.xy+caption.zw*position.xy,alignTime);
   float power=(1.-fade)*(.62+.36*sin(grain.z+opening*6.))*(.25+.75*rise);
   put(p,4.1+5.*grain.y,vec3(1.,.59+.23*grain.y,.16)*power*step(.001,rise));
  }`,50,false)
 // Upload the gold lettering and the shape mask once, rather than re-rasterising
 // the soft shadow and copying a full transparent canvas on each frame.
 const titleMap=new T.CanvasTexture(finale.art),maskMap=new T.CanvasTexture(finale.mask)
 const title=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,
  uniforms:{...u,art:{value:titleMap},maskTex:{value:maskMap}},
  vertexShader:`
   varying vec2 tc;
   uniform vec4 caption;
   uniform float span;
   void main(){
    tc=uv;
    vec2 p=caption.xy+caption.zw*.5+position.xy*vec2(1.12,-1.363636)*caption.zw;
    gl_Position=vec4(2.*p.x/span,1.-p.y/400.,0.,1.);
   }`,
  fragmentShader:`
   varying vec2 tc;
   uniform sampler2D art,maskTex;
   uniform float opening,reduced;
   float flare(vec2 p,float delay){
    float k=mod(opening-4.16-delay,4.8)-.22;
    vec2 q=abs(p)*vec2(1.,.33);
    return mix(exp(-23.*k*k),.46,reduced)*
      (.74*exp(-43.*(q.x+q.y)-350.*min(q.x,q.y))+.55*exp(-112.*length(q)));
   }
   void main(){
    vec4 ink=texture2D(art,tc);
    vec2 q=(tc-.5)*vec2(1.12,1.363636)+.5;
    float sweep=mod(opening-3.82,6.4);
    float mask=texture2D(maskTex,q).a;
    float band=(q.x*1200.+(1.-q.y)*150.+90.-1050.*sweep)/170.;
    ink.rgb=mix(ink.rgb,vec3(1.,1.,.95),mask*max(0.,1.-abs(band))*(1.-reduced));
    float f=flare(q-vec2(.139,.75),0.)+flare(q-vec2(.42,.39),.41)
           +flare(q-vec2(.644,.783),.84)+flare(q-vec2(.873,.28),1.28);
    gl_FragColor=vec4(ink.rgb+f*vec3(1.5,1.2,.8),min(1.,ink.a+f)*smoothstep(3.36,4.13,opening));
   }`
 }))
 title.frustumCulled=false;title.renderOrder=60
 world.add(title)
 let glyphVersion=-1
 function resize(layers){
  for(const key of ['skyMap','ridgeMap','landMap']){
   u[key].value?.dispose()
   const texture=new T.CanvasTexture(layers[key])
   texture.generateMipmaps=false
   texture.minFilter=T.LinearFilter
   u[key].value=texture
  }
  u.cabin.value.set(...layers.cabin)
 }
 function update(t,b,far,close,end,span,density,still,starX,starY){
  u.wind.value.set(12*far-121*close+115*end,-13*far-102*close+99*end)
  u.density.value=density;u.span.value=span;u.clock.value=t
  u.opening.value=b;u.reduced.value=Number(still)
  u.frost.value.set(starX*.35,610+far*32-close*74+end*46,.58+.66*Math.max(0,1-starY/240))
  u.reflected.value.set(0,0,0,0)
  if(b>1.7&&!still)for(const show of shows){
   const age=(b-show.at+17)%16-1
   if(age<0||age>.84)continue
   const k=.54*Math.exp(-age*4)
   const c=show.color
   u.reflected.value.set(c.r*k,c.g*k,c.b*k,show.x*Math.min(span,1360))
  }
  if(finale.version!==glyphVersion){
   const {position,grain}=script.geometry.attributes
   const n=Math.min(position.count,finale.dust.length)
   for(let i=0;i<n;i++){
    const v=finale.dust[i]
    position.setXYZ(i,v.x,v.y,v.m)
    grain.setXYZ(i,v.delay,v.v,v.angle)
   }
   position.needsUpdate=grain.needsUpdate=true
   script.geometry.setDrawRange(0,n)
   titleMap.needsUpdate=maskMap.needsUpdate=true
   glyphVersion=finale.version
  }
  const box=finale.rect
  if(box){
   const unit=span/box.viewportWidth
   u.caption.value.set(box.left*unit-span*.5,box.top*unit,box.width*unit,box.height*unit)
  }
  // Include each program on the first render to avoid first-use compilation
  // when the gift opens. Clipped points produce no visible light at rest.
  title.visible=b>3.34||t<.15
  shells.visible=b>=1.7||t<.15
  script.visible=(b>1.21&&b<4.39&&!!box)||t<.15
 }
 return {resize,update}
}
