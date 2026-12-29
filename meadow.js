import * as T from 'three'
import {random,timber} from './detail.js'
import {flowers} from './wildflowers.js'

const {sin,cos,PI,exp,abs,hypot}=Math,turn=PI*2
function H(x,z){
 return .27*cos(.41*x+.17*z)+.32*sin(x*.32-z*.24)+.018*(6-z)+.42*cos(.47*z)*sin(.18*x)+.028*Math.max(0,abs(x)-7)
}
const path=z=>1.45*sin((6-z)*.435)+.012*(6-z)**2-.86
const clearing=(x,z)=>hypot(x-5.65,z+14)<2||hypot(x+6.1,z+3.9)<1.46
export function createMeadow({renderer,env,sky,group,batch,paint,forestMat,pinePlane,V,C,frost}){
 const rnd=random(7231),scene=new T.Scene(),state={wind:2,flies:true}
 const sunDir=V(),air=sky.material.clone()
 air.uniforms={...env,sun:{value:sunDir},park:{value:1}}
 air.fragmentShader=air.fragmentShader.replace('-.82,.191','-.14,.32').replace('.018,.0195,dist','.034,.036,dist').replace('-.86*d.z','-.48*d.z')
 const dome=new T.Mesh(sky.geometry,air)
 dome.renderOrder=-100;scene.add(dome)
 scene.fog=new T.FogExp2()
 const sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),fill=new T.DirectionalLight()
 fill.position.set(1,2,5)
 scene.add(sun,sun.target,hemi,fill)
 const shadow=sun.shadow
 sun.castShadow=true;shadow.autoUpdate=false
 shadow.normalBias=.015;shadow.bias=-.00012;shadow.radius=2
 const grain=paint(512,512,c=>{
  c.fillStyle='#ecead9';c.fillRect(0,0,512,512)
  const noise=random(496)
  for(let i=0;i<59000;i++){
   c.fillStyle=i%2?'#826c5d55':'#ffffff97'
   c.fillRect(512*noise(),noise()*512,noise()*4,noise()*3)
  }
 })
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.repeat.set(22,22)
 const pasture=new T.MeshLambertMaterial({vertexColors:true,map:grain})
 const ground=new T.PlaneGeometry(58,58,268,268)
 ground.rotateX(-PI/2)
 const pos=ground.attributes.position,colors=[]
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i)
  const d=Math.abs(x-path(z))+.144*rnd()+.06*cos(4*z)
  let c=C(0x597a31).lerp(C(0xadad4b),.35+.22*sin(x+z)+rnd()*.38)
  if(d<.79||clearing(x,z))c=C(0xc28b5c).lerp(C(0xfdd797),rnd()*.52)
  pos.setY(i,H(x,z)+rnd()*.019-.017)
  colors.push(...c.toArray())
 }
 ground.setAttribute('color',new T.Float32BufferAttribute(colors,3));ground.computeVertexNormals()
 const land=new T.Mesh(ground,pasture)
 land.receiveShadow=true;scene.add(land)
 const distant=batch(scene),hill=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 // Concentric irregular skylines, including behind the camera.
 for(let j=0;j<4;j++){
  const g=new T.PlaneGeometry(1,1,416,8),p=g.attributes.position,col=[]
  for(let i=0;i<p.count;i++){
   const a=turn*p.getX(i),v=p.getY(i)+.5,r=30+j*22+15*v
   const wave=sin(6*a+3*j)+.46*cos(13*a+j)+.28*sin(a*22+4*j)+.14*cos(a*45-j)
   const y=1.05+j*2.13+(1.14+1.26*j)*wave+Math.abs(sin(a))*6
   const x=r*sin(a),z=-r*cos(a)
   p.setXYZ(i,x,y-(j*7+16)*v,z)
   col.push(...C([0x64784a,0x436468,0x555882,0x68669d][j]).multiplyScalar(.75+.35*cos(a*24)+rnd()*.25).toArray())
   if(j<2&&v===0&&rnd()<.88){
    let h=.92+2.4*rnd()
    distant.add(pinePlane,0x5c7476,x,y-.58,z,h*.59,h,1,new T.Quaternion().setFromAxisAngle(V(0,1,0),-a),forestMat)
   }
  }
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
  scene.add(new T.Mesh(g,hill))
 }
 const pine=forestMat.clone()
 for(let i=0;i<590;i++){
  let a=rnd()*turn,r=18+12*rnd(),x=cos(a)*r,z=sin(a)*r
  const h=(1.8+5.9*rnd())*(z<0&&abs(x)<11?.224:.86)
  distant.add(pinePlane,[0xa2be88,0x96b583,0xb7bc7b][i%3],x,H(x,z)-.63,z,.63*h,h,1,new T.Quaternion().setFromAxisAngle(V(0,1,0),-a-PI/2),pine)
 }
 distant.done()
 // Golden light wraps the treeline near the sun, falling off as the camera turns.
 const haze=new T.Sprite(new T.SpriteMaterial({depthWrite:false,depthTest:false,fog:false,blending:T.AdditiveBlending,
  map:paint(256,256,c=>{
   const g=c.createRadialGradient(128,128,0,128,128,128)
   for(const [r,a] of [[0,.91],[.19,.38],[.56,.09],[1,0]])g.addColorStop(r,'rgba(255,156,64,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,256,256)
  })
 }))
 haze.scale.set(13,10,1);haze.renderOrder=5;scene.add(haze)
 const bend=flowers(scene,env,frost,H,path,clearing)
 const village=group(scene),rural=batch(village)
 const oak=new T.MeshPhongMaterial({map:timber(paint),shininess:4})
 const glass=new T.MeshBasicMaterial(),roof=0xad4238,wood=0x914c2b,cream=0xffebbf,dark=0x532f32
 function lantern(b,x,y,z){
  b.box(dark,x,y,z,.2,.046,.2)
  b.box(0xffdd81,x,y+.146,z,.15,.26,.15,glass)
  for(let s of [-1,1])for(let t of [-1,1])b.box(dark,x+s*.081,y+.14,z+t*.081,.017,.26,.017)
  b.box(dark,x,y+.29,z,.22,.046,.22);b.orb(0xc68642,x,y+.34,z,.05)
  b.light(x,y+.14,z,.084)
 }
 const mill=group(village,5.65,H(5.65,-14),-14)
 mill.rotation.y=-.33
 const tower=batch(mill)
 function drum(top,bottom,y,h,color){
  tower.add(new T.CylinderGeometry(top,bottom,h,24),color,0,y,0,1,1,1)
 }
 drum(1.03,1.59,2.42,5.88,cream)
 const brick=new T.BoxGeometry()
 for(let j=0;j<215;j++){
  const a=j*2.4,y=.12+Math.floor((j*.587%1)*33)*.154
  if(y>2.42&&y<2.85)continue
  const r=y<.55?1.603-y*.12:1.543-y*.096
  tower.add(brick,y<.55?0xb79478:0xf6d7ae,sin(a)*r,y,cos(a)*r,.14+.14*Math.abs(cos(a*14)),.107,.036,new T.Quaternion().setFromAxisAngle(V(0,1,0),a))
 }
 drum(1.55,1.66,.11,.92,0x987566)
 for(const y of [.62,2.67,4.94,5.31])drum(1.65-y*.1,1.68-y*.1,y,.11,wood)
 for(let j=0;j<8;j++)drum(1.29-.17*j,1.52-.17*j,5.47+j*.19,.22,j%2?0xa33a40:roof)
 tower.orb(0xffb350,0,7,0,.14);tower.line(dark,[0,7,0],[0,7.68,0],.033)
 tower.box(roof,.28,7.51,0,.56,.22,.04)
 for(let j=0;j<12;j++){
  let a=turn*j/12
  tower.line(wood,[sin(a)*1.34,2.65,cos(a)*1.34],[sin(a)*1.086,5.3,cos(a)*1.086],.05)
 }
 for(let j=0;j<8;j++){
  const arch=group(mill);arch.rotation.y=j*PI/4
  const b=batch(arch)
  if(!j){
   for(let k=-6;k<=6;k++){
    const a=k*.238
    b.add(brick,0xb58458,.58*sin(a),1.72+.57*cos(a),1.482,.132,.161,.26,new T.Quaternion().setFromAxisAngle(V(0,0,1),-a))
   }
   for(let sign of [-1,1])for(let k=0;k<8;k++)b.box(0xb58458,sign*.58,.12+k*.212,1.486,.148,.193,.26)
   b.box(0x936653,0,.032,1.82,1.56,.196,.62)
   b.box(wood,0,.88,1.52,1.03,1.82,.18,oak)
   b.orb(wood,0,1.74,1.52,.51,.44,.091,oak)
   for(let k=-3;k<=3;k++)b.box(dark,k*.132,.86,1.624,.016,1.7,.021)
   for(let y of [.25,1.5])b.box(dark,0,y,1.626,.98,.068,.04)
   b.orb(0xffce72,.32,.9,1.68,.056)
   lantern(b,-.76,1.63,1.41)
  }
  const y=j%2?3.69:1.69,z=j%2?1.19:1.431
  if(j){
   b.box(dark,0,y,z-.045,.64,1.08,.26)
   for(let side of [-1,1]){
    b.box(wood,side*.4,y,z-.05,.159,1.04,.1,oak)
    for(let k=-3;k<=3;k++)b.box(0xca7c4c,side*.4,y+k*.124,z+.01,.156,.051,.039)
   }
   b.box(0xffc16e,0,y,z+.09,.52,.95,.04,glass)
   b.box(wood,0,y,z+.125,.05,.96,.05);b.box(wood,0,y,z+.125,.55,.05,.05)
   b.box(wood,0,y-.56,z+.09,.91,.116,.31)
   b.box(0xb05a3a,0,y-.48,z+.188,.71,.127,.162)
   for(let k=-4;k<=4;k++){
    b.orb(0x6d9535,k*.075,y-.388,z+.19,.086,.067,.082)
    b.orb(k%2?0xff688e:0xffefda,k*.079,y-.35+.06*cos(k*4),z+.23,.054)
   }
  }
  b.done()
 }
 tower.line(dark,[0,4.79,1],[0,4.79,1.87],.172);tower.done()
 const rotor=group(mill,0,4.79,1.86)
 rotor.rotation.z=.62
 const hub=batch(rotor)
 hub.orb(wood,0,0,0,.33,.33,.26);hub.orb(0xf1b64a,0,0,.25,.137);hub.done()
 for(let j=0;j<4;j++){
  let arm=group(rotor);arm.rotation.z=j*PI/2
  const b=batch(arm)
  b.box(wood,0,1.75,0,.123,3.52,.135,oak)
  b.box(cream,.33,2.2,-.045,.61,2.52,.027)
  b.box(wood,.65,2.2,0,.049,2.6,.05)
  for(let k=0;k<9;k++)b.box(wood,.33,.94+k*.314,0,.77,.044,.056)
  b.box(roof,.33,3.28,.008,.61,.123,.032)
  b.done()
 }
 // A footpath, split rails and a reading bench.
 for(let i=0;i<495;i++){
  let z=rnd()*23-14,x=path(z)+1.34*(rnd()-.5),r=.014+.037*rnd()
  rural.orb(i%2?0xdca970:0xa48561,x,H(x,z)-.009,z,r*1.4,r*.6,r)
 }
 for(let side of [-1,1]){
  let prev
  for(let i=0;i<10;i++){
   const z=1.5-1.72*i,x=side<0?-9+.36*z:4.28-.33*z+.57*cos(z*.53),y=H(x,z)
   rural.box(wood,x,y+.48,z,.154,1.24,.15,oak)
   rural.box(0xca8553,x,y+1.09,z,.21,.062,.2,oak)
   if(i%4===0)lantern(rural,x,y+1.14,z)
   if(prev)for(let h of [.46,.87])rural.line(0xc08855,[x,y+h,z],[prev.x,prev.y+h,prev.z],.071,oak)
   prev={x,y,z}
  }
 }
 const seat=group(village,-6.1,H(-6.1,-3.9),-3.9);seat.rotation.y=.47
 const bench=batch(seat)
 for(let s of [-1,1])for(let t of [-1,1]){
  bench.box(dark,.91*s,.22,.25*t,.119,.65,.13)
  if(t<0)bench.box(dark,.91*s,.8,-.26,.11,.88,.11)
 }
 for(let j=0;j<4;j++){
  bench.box(0xdf9552,0,.53,-.24+j*.16,2.17,.076,.145,oak)
  if(j<3)bench.box(0xd38952,0,.76+j*.17,-.275,2.17,.149,.075,oak)
 }
 bench.done()
 const lamp=V(-7.38,H(-7.38,-3.2)+2,-3.2)
 rural.line(dark,[lamp.x,lamp.y-2.16,lamp.z],lamp.toArray(),.069)
 lantern(rural,...lamp.toArray())
 const lanternLight=new T.PointLight(0xffa33e,4,6)
 lanternLight.position.copy(lamp).add(V(.24,.19,.11))
 const doorLight=new T.PointLight(0xffad52,2.2,4.6)
 doorLight.position.set(-.74,1.84,1.81);mill.add(doorLight)
 scene.add(lanternLight)

 const leaves=new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.5,map:paint(256,256,c=>{
  const rand=random(320)
  for(let i=0;i<385;i++){
   const a=turn*rand(),r=(102+15*sin(a*5))*Math.sqrt(rand())
   c.fillStyle=['#fffde7','#c8dcbb','#b6b89e','#fafae2'][i%4]
   c.beginPath();c.ellipse(128+r*sin(a),128+r*cos(a),3+rand()*12,2+rand()*6,rand()*PI,0,turn);c.fill()
  }
 })})
 const spray=new T.PlaneGeometry()
 const branch=new T.CylinderGeometry(.51,1,1,9)
 function limb(a,b,r){
  const dir=V(...b).sub(V(...a)),p=V(...a).lerp(V(...b),.5)
  rural.add(branch,0x644439,p.x,p.y,p.z,r,dir.length()+r*.32,r,new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()),oak)
 }
 function tree(x,z,h){
  let y=H(x,z)-.18
  const joint=[x-.36,y+.38*h,z]
  limb([x,y,z],joint,h*.045)
  for(let i=0;i<6;i++)limb([x-.085,y+.79,z],[x+.68*cos(i),y+.06,z+.68*sin(i)],h*.023)
  limb(joint,[x-.1,y+.85*h,z],h*.025)
  for(let j=0;j<12;j++){
   let a=j*2.4,l=h*(.424-.03*j)
   const end=[x+cos(a)*l,y+h*(.57+j*.031+.13*rnd()),z+sin(a)*l]
   const mid=[x-.3+cos(a)*l*.52,end[1]-(.18+.052*cos(a))*h,z+sin(a)*l*.53]
   const fork=[x-.36+.024*j,y+(.365+.027*j)*h,z]
   limb(fork,mid,.014*h);limb(mid,end,.009*h)
   limb(mid,[mid[0]-.52,mid[1]+h*.126,mid[2]-.38],.006*h)
   const shade=[0x3e713f,0x7e9e47,0xd9bb4c,0x689645][j%4]
   for(let k=0;k<34;k++){
    const [u,v,w]=end.map((p,i)=>p+(rnd()-.5)*h*(i===1?.22:.32))
    rural.add(spray,shade,u,v,w,h*.234,h*.176,1,new T.Quaternion().setFromEuler(new T.Euler(rnd()*2-1,rnd()*PI,rnd()*3)),leaves)
   }
  }
 }
 for(const args of [[-8,-5.66,7.42],[-11,-8,6.2],[13.8,-6.85,7.4],[9.2,4,6.8],[-8.9,7,7.1],[-13,-1,8],[1,14,6]])tree(...args)
 rural.done()
 village.traverse(m=>{
  if(m.isMesh&&!m.material.isMeshBasicMaterial)m.castShadow=m.receiveShadow=true
 })
 // A small number of bright insects drift in and out of focus close to the path.
 const seeds=[]
 for(let i=0;i<540;i++){
  let x=rnd()*30-15,z=rnd()*25-16
  if(i<102){x=-8+rnd()*7;z=-6+rnd()*10}
  seeds.push(x,H(x,z)+.43+rnd()**2*1.79,z)
 }
 const fx=new T.BufferGeometry()
 fx.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
 const power={value:0},pixels={value:1}
 const sparks=new T.Points(fx,new T.ShaderMaterial({
  uniforms:{t:env.time,power,pixels},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`uniform float t,power,pixels;varying float lum;
  void main(){
   float a=position.x*36.32+position.z*11.7;
   vec3 p=position+vec3(.43*sin(t*.85+a),.22*sin(t*1.12+a)+.14*cos(t*.4+a),.46*cos(t*.61+a));
   vec4 v=modelViewMatrix*vec4(p,1.);
   float pulse=.5+.5*sin(a+t*(1.7+.5*cos(a))+.57*cos(t*1.47+a));
   lum=power*(.047+.94*pulse*pulse)*smoothstep(.41,1.4,-v.z)*(1.-smoothstep(9.,21.,-v.z));
   gl_PointSize=clamp(pixels*(.192+.203*pulse)/-v.z,3.,104.);
   gl_Position=projectionMatrix*v;
  }`,
  fragmentShader:`varying float lum;void main(){
   float r=length(gl_PointCoord-.5)*2.;
   vec3 glow=vec3(.87,1.,.093)*exp(-5.*r)+vec3(1.65,1.22,.39)*(1.-smoothstep(.04,.14,r));
   gl_FragColor=vec4(glow,lum*(1.-smoothstep(.58,1.,r)));
  }`}))
 scene.add(sparks)
 const petalGeo=new T.SphereGeometry(1,7,4),petals=new T.InstancedMesh(petalGeo,new T.MeshPhongMaterial(),124)
 const drift=Array.from({length:petals.count},(_,i)=>{
  petals.setColorAt(i,C([0xff6391,0xffebf4,0xffc6cc,0xff7c92][i%4]))
  return {x:rnd(),y:rnd(),z:rnd(),s:rnd()+.48}
 })
 scene.add(petals);petals.frustumCulled=false
 const center=V(),obj=new T.Object3D()
 let age=10
 function trigger(camera){
  camera.getWorldDirection(center).multiplyScalar(4.4).add(camera.position)
  age=0
 }
 function frame(camera,target,angle){
  const phone=camera.aspect<.82
  const [x,z,h,tx,ty,tz,fov]=[
   [0,7,1.86,phone?2.35:0,1.84,-14,54],
   [-3.87,4.6,.947,1,1.63,-14,61],
   [8.34,-2.23,2.75,phone?5.3:1.93,3.64,-14,61],
   [-2.6,1.5,1.19,-6.27,2.2,-5.7,58]
  ][angle-15]
  camera.position.set(x,H(x,z)+h,z);target.set(tx,ty,tz)
  camera.fov=phone?fov+21:fov
 }
 let last=-10,previous=-1
 function release(){
  if(shadow.map){shadow.map.dispose();shadow.map=null}
  last=-10
 }
 function update(t,dt,camera,angle,quality,wet,ice){
  const day=env.sun.value,night=env.night.value,dusk=env.dusk.value,cloud=env.cloud.value
  sunDir.set(day.x*(.147+day.y*day.y*2.58),day.y*1.49+.118,-1).normalize()
  haze.position.copy(camera.position).addScaledVector(sunDir,14)
  haze.material.opacity=.72*dusk*(1-night)*(1-cloud)
  pine.color.copy(forestMat.color)
  scene.fog.color.copy(env.rim.value).lerp(env.midC.value,.27).lerp(C(0x252961),night*.89)
  scene.fog.density=.0265+.009*cloud+.012*wet
  hemi.color.copy(C(0xfffaff).lerp(C(0xffd7e4),dusk).lerp(C(0x93abff),night))
  hemi.groundColor.copy(C(0xcbb3ad).lerp(C(0x534775),night))
  hemi.intensity=1.42-.46*night-.23*cloud
  fill.color.copy(C(0xffeee1).lerp(C(0xffb99e),dusk).lerp(C(0x7e9cef),night))
  fill.intensity=.56-.36*night
  sun.color.copy(C(0xfffaf0).lerp(C(0xffb266),dusk).lerp(C(0x91baff),night))
  sun.intensity=(2.95+.52*dusk-night*1.42)*(1-.91*cloud)
  glass.color.setScalar(.5+1.37*night+.64*dusk)
  doorLight.intensity=night*5.6+1.5*dusk
  lanternLight.intensity=night*11.3+3.32*dusk
  pasture.color.copy(C(0xffffff).lerp(C(0xe2efff),ice*.76))
  pasture.emissive.setRGB(.31*ice,.34*ice,.37*ice).multiplyScalar(1-.87*night)
  const size=[768,1536,2048][quality]
  renderer.shadowMap.enabled=true
  if(shadow.mapSize.x!==size){
   release();shadow.mapSize.set(size,size)
  }
  if(t-last>[.19,.083,.042][quality]||angle!==previous||last>t){
   const span=angle===18?10:angle===16?12:17
   Object.assign(shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.5,far:88})
   shadow.camera.updateProjectionMatrix()
   sun.target.position.set(camera.position.x,1,camera.position.z-6)
   sun.position.copy(sunDir).lerp(V(-.28,.47,-1),night)
   sun.position.y=Math.max(.18,sun.position.y)
   sun.position.normalize().multiplyScalar(43).add(sun.target.position)
   shadow.needsUpdate=true;last=t;previous=angle
  }
  age+=dt
  const burst=Math.min(1,age*3)*exp(-age*.67)
  bend(state.wind,burst,quality,dt)
  rotor.rotation.z-=dt*([.018,.074,.165][state.wind]+burst*.22)
  power.value=(state.flies?1:0)*Math.min(1,night*1.88+.36*dusk)*(1-.86*wet-.94*ice)
  sparks.visible=power.value>.01
  pixels.value=renderer.domElement.height*camera.zoom*.52/Math.tan(camera.fov*PI/360)
  petals.visible=age<5
  if(petals.visible)drift.forEach(({x,y,z,s},i)=>{
   const a=age*(.91+.2*s),r=.041*s*Math.min(1,age*3,5-age)
   obj.position.set(center.x+10*x-8+1.65*a,center.y+2.7*y-2.1+1.44*a-.36*a*a+.26*sin(i+a*3),center.z+z*8-4+.47*cos(i+a*2))
   obj.rotation.set(i+a*3.5,i*35+a*s*3,a*4)
   obj.scale.set(r,.125*r,r*1.45);obj.updateMatrix();petals.setMatrixAt(i,obj.matrix)
  })
  petals.instanceMatrix.needsUpdate=petals.visible
 }
 return {frame,scene,update,state,release,trigger}
}
