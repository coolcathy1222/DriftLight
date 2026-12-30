import {riverDistrict,cabinGlass} from './skyline.js'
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
    float farView=smoothstep(59.,175.,length(origin.xz-cameraPosition.xz));
    vec2 uv=vec2(x*(.85+.75*id),y*1.16);
    vec2 a=clamp(fwidth(uv)*.5,.001,.48);
    vec2 f=abs(fract(uv)-.5);
    vec2 windowMask=1.-smoothstep(vec2(.436,.321)-a,vec2(.436,.321)+a,f);
    float pane=windowMask.x*windowMask.y;
    float k=hash(floor(uv)+id);
    float suite=hash(floor(uv*vec2(.34,1.))+id*39.7);
    float occupied=smoothstep(.55,.78,k*.35+suite*.65);
    float shade=.62+.38*smoothstep(.03,.28,fract(uv.y));
    float blinds=1.-.77*smoothstep(.49,.55,k)*step(.71,fract(uv.y));
    float shine=pow(max(0.,.5+.5*sin(.56*x+id*28.+.066*y)),6.);
    float height=smoothstep(0.,46.,y);
    vec3 reflected=mix(rim,midC,.37+.58*height)*(.088+.36*shine);
    reflected+=vec3(1.,.37,.13)*shine*dusk*.45*(1.-cloud)*(1.-night);
    vec3 room=mix(vec3(1.,.49,.146),vec3(.32,.68,1.),smoothstep(.59,.7,id+.17*k));
    room*=occupied*(.18+.92*k)*(.014+.61*dusk+1.06*night)*shade*blinds;
    vec3 glass=mix(outgoingLight*.61,reflected,.45+.29*face.z)+room;
    outgoingLight=mix(outgoingLight*.29,glass,pane);
    outgoingLight*=mix(.61,1.,height)*(1.-farView*.37);
    outgoingLight+=vec3(.08,.053,.066)*(1.-night)*smoothstep(.43-a.y,.47+a.y,f.y);
    // Alternating aluminum fins and spandrels on the two nearest office facades.
    if(abs(origin.z)<14.){
     float fin=1.-smoothstep(.026,.048,abs(fract(x*.79)-.5));
     float band=1.-smoothstep(.011,.063,abs(fract(y*1.16)-.5));
     outgoingLight+=mix(vec3(.018,.036,.091),vec3(.33,.23,.21),1.-night)*(.39*fin+.16*band);
    }
   }
   #include <opaque_fragment>`)
 }
 const beacon=[ice,gold,0xff98aa,0xb49dff]
 function tower(x,z,w,d,h,type,lot=blocks){
  const tint=[0x3a5983,0x365277,0x627196,0x445376,0x51557d][type%5],edge=beacon[type%4]
  const tiers=h<12?1:1+type%3
  let y=0
  for(let j=0;j<tiers;j++){
   const height=tiers===1?h:j===0?h*.76:h*.24/(tiers-1)
   lot.box(tint,x,y+height/2,z,w,height,d,wall)
   if(h>23){
    for(let s of [-1,1]){
     lot.box(steel,x+s*w*.483,y+height*.5,z+d*.5,.19,height,.12)
     lot.box(edge,x+s*w*.477,y+height*.5,z+d*.5+.07,.054,height,.04,lamp)
    }
    if(type%2===1)for(let i=1;i<height/4;i++)lot.box(dark,x,y+4*i,z,w+.13,.19,d+.16)
   }
   y+=height
   lot.box(dark,x,y,z,w+.16,.32,d+.16)
   if(h>18||type%4===0){
    for(const s of [-1,1]){
     lot.box(edge,x,y+.19,z+s*d*.5,w+.11,.083,.094,lamp)
     lot.box(edge,x+s*w*.5,y+.19,z,.097,.083,d,lamp)
    }
   }
   w*=.78;d*=.78
  }
  lot.box(steel,x,y+.57,z,w*.57,1,d*.62)
  if(z>-135||h>21)for(let k=0;k<3;k++){
   lot.box(dark,x+(k-1)*w*.24,y+.21,z+d*.36,w*.14,.49,.86)
  }
  if(h>36&&type%2){
   const top=y+1+h*.129
   lot.line(steel,[x,y,z],[x,top,z],.082)
   lot.orb(0xff3859,x,top,z,.132,.132,.132,lamp)
  }
 }
 // Leave a cut through the skyline for the sunset, framed by two spires.
 for(let j=0;j<9;j++)for(let i=-15;i<=15;i++){
  const x=i*10+(rand()-.5)*2+3.5*sin(j*7),z=-89-j*12+2*sin(i*1.3+j)
  const valley=Math.min(1,Math.abs(x+12)/58)
  let h=(4+rand()**2*31)*(.22+.78*valley)+j*1.17
  if(j===0)h*=.31
  if(j<4&&Math.abs(x+12)<17)h*=.46
  const w=5.2+rand()*3,d=6+rand()*3,style=Math.floor(rand()*9)
  if((i+j*3)%7===0||j===0&&Math.abs(i)<3||j===2&&(i===3||i===-4))continue
  tower(x,z,w,d,h,style)
 }
 // Cull complete blocks behind the observer instead of drawing every window twice.
 const rear=group(city),rearLot=batch(rear),frustum=new T.Frustum(),projection=new T.Matrix4()
 for(let i=-11;i<=11;i++)for(let j=0;j<=5;j++){
  if(j===0&&Math.abs(i)<2)continue
  const h=6+rand()**2*38
  tower(i*13,-4+14*j,7+rand()*3.2,7+rand()*3.8,h,(i+22+j)%8,j>=2?rearLot:blocks)
 }
 for(let s of [-1,1]){
  tower(s*17,-7,7.4,7.9,s>0?36:43,s>0?5:7)
  tower(s*10,5,6,7,57,s>0?6:8)
 }
 rearLot.done()
 const rearBounds=new T.Box3().setFromObject(rear)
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
    blocks.box(steel,j*2,1.09,bank,.078,1.04,.078)
    blocks.orb(gold,j*2,1.62,bank,.086,.086,.086,lamp)
   }
  }
 }
 const district=riverDistrict({scene,blocks,env,C,lamp,wall})

 const rim=new T.TorusGeometry(1,.008,6,96)
 const fair=group(city,-12,10.36,-77.5),wheel=batch(fair)
 for(const r of [8.17,7.69,5.38])wheel.add(rim,0xff99bd,0,0,0,r,r,r,null,lamp)
 for(let j=0;j<28;j++){
  const a=PI*j/14,x=8*cos(a),y=8*sin(a)
  wheel.line(0xffb889,[0,0,0],[x,y,0],.033,lamp)
  wheel.orb(j%2?gold:0xffaad9,x,y,0,.31,.36,.29,lamp)
  wheel.orb(0xffdfb1,x,y,.25,.17,.16,.09,lamp)
  wheel.line(0xff96bd,[x,y,0],[6.62*cos(a+.106),6.62*sin(a+.106),0],.051,lamp)
 }
 wheel.orb(0xffd193,0,0,0,.64,.64,.42,lamp);wheel.done()
 for(let s of [-1,1])blocks.line(brass,[-12+4*s,.57,-76],[-12,10.36,-77.5],.27)
 // The river ferries run in separate lanes under the bridge.
 const boats=[],channels=[-27,-33,-38,-53,-60]
 for(let k=0;k<5;k++){
  const boat=group(city,0,0,channels[k]),f=batch(boat)
  f.box(dark,0,.22,0,4.41,.54,1.23)
  f.box(0xe1d2c9,0,.76,0,3.36,.59,1.11)
  f.box(steel,0,1.09,0,3.72,.094,1.2)
  for(let j=-4;j<=4;j++)for(let s of [-1,1])f.box(gold,j*.35,.78,s*.56,.24,.23,.03,lamp)
  f.box(0xffefe0,.71,1.25,0,1.51,.29,.88)
  f.box(0x382f43,0,.48,0,4.54,.072,1.31)
  f.box(0xffbd69,0,1.12,0,3.81,.032,1.24,lamp)
  f.box(steel,.87,1.29,0,1.31,.18,.94)
  for(const s of [-1,1]){
   f.line(steel,[s*1.96,.53,-.49],[s*1.96,.53,.49],.041)
   f.orb(s<0?0xf24c34:0xbfefff,s*2.15,.57,0,.073,.073,.073,lamp)
  }
  f.done();boats.push(boat)
 }
 const bridge=group(city,0,0,-44);bridge.rotation.y=-.175
 const b=batch(bridge)
 b.box(steel,0,4.85,0,244,.66,4.6)
 b.box(dark,0,5.19,0,244,.05,4.46)
 for(let i=-8;i<=8;i++){
  if(i===0)continue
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
    b.box(steel,x,(y+5.28)/2,z,.046,y-5.28,.046)
    b.orb(gold,x,y,z,.068,.068,.068,lamp);last=pos
   }
  }
 }
 for(let i=-23;i<=23;i++){
  const x=i*3.6
  for(const sign of [-1,1]){
   b.box(0xf8e2ad,x,5.222,sign*.99,1.53,.015,.047)
   b.box(gold,x,5.49,sign*2.18,.11,.34,.123,lamp)
   if(i%2===0){
    b.line(steel,[x,5.32,sign*2.15],[x,6.8,sign*2.15],.041)
    b.line(steel,[x,6.8,sign*2.15],[x,7,sign*1.82],.041)
    b.box(0xffdf95,x,6.97,sign*1.79,.24,.083,.31,lamp)
   }
  }
 }
 b.done()
 const traffic=new T.InstancedMesh(new T.BoxGeometry(),lamp,98),car=new T.Object3D()
 const vehicles=new T.InstancedMesh(traffic.geometry,new T.MeshPhongMaterial({shininess:52}),traffic.count)
 traffic.frustumCulled=vehicles.frustumCulled=false;bridge.add(traffic,vehicles)
 const lanes=Array.from({length:traffic.count},(_,i)=>{
  traffic.setColorAt(i,C(i%2?0xff453e:0xb9eaff))
  vehicles.setColorAt(i,C([0x3b5583,0xbdcfd7,0x934054,0x485171,0xe5b274][i%5]))
  return [Math.floor(i/4)*6.92+rand()*3.69,2.31+(i%4)*.32,.58+rand()*.61]
 })
 blocks.done()
 const water=new Reflector(new T.PlaneGeometry(420,63),{textureWidth:640,textureHeight:320,multisample:0,shader:{
  uniforms:{...Reflector.ReflectorShader.uniforms,time:{value:0},night:{value:0},storm:{value:0},dusk:{value:0},solar:{value:0},ferries:{value:boats.map(()=>V())}},
  vertexShader:`uniform mat4 textureMatrix;varying vec4 ref;varying vec3 p;
   void main(){ref=textureMatrix*vec4(position,1.);p=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:common+`uniform sampler2D tDiffuse;uniform float time,night,storm,dusk,solar;uniform vec3 ferries[5];
   varying vec4 ref;varying vec3 p;
   void main(){
    vec2 f=p.xz*vec2(1.2,6.9);
    float h=n(f*.27+time*.31)-.5;
    float v=n(f+time*.74)-.5+.64*h+.4*(n(f*2.1-time*.51)-.5);
    vec2 uv=ref.xy/ref.w+vec2(.007*h,.021*v)*(1.+storm);
    vec3 tint=mix(vec3(.045,.27,.41),vec3(.005,.022,.08),night);
    vec3 c=texture2D(tDiffuse,uv).rgb;
    vec2 dy=vec2(0.,.004);
    c=c*.74+.13*(texture2D(tDiffuse,uv-dy).rgb+texture2D(tDiffuse,uv+dy).rgb);
    float shine=p.x/abs(p.z)-solar+v*.14;
    c+=vec3(1.,.51,.21)*dusk*exp(-shine*shine*39.)*pow(max(.0,v+.46),3.)*(1.-storm);
    float froth=0.;
    for(int i=0;i<5;i++){
     vec3 boat=ferries[i];
     vec2 d=p.xz-boat.xy;
     float aft=-d.x*boat.z;
     float side=abs(d.y-.1768*d.x);
     float wake=exp(-abs(side-.53-.19*aft)*6.8)+.48*exp(-side*2.);
     froth+=wake*smoothstep(.0,2.,aft)*(1.-smoothstep(2.,11.,aft));
    }
    vec3 water=tint*(.28+.12*v)+c*vec3(.68,.79,.91)*(.87+.27*v);
    gl_FragColor=vec4(water+froth*(.24+.17*v)*(.94-.68*night),1.);
    #include <colorspace_fragment>
   }`
 }} )
 water.rotation.x=-PI/2;water.position.z=-45;scene.add(water)
 const reflect=water.onBeforeRender
 let last=-1,quality=1,active=false
 water.onBeforeRender=function(...args){
  if(active&&env.time.value>=last&&env.time.value-last<[.153,.069,.032][quality])return
  const w=[386,750,1080][quality],aspect=args[2].aspect
  this.getRenderTarget().setSize(Math.round(w*Math.min(1,aspect)),Math.round(w*Math.min(1,1/aspect)))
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
  for(let z of [-1.68,.34]){
   trim.box(navy,x*.971,1.49,z,.085,2.96,.114,alloy)
   trim.box(brass,x*.916,1.49,z+.038,.043,2.96,.027,alloy)
  }
  trim.box(0x111a31,x,1.54,1.04,.17,2.91,1.39,alloy)
  for(let z of [-1.76,.37,1.26]){
   trim.box(brass,x*.939,1.47,z,.093,3.08,.047,alloy)
   trim.box(champagne,x*.907,1.47,z,.03,3.03,.026,led)
  }
  trim.line(brass,[x*.857,.78,-1.54],[x*.857,.78,1.42],.032,alloy)
  trim.line(champagne,[x*.839,.79,-1.54],[x*.839,.79,1.42],.003,led)
  trim.box(brass,s*1.015,1.47,-1.70,.011,3.03,.032,alloy)
  trim.box(dark,s*.984,1.47,-1.73,.05,3.03,.086,alloy)
  trim.box(champagne,s*.984,1.47,-1.68,.012,3.03,.012,led)
  {
   const y=s<0?.1:2.91
   trim.box(0x171d2e,0,y,-1.72,3.75,.203,.147,alloy)
   trim.box(champagne,0,y,-1.626,3.72,.019,.019,led)
  }
  trim.box(navy,s*.895,1.45,1.684,1.78,2.93,.157,alloy)
  for(let z of [-1.5,1.41])trim.orb(brass,x*.857,.78,z,.051,.051,.051,alloy)
 }
 trim.box(0x171e32,0,3.06,0,4,.18,3.65,alloy)
 trim.box(0x212a44,0,-.092,0,4,.18,3.68,alloy)
 for(let i=-5;i<=5;i++){
  trim.box(0x485065,i*.348,.008,0,.339,.011,3.61,alloy)
  trim.box(i%2===0?champagne:0xffead7,i*.348,2.96,.04,.043,.018,3.02,led)
 }
 for(let s of [-1,1]){
  trim.box(brass,s*.023,1.5,1.58,.024,3,.034,alloy)
  trim.box(champagne,s*1.58,1.47,1.564,.036,2.8,.02,led)
 }
 trim.line(brass,[-1.77,.78,-1.54],[1.77,.78,-1.54],.033,alloy)
 trim.line(0x493448,[-1.77,.761,-1.515],[1.77,.761,-1.515],.008,alloy)
 for(const s of [-1,1]){
  for(let i=0;i<3;i++)trim.box(brass,s*(.387+.043*i),2.73,-1.608,.009,.139-i*.032,.035,alloy)
  for(const y of [.236,2.792])trim.box(brass,0,y,-1.693,3.55,.011,.043,alloy)
 }
 trim.line(0xffecbd,[-1.77,.791,-1.509],[1.77,.791,-1.509],.0035,led)
 for(let x of [-1.6,-.98,.98,1.6])trim.line(brass,[x,.78,-1.73],[x,.78,-1.54],.024,alloy)
 trim.box(navy,0,2.726,-1.62,.66,.207,.119,alloy)
 trim.box(brass,0,2.62,-1.61,.69,.014,.12,alloy)
 trim.done()
 const display=paint(384,112,()=>{})
 const readout=new T.Mesh(new T.PlaneGeometry(.6,.173),new T.MeshBasicMaterial({map:display}))
 readout.position.set(0,2.725,-1.553);cabin.add(readout)
 const glassMat=cabinGlass(env,common)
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
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const state={running:!reduced,dir:1,level:24,speed:1,target:null}
 let height=24,hold=0,velocity=0,lastText='',view=-1
 function reverse(){
  state.dir*=-1;hold=0;state.target=null;state.running=true
 }
 function visit(floor,instant=false){
  const goal=Math.max(1,Math.min(68,Math.round(floor)))
  hold=0
  if(instant||reduced||Math.abs(goal-height)<.001){
   height=goal;velocity=0;last=-1;state.level=goal;state.target=null;state.running=false
   if(goal===1||goal===68)state.dir=goal===1?1:-1
  }else{
   state.target=goal;state.dir=Math.sign(goal-height);state.running=true
  }
 }
 function advance(dt,angle){
  if(angle===22)return
  if(!state.running){velocity=0;return}
  if(hold>0){hold-=dt;return}
  if(height===1&&state.dir<0||height===68&&state.dir>0)state.dir*=-1
  const goal=state.target??(state.dir>0?68:1),distance=goal-height
  // Brake according to remaining distance, including after a mid-ride reversal.
  const acceleration=4.8
  const desired=Math.sign(distance)*Math.min(2.16*state.speed,Math.sqrt(2*acceleration*Math.abs(distance)))
  const next=velocity+Math.max(-acceleration*dt,Math.min(acceleration*dt,desired-velocity))
  const travel=(velocity+next)*.5*dt
  velocity=next
  height=Math.max(1,Math.min(68,height+travel))
  const arrived=distance*(goal-height)<=0,requested=state.target!==null
  if(arrived){
   height=goal;velocity=0
   if(goal===1||goal===68)state.dir=goal===1?1:-1
   if(requested){state.target=null;state.running=false}
   else hold=2.4
  }
  state.level=Math.round(height)
  return arrived&&requested
 }
 function frame(camera,target,angle){
  if(view!==angle){view=angle;last=-1}
  const phone=camera.aspect<.9
  const high=T.MathUtils.smoothstep(height,23,68)
  cabin.visible=angle!==22;deck.visible=!cabin.visible
  cabin.position.y=2.4+height*.85
  const eye=cabin.position.y+1.55
  const [x,y,z,dx,dy,dz,fov]=[
   [0,eye+.426*high,.42-.505*high,0,-.045-.126*high,-1,phone?84:77],
   [0,eye,-1.34,-.06,-.12-.54*high,-1,phone?81:54+23*high],
   [1.02,eye,-.95,.48,-.14-.38*high,-1,phone?82:62+10*high],
   [0,63.05,-2.53,.02,-.61,-1,phone?90:83]
  ][angle-19]
  camera.position.set(x,y,z);target.set(x+dx,y+dy,z+dz)
  camera.fov=fov
 }
 scene.onBeforeRender=(renderer,scene,camera)=>{
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  rear.visible=frustum.intersectsBox(rearBounds)
 }
 function update(t,wet,q){
  quality=q
  const night=env.night.value,cloud=env.cloud.value,dusk=env.dusk.value
  sun.set(env.sun.value.x*.21,env.sun.value.y+.145,-1).normalize()
  dome.position.copy(cabin.position)
  key.position.set(-.66,.98,.5)
  key.color.copy(C(0xffedd6).lerp(C(0xffaf84),dusk).lerp(C(0x97bbff),night))
  key.intensity=(1.69-1.13*night)*(1-.76*cloud)
  fill.color.copy(C(0xfffaff).lerp(C(0xffd8e0),dusk).lerp(C(0x819bdc),night))
  fill.groundColor.copy(C(0x947f96).lerp(C(0x374068),night))
  fill.intensity=1.65-.69*night
  scene.fog.color.copy(env.rim.value).lerp(env.midC.value,.49).lerp(C(0x242651),night*.87)
  scene.fog.density=.0058+.002*cloud+.0026*wet
  district(night,cloud)
  lamp.color.setScalar(.48+.58*dusk+night*1.11)
  led.color.setScalar(.96+.33*night)
  glassMat.uniforms.wet.value=wet
  const u=water.material.uniforms;u.time.value=t;u.night.value=night;u.storm.value=wet
  u.dusk.value=dusk*(1-cloud)*(1-night);u.solar.value=sun.x
  const txt=(state.running?(state.dir===1?'↑':'↓'):'Ⅱ')+'  '+String(state.level).padStart(2,'0')+' F'
  if(txt!==lastText){
   const c=display.image.getContext('2d')
   c.fillStyle='#101524';c.fillRect(0,0,384,112);c.fillStyle='#ffda91'
   c.font='bold 74px sans-serif';c.textAlign='center';c.fillText(txt,192,81)
   display.needsUpdate=true;lastText=txt
  }
  fair.rotation.z=t*.062
  boats.forEach((boat,k)=>{
   const sign=k%2?1:-1
   boat.position.x=sign*((t*(.94+k*.16)+k*67+133)%150-75)
   boat.position.z=channels[k]+boat.position.x*.1768
   boat.rotation.y=-.175+(sign<0?PI:0)
   boat.position.y=.061*sin(t*1.24+k)
   u.ferries.value[k].set(boat.position.x,boat.position.z,sign)
  })
  lanes.forEach(([start,speed,length],i)=>{
   const sign=i%2?1:-1
   car.position.set(((start+t*speed)%173-86.5)*sign,5.44,sign*(.52+(i%4>1?.91:0)))
   car.scale.set(length,.33,.38);car.updateMatrix();vehicles.setMatrixAt(i,car.matrix)
   car.position.x-=sign*(length*.5+.017)
   car.scale.set(.078,.118,.34);car.updateMatrix();traffic.setMatrixAt(i,car.matrix)
  })
  vehicles.instanceMatrix.needsUpdate=traffic.instanceMatrix.needsUpdate=true
 }
 return {scene,state,frame,advance,reverse,visit,update,release}
}
