import * as T from 'three'
import {random} from './detail.js'

const {PI,sin,cos}=Math
// The river is seen from both street height and above the rooftops.
export function riverDistrict({scene,blocks,env,C,lamp,wall}){
 const rand=random(318),gold=0xffc573,ice=0x8eeaff,ink=0x243550,glints=[]
 const light=(x,y,z,size,c=gold)=>glints.push([x,y,z,size,...C(c).toArray()])
 const ranges=[]
 for(let j=0;j<3;j++){
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,fog:false})
  const geo=new T.BufferGeometry(),v=[],idx=[],R=368-j*63
  for(let i=0;i<=960;i++){
   const a=i*PI/480
   const side=T.MathUtils.smoothstep(Math.abs(sin(a)+.14),.04,.58)
   const h=R*(.043+.014*(1+cos(6*a+1.3*j))+side*(.091+.041*cos(a*7+j))+.013*sin(19*a-j)+.007*cos(51*a)+.008*rand())+10
   v.push(R*sin(a),h,-R*cos(a),R*sin(a),-10,-R*cos(a))
   const k=2*i
   if(k)idx.push(k-2,k-1,k,k,k-1,k+1)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx)
  scene.add(new T.Mesh(geo,mat));ranges.push(mat)
 }
 // A terraced crown to the west and a paired, open lantern to the east.
 function spire(x,z,h,split){
  const c=split?ice:gold
  const steps=split?[[0,.93,7.7],[.93,.99,4.2]]:[[0,.67,8.4],[.67,.85,6.9],[.85,.93,4.9],[.93,1,2.9]]
  for(const [lo,hi,w] of steps){
   const floor=lo*h,top=hi*h
   blocks.box(split?0x285174:0x554973,x,(floor+top)/2,z,w,top-floor,w,wall)
   for(let k=0;k<2;k++)
    blocks.box(k?c:ink,x,top+k*.17,z,w+.22,k?.135:.28,w+.22,k?lamp:undefined)
   for(const s of [-1,1]){
    for(const offset of [0,.39]){
     blocks.box(ink,x+s*(w*.5-offset),floor+(top-floor)*.5,z+w*.5,.21,top-floor,.36)
     blocks.box(c,x+s*(w*.5-offset),floor+(top-floor)*.5,z+w*.5+.19,.075,top-floor,.04,lamp)
    }
    if(split&&lo===0)for(let k=0;k<5;k++){
     const y=2.1+k*9.6
     blocks.line(0x80bad0,[x+s*3.52,y,z+4.1],[x-s*3.52,y+9.6,z+4.1],.127)
    }
   }
  }
  if(split){
   for(const s of [-1,1]){
    const top=h+3.4+s*1.7
    blocks.box(ink,x+s*3.59,(top+1)/2,z,.93,top-1,6.8)
    blocks.line(ice,[x+s*3.59,1,z+3.52],[x+s*3.59,top,z+3.52],.083,lamp)
    blocks.box(ice,x+s*3.59,top,z,.96,.18,6.9,lamp)
    light(x+s*3.59,top,z+3.51,9,ice)
   }
   blocks.box(c,x,h+1,z,6.6,.41,2,lamp)
  }else{
   for(let s=-2;s<=2;s++)blocks.box(gold,x+s*.49,h-1.8,z+1.53,.16,3.33,.16,lamp)
   blocks.line(gold,[x,h,z],[x,h+6.6,z],.128,lamp)
   blocks.orb(0xff5953,x,h+6.6,z,.23,.23,.23,lamp)
   light(x,h-1.76,z+1.91,14);light(x,h+6.6,z,5,0xff5244)
  }
 }
 spire(-41,-111,46,false);spire(30,-112,54,true)
 // Low, glass waterfront pavilions with stepped terraces, awnings and pools of light.
 const crown=new T.IcosahedronGeometry(1,0)
 for(let i=-15;i<=15;i++){
  const x=i*8.5,z=-81.6
  if(i<-3||i>0){
   const height=1.8+rand()*2.2
   blocks.box(ink,x,.56+height*.5,z,7.8,height,3.5,wall)
   blocks.box(0x373857,x,.56+height,z,8,.24,3.82)
   blocks.box(i%3?gold:ice,x,.51+height,z+1.94,7.7,.078,.05,lamp)
   for(let k=-3;k<=3;k++){
    blocks.box(k%3?0xffce83:0xff9552,x+k*1.06,1.36,z+1.82,.88,1.07,.09,lamp)
    blocks.box(ink,x+k*1.06,1.41,z+1.91,.049,1.24,.08)
   }
   light(x,1.46,z+2,7)
  }
  for(let k=0;k<3;k++){
   const dx=x+k*2.74-3.2,r=.67+rand()*.55
   blocks.line(ink,[dx,.57,-78],[dx,1.64,-78],.092)
   for(let m=0;m<4;m++)blocks.add(crown,m%2?0x256460:0x477b71,dx+.53*cos(m*2),1.86+.51*rand(),-78+.56*sin(m*2),r,r*.78,r)
  }
  for(let s of [-1,1]){
   const p=x+s*2.12
   blocks.line(ink,[p,.5,-75.8],[p,2.15,-75.8],.053)
   blocks.orb(0xffdda2,p,2.16,-75.8,.12,.18,.12,lamp);light(p,2.16,-75.6,3.66)
  }
  if(i%3===0){
   blocks.box(0x805547,x,.43,-73.91,5.2,.28,4.33)
   for(const s of [-1,1]){
    blocks.box(ink,x+s*2.47,.61,-71.9,.22,1.35,.22)
    blocks.orb(gold,x+s*2.47,1.34,-71.9,.14,.16,.14,lamp)
   }
  }
 }
 // Streets remain visible in the gaps between rooftops on the upper floors.
 blocks.box(ink,0,-1.01,-227,384,3.12,82)
 for(let j=0;j<9;j++){
  const z=-83.85-j*12
  blocks.box(0x586383,0,.581,z,276,.021,1.64)
  for(let i=-36;i<=36;i++){
   const x=3.7*i
   blocks.box(i%3?gold:ice,x,.69,z-.71,.28,.12,.14,lamp)
   if(i%2===0&&j<=4)light(x,.81,z-.71,3.6)
  }
 }
 for(let j=-7;j<=7;j++){
  const x=20*j+3.74
  blocks.box(0x535b71,x,.58,-145,1.69,.027,119)
  for(let i=0;i<32;i++)blocks.box(i%4?gold:ice,x+.66,.67,-86-i*3.48,.09,.12,.56,lamp)
 }
 // Nearest esplanade, visible over the handrail as the car departs.
 for(let j=-8;j<=8;j++){
  const x=j*2.04
  blocks.box(0x96796c,x,.58,-10.6,2.02,.06,6.7)
  blocks.box(0x38405b,x,.71,-13.64,2.04,.19,.46)
  blocks.box(0x23384a,x,1.2,-13.64,.063,1.07,.063)
  blocks.box(gold,x,1.73,-13.64,2.04,.043,.04,lamp)
  if(j%3!==0){
   blocks.box(0xa59b88,x,.87,-11.94,1.89,.54,1.09)
   for(let i=0;i<8;i++)blocks.add(crown,i%2?0x316459:0x41765f,x+rand()*1.58-.79,1.28,-12.26+rand()*.65,.41,.36+rand()*.33,.36)
  }else{
   blocks.box(ink,x,1.08,-12.15,.16,1.16,.16)
   blocks.box(gold,x,1.59,-12.15,.16,.29,.16,lamp)
   light(x,1.59,-12.02,1.7)
  }
 }
 // Warm arc lights along the suspension bridge. All sprites share one draw.
 for(let i=-23;i<=23;i++){
  const x=i*3.6,z=2.18
  light(x*cos(.175)-z*sin(.175),5.54,-44+x*sin(.175)+z*cos(.175),2.34)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(glints.flatMap(v=>v.slice(0,3)),3))
 geometry.setAttribute('glow',new T.Float32BufferAttribute(glints.flatMap(v=>v.slice(3)),4))
 const lamps=new T.Points(geometry,new T.ShaderMaterial({
  uniforms:env,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`attribute vec4 glow;varying vec3 tint;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(610.*glow.x/max(1.,-p.z),1.,132.);tint=glow.yzw;}`,
  fragmentShader:`varying vec3 tint;uniform float night,dusk;
   void main(){float d=length(gl_PointCoord-.5);
   gl_FragColor=vec4(tint,(.08+.48*dusk+.85*night)*max(0.,exp(-10.*d)-.007));}`
 }))
 scene.add(lamps)
 return function update(night,cloud){
  const mist=env.rim.value.clone().lerp(env.midC.value,.38)
  ranges.forEach((mat,i)=>mat.color.copy(C([0x917fa3,0x605985,0x34476e][i])).multiplyScalar(1-.92*night)
   .lerp(mist,Math.min(.96,(.72-i*.19)*(1-.53*night)+.26*cloud)))
 }
}

// Layer a translucent wash of running drops over the static pinpricks on the glass.
export function cabinGlass(env,common){
 return new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{time:env.time,night:env.night,dusk:env.dusk,wet:{value:0}},
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:common+`varying vec2 st;uniform float wet,time,night,dusk;
   vec2 drops(vec2 q,float moving){
    float col=hash(vec2(floor(q.x),4.));
    q.y+=col*7.+moving*time*(.24+col*.86);
    float seed=hash(floor(q));
    vec2 f=fract(q)-.5;
    f.x+=(seed-.5)*.67+moving*.033*sin(st.y*58.+seed);
    f.y*=1.19+moving*1.71;
    float r=(.051+.116*seed)*(1.-moving*.26);
    float bead=step(.39,seed)*(1.-smoothstep(r*.66,r,length(f)));
    float shine=smoothstep(.09,.61,-f.y/r)*bead;
    float trail=moving*(1.-smoothstep(.008,.055,abs(f.x)))*step(.0,f.y)*(1.-smoothstep(.0,1.1,f.y))*step(.39,seed);
    return vec2(bead+.21*trail,shine);
   }
   void main(){
    vec2 bead=vec2(0.);
    if(wet>.001)bead=(drops(st*vec2(106.,74.),0.)*.59+drops(st*vec2(39.,11.),1.))*wet;
    vec2 edge=min(st,1.-st);
    float bevel=exp(-min(edge.x,edge.y)*80.);
    float line=pow(max(0.,cos(st.x*25.+st.y*4.2)),26.);
    vec3 reflection=mix(vec3(.54,.74,1.),vec3(1.,.76,.49),dusk*.66);
    vec3 c=mix(reflection,vec3(.045,.088,.17),clamp(3.*bead.x,0.,1.));
    c=mix(c,vec3(1.,.94,.83),clamp(2.22*bead.y,0.,1.));
    gl_FragColor=vec4(c,.011+bevel*.13+(.016+.024*night)*line+bead.x*.38+.48*bead.y);
   }`
 })
}
