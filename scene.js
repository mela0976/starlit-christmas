function drawTree(lit){
 const c=document.querySelector('#tree').getContext('2d')
 c.shadowBlur=0
 c.clearRect(0,0,1000,1070)
 let seed=70
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 function dot(x,y,r,color){
  c.fillStyle=color
  c.beginPath()
  c.arc(x,y,r,0,Math.PI*2)
  c.fill()
 }
 c.globalCompositeOperation='lighter'
 c.save()
 c.translate(500,940)
 c.scale(1,.16)
 for(let i=1;i<80;i++)dot(0,0,i*6,'#478cff03')
 c.restore()
 for(let i=0;i<12000;i++){
  const t=Math.sqrt(rand()),a=rand()*6.283
  const radius=(.54+.46*((t*7)%1))*t*413
  dot(500+Math.cos(a)*radius,95+812*t+Math.sin(a)*radius*.19,rand()*3.7,lit?'#18aa9244':'#4896c438')
 }
 for(let i=0;i<4300;i++){
  const t=rand(),a=32*t,r=422*t
  const x=500+Math.cos(a)*r+(rand()-.5)*25,y=95+818*t+Math.sin(a)*r*.16+(rand()-.5)*23
  dot(x,y,rand()*3.2,lit?'#ffb132ba':'#ffe5a68a')
  if(i%15===0)dot(x,y,17,lit?'#ff941518':'#698aff12')
 }
 for(let i=0;i<165;i++){
  const t=Math.sqrt(rand()),x=500+(rand()-.5)*t*712,y=106+t*817
  const color=lit?['#ff4520','#ffa919','#ffe785','#16cccc'][i%4]:'#70bbee'
  for(let j=6;j>0;j--)dot(x,y,j*6,color+(lit?'1a':'08'))
  dot(x,y,lit?6:3,lit?'#fffadf':'#ddecff')
  if(i%6===0){
   c.fillStyle='#fff6cd'
   c.fillRect(x-16,y-1,32,2)
   c.fillRect(x-1,y-20,2,40)
  }
 }
 if(lit){c.font='140px serif';c.textAlign='center';c.shadowColor='orange';c.shadowBlur=45;c.fillStyle='#ffe491';c.fillText('★',500,135)}
}
const sky=document.querySelector('#sky'),ctx=sky.getContext('2d')
const flakes=Array.from({length:290},()=>[Math.random(),Math.random(),Math.random()**3])
function paint(time){
 const w=sky.width,h=sky.height
 ctx.clearRect(0,0,w,h)
 for(const [x,y,z] of flakes){
  ctx.fillStyle='rgba(225,244,255,'+(.3+z*.6)+')'
  ctx.beginPath()
  ctx.arc(x*w+10*Math.sin(time/2300+y*80),(y*h+time*z*.025)%h,.65+z*1.7,0,7)
  ctx.fill()
 }
}
function resize(){sky.width=innerWidth;sky.height=innerHeight;paint(0)}
resize()
window.addEventListener('resize',resize)
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 let last=0
 requestAnimationFrame(function snow(t){
  if(t-last>40){paint(t);last=t}
  requestAnimationFrame(snow)
 })
}
