import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Per-vertex surface class lets all the disconnected sides of a parcel
// share one material and one draw, including the satin band and its piping.
export function parcels(state){
 const material=new T.ShaderMaterial({
  uniforms:state,vertexColors:true,side:T.DoubleSide,
  vertexShader:`
   attribute float foil;
   varying vec3 pos,normalW,base;
   varying vec2 st;
   varying float kind;
   void main(){
    vec4 world=modelMatrix*vec4(position,1.);
    normalW=mat3(modelMatrix)*normal;
    base=color;pos=world.xyz;st=uv;kind=foil;
    gl_Position=projectionMatrix*viewMatrix*world;
   }`,
  fragmentShader:`
   uniform vec3 starPos;
   uniform float giftPower,charge;
   varying vec3 pos,normalW,base;
   varying vec2 st;
   varying float kind;
   float sat(float a){return clamp(a,0.,1.);}
   void main(){
    vec3 n=normalize(normalW)*(gl_FrontFacing?1.:-1.);
    vec3 eye=normalize(cameraPosition-pos);
    vec3 toStar=starPos-pos;
    vec3 box=pos-vec3(94.,84.,158.);
    float warm=8500./(3800.+dot(toStar,toStar))*(.12+.88*sat(dot(n,normalize(toStar))));
    float pop=giftPower*6700./(2500.+dot(box,box));
    float lambert=sat(dot(n,normalize(vec3(-.46,.84,.64))));
    float edge=pow(1.-sat(dot(n,eye)),4.);
    vec3 r=reflect(-eye,n);
    float light=.88+.28*smoothstep(0.,120.,charge);
    float band=kind>1.5?st.y:st.x;
    float thread=abs(band-.5);
    vec3 col;
    if(kind>.5){
     // A broad highlight follows the fold, with a narrow glint at each hem.
     float stripe=.5+.5*cos(6.283*band+4.*r.x+1.2*r.y);
     float glint=pow(stripe,9.);
     float piping=smoothstep(.40,.43,thread)*(1.-smoothstep(.45,.48,thread));
     float sheen=.42+.35*lambert+.32*stripe+.13*cos(11.*r.y+4.*r.x);
     col=vec3(.98,.5,.075)*sheen*sheen+vec3(.58,.42,.17)*(glint+piping);
     col+=vec3(.98,.79,.36)*pow(max(0.,dot(r,normalize(vec3(-.72,.5,.6)))),10.);
    }else{
     // Lacquered paper, contact occlusion below the lid and reflected snow.
     float shadow=kind<-.5?1.:.55+.45*smoothstep(0.,10.,54.-pos.y);
     float tooth=.975+.025*sin(285.*st.y+15.*sin(st.x*28.));
     col=base*(.27+lambert*.87)*light*tooth*shadow;
     col+=vec3(.003,.004,.009)+base*.23*pow(sat(.58+.4*r.y),7.);
     col+=vec3(.11,.08,.05)*pow(sat(dot(r,normalize(vec3(-.65,.36,.67)))),20.);
     col+=vec3(.03,.04,.09)*exp(-abs(pos.y)*.18);
     if(kind<-.5){
      float stripe=abs(fract(st.y*2.)-.5);
      col+=vec3(.26,.071,.008)*(.4+.6*st.x)*(1.-smoothstep(.014,.09+fwidth(st.y),stripe));
     }
    }
    col=col*mix(.46,1.,smoothstep(0.,11.,pos.y))+edge*vec3(.11,.13,.24);
    col+=warm*(col*.69+vec3(.08,.03,.005))+pop*vec3(.12,.038,.005)*(.24+.76*sat(-dot(normalize(box),n)));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 function ribbon(side){
  const verts=[],uv=[],idx=[]
  const curve=new T.CatmullRomCurve3([
   [0,10,0],[13,26,-2],[23,28,-3],[28,21,-1],[24,14,1],[12,11,2],[1,10,2]
  ].map(([x,y,z])=>new T.Vector3(side*x,y,z)))
  for(let i=0;i<=40;i++){
   const t=i/40,p=curve.getPoint(t)
   for(let j=0;j<=6;j++){
    const x=j/6-.5
    verts.push(p.x+side*x*3,p.y+1.7*Math.cos(x*3.14)+x*3*Math.sin(6*t),p.z+x*13)
    uv.push(x+.5,t)
    if(i&&j){
     const k=i*7+j
     idx.push(k-8,k-1,k,k-8,k,k-7)
    }
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals()
  return g.toNonIndexed()
 }
 function wrap(parent,lid,color){
  const parts=[]
  function part(g,kind){
   const count=g.attributes.position.count
   const rgb=new Float32Array(count*3), tint=new T.Color(color)
   for(let i=0;i<count;i++)tint.toArray(rgb,i*3)
   g.setAttribute('color',new T.BufferAttribute(rgb,3))
   g.setAttribute('foil',new T.BufferAttribute(new Float32Array(count).fill(kind),1))
   parts.push(g)
  }
  function block(w,h,d,x,y,z,kind=0){
   const r=Math.min(1.1,Math.min(w,h,d)*.4)
   part(new RoundedBoxGeometry(w,h,d,1,r).translate(x,y,z),kind)
  }
  if(lid){
   block(86,17,86,0,0,0,-1)
   block(15,17.65,86.75,0,0,0,1)
   block(86.75,17.65,15,0,0,0,2)
   part(ribbon(-1),1);part(ribbon(1),1)
   block(10,11,14,0,14,1,1)
  }else{
   for(const side of [-1,1]){
    block(80,61,3,0,31,side*38.5)
    block(3,61,74,side*38.5,31,0)
    block(14,61,1,0,31,side*40,1)
    block(1,61,14,side*40,31,0,1)
   }
   block(79,1,79,0,2,0)
  }
  parent.add(new T.Mesh(mergeGeometries(parts),material))
 }
 return wrap
}
