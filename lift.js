import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {random} from './detail.js'

// Heights are in model units. The car rides from the riverside concourse to the 68th floor.
export function createLift({env,sky,paint,V,C,group,batch,common}){
 const {PI,sin,cos}=Math,rand=random(5277)
 const scene=new T.Scene(),sun=V()
 scene.fog=new T.FogExp2(0x7788cd,.005)
 const skyMat=sky.material.clone()
 skyMat.uniforms={...env,park:{value:1},sun:{value:sun}}
 skyMat.fragmentShader=skyMat.fragmentShader.replace('-.82,.191','-.14,.246').replace('.018,.0195,dist','.034,.036,dist')
 skyMat.vertexShader=skyMat.vertexShader.replace('pos=position;', 'pos=(modelMatrix*vec4(position,1.)).xyz;')
 const dome=new T.Mesh(sky.geometry,skyMat)
 dome.renderOrder=-100;scene.add(dome)
 const fill=new T.HemisphereLight(),key=new T.DirectionalLight()
 scene.add(fill,key)
 const city=group(scene),blocks=batch(city),lamp=new T.MeshBasicMaterial()
 const dark=0x23304a,steel=0x516483,brass=0xd6a475,ice=0x84eaff,gold=0xffbf69
 const wall=new T.MeshPhongMaterial({shininess:42,specular:0x566481})
 wall.onBeforeCompile=s=>{
  Object.assign(s.uniforms,env)
  s.vertexShader='varying vec3 facade,face,origin;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   facade=position*vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
   face=normal;origin=instanceMatrix[3].xyz;
  `)
  s.fragmentShader=common+`
   varying vec3 facade,face,origin;
   uniform float night,dusk,cloud;uniform vec3 rim,midC;
  `+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(abs(face.y)<.5){
    float id=hash(origin.xz);
    float x=facade.x+facade.z,y=origin.y+facade.y;
    vec2 uv=vec2(x*(1.5+id),y*1.08);
    vec2 a=min(vec2(.43),fwidth(uv)*.46);
    vec2 f=abs(fract(uv)-.5);
    vec2 windowMask=1.-smoothstep(vec2(.416,.334)-a,vec2(.416,.334)+a,f);
    float pane=windowMask.x*windowMask.y;
    float k=hash(floor(uv)+id);
    float suite=hash(floor(uv*vec2(.31,1.))+id);
    float occupied=smoothstep(.51,.72,k*.42+suite*.58);
    float shine=pow(max(0.,.5+.5*sin(.74*x+id*28.+.093*y)),6.);
    float height=smoothstep(0.,52.,y);
    vec3 reflection=mix(rim,midC,.21+.62*height)*(.12+.42*shine);
    reflection+=vec3(1.,.47,.21)*shine*dusk*.23*(1.-cloud)*(1.-night);
    vec3 room=mix(vec3(1.,.54,.208),vec3(.35,.72,1.),smoothstep(.44,.72,id+.21*k));
    room*=occupied*(.17+.85*k)*(.022+.56*dusk+1.03*night);
    vec3 glass=mix(outgoingLight,reflection,.52+.21*face.z)+room;
    outgoingLight=mix(outgoingLight*.57,glass,pane);
    outgoingLight*=.7+.3*smoothstep(.0,9.,y);
    outgoingLight+=vec3(.052,.044,.066)*(1.-night)*smoothstep(.43-a.y,.47+a.y,f.y);
   }
   #include <opaque_fragment>`)
 }
 const beacon=[ice,gold,0xff98aa,0xb49dff]
 function tower(x,z,w,d,h,type){
  const tint=[0x3a5983,0x365277,0x627196,0x445376,0x51557d][type%5],edge=beacon[type%4]
  const tiers=h<12?1:1+type%3
  let y=0
  for(let j=0;j<tiers;j++){
   const height=tiers===1?h:j===0?h*.76:h*.24/(tiers-1)
   blocks.box(tint,x,y+height/2,z,w,height,d,wall)
   if(h>23){
    for(let s of [-1,1]){
     blocks.box(steel,x+s*w*.483,y+height*.5,z+d*.5,.19,height,.12)
     blocks.box(edge,x+s*w*.477,y+height*.5,z+d*.5+.07,.054,height,.04,lamp)
    }
    if(type%2===1)for(let i=1;i<height/4;i++)blocks.box(dark,x,y+4*i,z,w+.13,.19,d+.16)
   }
   y+=height
   blocks.box(dark,x,y,z,w+.16,.32,d+.16)
   if(h>18||type%4===0){
    for(const s of [-1,1]){
     blocks.box(edge,x,y+.19,z+s*d*.5,w+.11,.083,.094,lamp)
     blocks.box(edge,x+s*w*.5,y+.19,z,.097,.083,d,lamp)
    }
   }
   w*=.78;d*=.78
  }
  blocks.box(steel,x,y+.57,z,w*.57,1,d*.62)
  for(let k=0;k<3;k++){
   blocks.box(dark,x+(k-1)*w*.24,y+.21,z+d*.36,w*.14,.49,.86)
  }
  if(h>30){
   const top=y+1+h*.129
   blocks.line(steel,[x,y,z],[x,top,z],.082)
   blocks.orb(0xff3859,x,top,z,.156,.156,.156,lamp)
  }
 }
 // Leave a cut through the skyline for the sunset, framed by two spires.
 for(let j=0;j<9;j++)for(let i=-15;i<=15;i++){
  const x=i*10+(rand()-.5)*2+3.5*sin(j*7),z=-89-j*12+2*sin(i*1.3+j)
  const valley=Math.min(1,Math.abs(x+12)/58)
  let h=(4+rand()**2*33)*(.32+.68*valley)+j*.95
  if(j===0)h*=.31
  if(j===2&&i===3)h=56
  if(j===2&&i===-5)h=49
  const w=5.2+rand()*3,d=6+rand()*3,style=Math.floor(rand()*9)
  if((i+j*3)%7===0||j===0&&Math.abs(i)<3)continue
  tower(x,z,w,d,h,style)
 }
 for(let i=-11;i<=11;i++)for(let j=0;j<=5;j++){
  if(j===0&&Math.abs(i)<2)continue
  const h=6+rand()**2*38
  tower(i*13,-4+14*j,7+rand()*3.2,7+rand()*3.8,h,(i+22+j)%8)
 }
 for(let s of [-1,1]){
  tower(s*17,-7,7.4,7.9,s>0?36:43,s>0?5:7)
  tower(s*10,5,6,7,57,s>0?6:8)
 }
 // Vertical lift guides and storey lights give nearby parallax as the car moves.
 for(const s of [-1,1]){
  blocks.box(dark,s*2.24,30,.16,.27,61,.45)
  blocks.box(brass,s*2.068,30,.16,.073,61,.15)
  for(let floor=1;floor<=68;floor++){
   const y=2.4+floor*.85
   blocks.box(steel,s*2.21,y,.08,.26,.084,.43)
   blocks.box(floor%5===0?gold:ice,s*2.057,y,.05,.044,.029,.23,lamp)
  }
 }
 // Embankments and a suspension bridge over the shipping channel.
 for(let z of [-133,43]){
  blocks.box(dark,0,-1,z,360,3.14,114)
  for(let j=-80;j<=80;j++){
   const bank=z<0?-75.9:-14.1
   blocks.box(gold,j*2,.57,bank,.19,.14,.15,lamp)
   if(j%2===0){
    blocks.line(steel,[j*2,.57,bank],[j*2,1.61,bank],.039)
    blocks.orb(gold,j*2,1.62,bank,.086,.086,.086,lamp)
   }
  }
 }
 // Waterfront promenade, trees and staggered strips of shop windows.
 const tree=new T.IcosahedronGeometry(1,1)
 for(let j=-58;j<=58;j++){
  const x=j*1.94,z=-77.25+rand()*.42
  blocks.line(dark,[x,.54,z],[x,1.61,z],.073)
  const r=.54+.36*rand()
  blocks.add(tree,j%3?0x21605d:0x34765a,x,1.61,z,r,r*1.11,r)
  if(j%3!==0)blocks.box(j%2?gold:ice,x,1.23,-79.9,1.72,.46,.48,lamp)
  if(j%7===0)blocks.box(steel,x,.43,-74,4.2,.29,4.25)
 }
 const rim=new T.TorusGeometry(1,.008,6,96)
 const fair=group(city,-12,10.36,-77.5),wheel=batch(fair)
 for(const r of [8.17,7.69,5.38])wheel.add(rim,0xff99bd,0,0,0,r,r,r,null,lamp)
 for(let j=0;j<28;j++){
  const a=PI*j/14,x=8*cos(a),y=8*sin(a)
  wheel.line(0xffb889,[0,0,0],[x,y,0],.033,lamp)
  wheel.orb(j%2?gold:0xffaad9,x,y,0,.25,.29,.23,lamp)
 }
 wheel.orb(0xffd193,0,0,0,.64,.64,.42,lamp);wheel.done()
 for(let s of [-1,1])blocks.line(brass,[-12+4*s,.57,-76],[-12,10.36,-77.5],.27)
 // The river ferries run in separate lanes under the bridge.
 const boats=[],channels=[-26,-31,-36,-54,-61]
 for(let k=0;k<5;k++){
  const boat=group(city,0,0,channels[k]),f=batch(boat)
  f.box(dark,0,.22,0,4.41,.54,1.23)
  f.box(0xe1d2c9,0,.76,0,3.36,.59,1.11)
  f.box(steel,0,1.09,0,3.72,.094,1.2)
  for(let j=-4;j<=4;j++)for(let s of [-1,1])f.box(gold,j*.35,.78,s*.56,.24,.23,.03,lamp)
  f.box(0xffefe0,.71,1.25,0,1.51,.29,.88)
  f.done();boats.push(boat)
 }
 const bridge=group(city,0,0,-44);bridge.rotation.y=-.175
 const b=batch(bridge)
 b.box(steel,0,4.85,0,244,.66,4.6)
 b.box(dark,0,5.19,0,244,.05,4.46)
 for(let i=-8;i<=8;i++){
  b.box(0x485977,i*15,2,0,.78,5.12,3.32)
  b.box(steel,i*15,.22,0,1.74,.87,4.36)
 }
 for(const s of [-1,1]){
  const z=s*2.18
  b.box(gold,0,5.32,z,244,.088,.092,lamp)
  for(const x of [-15,15]){
   b.box(0x7891b1,x,9.12,z,.69,18.24,.64)
   b.box(gold,x,11.65,z+.34,.082,13,.07,lamp)
   for(let y of [13.7,16.9])b.box(steel,x,y,0,.61,.56,4.35)
   b.orb(0xff4a65,x,18.34,z,.133,.133,.133,lamp)
  }
  for(let start=-45;start<45;start+=30){
   let last
   for(let i=0;i<=40;i++){
    let x=start+i*.75
    const y=start===-15?6.09+11.43*(i/20-1)**2:5.34+12.18*((45-Math.abs(x))/30)**2
    const pos=[x,y,z]
    if(last)b.line(gold,last,pos,.048,lamp)
    b.line(steel,[x,5.28,z],pos,.023)
    b.orb(gold,x,y,z,.068,.068,.068,lamp);last=pos
   }
  }
 }
 b.done()
 const traffic=new T.InstancedMesh(new T.BoxGeometry(),lamp,121),car=new T.Object3D()
 traffic.frustumCulled=false;bridge.add(traffic)
 const lanes=Array.from({length:traffic.count},(_,i)=>{
  traffic.setColorAt(i,C(i%2?0xff453e:0xb9eaff))
  return [rand()*173,1.78+rand()*1.65,.31+rand()*.79]
 })
 blocks.done()
 const water=new Reflector(new T.PlaneGeometry(420,63),{textureWidth:640,textureHeight:320,multisample:0,shader:{
  uniforms:{...Reflector.ReflectorShader.uniforms,time:{value:0},night:{value:0},storm:{value:0}},
  vertexShader:`uniform mat4 textureMatrix;varying vec4 ref;varying vec3 p;
   void main(){ref=textureMatrix*vec4(position,1.);p=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:common+`uniform sampler2D tDiffuse;uniform float time,night,storm;
   varying vec4 ref;varying vec3 p;
   void main(){
    vec2 f=p.xz*vec2(1.5,6.);
    float v=n(f+time*.74)-.5+.61*(n(f*.36-time*.31)-.5);
    vec2 uv=ref.xy/ref.w+vec2(.003,.036)*v*(1.+storm);
    vec3 tint=mix(vec3(.043,.21,.34),vec3(.008,.019,.073),night);
    vec3 c=texture2D(tDiffuse,uv).rgb;
    gl_FragColor=vec4(tint*.29+c*vec3(.59,.74,.82)*(.92+.36*v),1.);
    #include <colorspace_fragment>
   }`
 }} )
 water.rotation.x=-PI/2;water.position.z=-45;scene.add(water)
 const reflect=water.onBeforeRender
 let last=-1,quality=1,active=false
 water.onBeforeRender=function(...args){
  if(active&&env.time.value-last<[.153,.069,.032][quality])return
  const w=[336,624,930][quality]
  this.getRenderTarget().setSize(w,w/2)
  active=true;last=env.time.value
  reflect.apply(this,args)
 }
 function release(){if(active){water.getRenderTarget().dispose();active=false}}

 const cabin=group(scene),deck=group(scene,0,61,0),trim=batch(cabin),top=batch(deck)
 const alloy=new T.MeshPhongMaterial({specular:0xcbbfba,shininess:68})
 const led=new T.MeshBasicMaterial({color:0xffffff})
 const navy=0x1b293e,champagne=0xf4ce8c
 // Polished railing and recessed strips around three glazed sides.
 for(const s of [-1,1]){
  const x=s*1.93
  for(let y of [.09,2.92])trim.box(navy,x,y,0,.095,.22,3.7,alloy)
  trim.box(0x111a31,x,1.54,1.04,.17,2.91,1.39,alloy)
  for(let z of [-1.76,.37,1.26]){
   trim.box(brass,x*.939,1.47,z,.093,3.08,.047,alloy)
   trim.box(champagne,x*.907,1.47,z,.03,3.03,.026,led)
  }
  trim.line(champagne,[x*.857,.87,-1.54],[x*.857,.87,1.42],.039,alloy)
  trim.box(dark,s*.984,1.47,-1.73,.05,3.03,.086,alloy)
  trim.box(champagne,s*.984,1.47,-1.68,.012,3.03,.012,led)
  {
   const y=s<0?.1:2.91
   trim.box(0x171d2e,0,y,-1.72,3.75,.203,.147,alloy)
   trim.box(champagne,0,y,-1.626,3.72,.019,.019,led)
  }
  trim.box(navy,s*.895,1.45,1.684,1.78,2.93,.157,alloy)
  for(let z of [-1.5,1.41])trim.orb(brass,x*.857,.87,z,.065,.065,.065,alloy)
 }
 trim.box(0x171e32,0,3.06,0,4,.18,3.65,alloy)
 trim.box(0x212a44,0,-.092,0,4,.18,3.68,alloy)
 for(let i=-5;i<=5;i++){
  trim.box(0x485065,i*.348,.008,0,.339,.011,3.61,alloy)
  trim.box(i%2===0?champagne:ice,i*.348,2.96,.04,.093,.018,3.02,led)
 }
 for(let s of [-1,1]){
  trim.box(brass,s*.023,1.5,1.58,.024,3,.034,alloy)
  trim.box(champagne,s*1.58,1.47,1.564,.036,2.8,.02,led)
 }
 trim.line(champagne,[-1.77,.87,-1.54],[1.77,.87,-1.54],.042,alloy)
 trim.line(0xffecbd,[-1.77,.884,-1.499],[1.77,.884,-1.499],.007,led)
 for(let x of [-1.6,-.98,.98,1.6])trim.line(brass,[x,.87,-1.73],[x,.87,-1.54],.035,alloy)
 trim.box(navy,0,2.726,-1.62,.66,.207,.119,alloy)
 trim.box(brass,0,2.62,-1.61,.69,.014,.12,alloy)
 trim.done()
 const display=paint(384,112,()=>{})
 const readout=new T.Mesh(new T.PlaneGeometry(.6,.173),new T.MeshBasicMaterial({map:display}))
 readout.position.set(0,2.725,-1.553);cabin.add(readout)
 const glassMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:env.time,wet:{value:0}},vertexShader:`
  varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:common+`varying vec2 st;uniform float wet,time;
 void main(){
  vec2 q=st*vec2(64.,28.);q.y+=time*(.19+.69*hash(vec2(floor(q.x),3.)));
  vec2 id=floor(q);vec2 f=fract(q)-.5;
  float seed=hash(id);
  f.x+=(seed-.5)*.55;f.y*=1.21;
  float r=length(f);
  float bead=wet*step(.53,seed)*(1.-smoothstep(.052,.114,r));
  float glint=smoothstep(.023,.086,-f.y);
  float sheen=pow(max(0.,cos(st.x*33.+st.y*2.)),19.);
  gl_FragColor=vec4(mix(vec3(.56,.76,1.),vec3(.97,.93,.86),glint),.017+.045*sheen+(.16+.57*glint)*bead);
 }`})
 for(let s of [-1,1]){
  const side=new T.Mesh(new T.PlaneGeometry(2.08,2.93),glassMat)
  side.position.set(1.886*s,1.49,-.668);side.rotation.y=-s*PI/2;cabin.add(side)
 }
 const glass=new T.Mesh(new T.PlaneGeometry(3.8,2.93),glassMat)
 glass.position.set(0,1.51,-1.726);cabin.add(glass)
 top.box(steel,0,-.26,1,14,.5,8)
 for(let i=-6;i<=6;i++){
  top.box(dark,i,.54,-2.91,.052,1.19,.051)
  top.box(champagne,i,.95,-2.87,.026,.11,.026,led)
 }
 top.line(brass,[-7,1.14,-2.91],[7,1.14,-2.91],.04,alloy)
 top.box(champagne,0,.075,-2.84,14,.03,.05,led)
 for(let s of [-1,1]){
  top.line(brass,[7*s,1.14,-2.91],[7*s,1.14,5],.04,alloy)
  for(let i=-2;i<=5;i++)top.box(dark,s*7,.54,i,.052,1.19,.051)
 }
 top.done()
 const state={running:!matchMedia('(prefers-reduced-motion: reduce)').matches,dir:1,level:24,speed:1}
 let height=24,hold=0,lastText=''
 function reverse(){state.dir*=-1;hold=0;state.running=true}
 function advance(dt,angle){
  if(angle===22||!state.running)return
  if(hold>0){hold-=dt;return}
  const distance=Math.min(height-1,68-height)
  height+=state.dir*dt*state.speed*Math.min(2.16,.28+Math.sqrt(distance)*.97)
  if(height>=68||height<=1){
   height=Math.max(1,Math.min(68,height));state.dir*=-1;hold=2.4
  }
  state.level=Math.round(height)
 }
 function frame(camera,target,angle){
  const phone=camera.aspect<.9
  cabin.visible=angle!==22;deck.visible=!cabin.visible
  cabin.position.y=2.4+height*.85
  const eye=cabin.position.y+1.55
  const [x,y,z,dx,dy,dz,fov]=[
   [0,eye,.42,0,-.036,-1,phone?84:77],
   [0,eye,-1.34,-.06,-.12,-1,phone?79:54],
   [1.02,eye,-.95,.66,-.14,-1,phone?82:62],
   [0,63.05,-2.53,.04,-.5,-1,phone?87:73]
  ][angle-19]
  camera.position.set(x,y,z);target.set(x+dx,y+dy,z+dz)
  camera.fov=fov
 }
 function update(t,wet,q){
  quality=q
  const night=env.night.value,cloud=env.cloud.value,dusk=env.dusk.value
  sun.set(env.sun.value.x*.21,env.sun.value.y+.133,-1).normalize()
  dome.position.copy(cabin.position)
  key.position.set(-.66,.98,.5)
  key.color.copy(C(0xffedd6).lerp(C(0xffaf84),dusk).lerp(C(0x97bbff),night))
  key.intensity=(1.69-1.13*night)*(1-.76*cloud)
  fill.color.copy(C(0xfffaff).lerp(C(0xffd8e0),dusk).lerp(C(0x819bdc),night))
  fill.groundColor.copy(C(0x947f96).lerp(C(0x374068),night))
  fill.intensity=1.65-.69*night
  scene.fog.color.copy(env.rim.value).lerp(env.midC.value,.49).lerp(C(0x242651),night*.87)
  scene.fog.density=.00527+.002*cloud+.0026*wet
  lamp.color.setScalar(.48+.58*dusk+night*1.11)
  led.color.setScalar(.96+.33*night)
  glassMat.uniforms.wet.value=wet
  const u=water.material.uniforms;u.time.value=t;u.night.value=night;u.storm.value=wet
  const txt=(state.running?(state.dir===1?'↑':'↓'):'Ⅱ')+'  '+String(state.level).padStart(2,'0')+' F'
  if(txt!==lastText){
   const c=display.image.getContext('2d')
   c.fillStyle='#101524';c.fillRect(0,0,384,112);c.fillStyle='#ffda91'
   c.font='bold 74px sans-serif';c.textAlign='center';c.fillText(txt,192,81)
   display.needsUpdate=true;lastText=txt
  }
  fair.rotation.z=t*.062
  boats.forEach((boat,k)=>{
   boat.position.x=(k%2?1:-1)*((t*(.94+k*.16)+k*67+133)%230-115)
   boat.position.z=channels[k]+Math.max(-9,Math.min(9,boat.position.x*.17))
   boat.rotation.y=Math.abs(boat.position.x)<53?-.17:0
   boat.position.y=.078*sin(t*1.24+k)
  })
  lanes.forEach(([start,speed,length],i)=>{
   const sign=i%2?1:-1
   car.position.set(((start+t*speed)%173-86.5)*sign,5.44,sign*(.52+(i%4>1?.91:0)))
   car.scale.set(length,.115,.27);car.updateMatrix();traffic.setMatrixAt(i,car.matrix)
  })
  traffic.instanceMatrix.needsUpdate=true
 }
 return {scene,state,frame,advance,reverse,update,release}
}
