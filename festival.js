import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {random,timber} from './detail.js'
import {choreography} from './pyro.js'

const {PI,sin,cos,min,max}=Math
export function createFestival({env,sky,paint,V,C,group,batch,common,forestMat,pinePlane,cue}){
 const rand=random(4131),scene=new T.Scene(),sun=V()
 scene.fog=new T.FogExp2(0x594b7d,.006)
 const skyMat=sky.material.clone()
 skyMat.uniforms={...env,park:{value:1},sun:{value:sun}}
 skyMat.fragmentShader=skyMat.fragmentShader.replace('-.82,.191','-.59,.424').replace('-.86*d.z','-.47*d.z')
 const dome=new T.Mesh(sky.geometry,skyMat)
 dome.renderOrder=-100;scene.add(dome)
 const fireworks=group(scene),show=choreography(fireworks,common,cue)
 const fill=new T.HemisphereLight(),key=new T.DirectionalLight(),flash=new T.DirectionalLight()
 flash.position.set(0,25,-43)
 scene.add(fill,key,flash)
 const land=batch(scene),lamp=new T.MeshBasicMaterial({fog:false}),glints=[]
 const amber=0xffb053,white=0xffe7a3,rose=0xff806b,slate=0x314165,brass=0xbe7742
 function glow(x,y,z,size,color=amber){
  glints.push([x,y,z,size,...C(color).toArray()])
 }
 // Broken ridgelines and overlapping folds give distant peaks a softer silhouette.
 const ranges=[]
 for(let j=0;j<3;j++){
  const r=214-j*52,p=[],rgb=[],N=900
  for(let i=0;i<=N;i++){
   const a=2*PI*i/N,phase=j*3
   const h=r*(.091-j*.024+.077*(1-cos(a*4))+.038*sin(a*14+phase)+.017*cos(a*41)+.011*sin(a*89+phase)+rand()*.012)
   const shade=.68+.24*sin(a*41+phase)+.13*rand()
   for(let k=0;k<3;k++){
    const d=r*(1-k*.074)
    p.push(d*sin(a),k===2?-2:h*(1-k*.48),-d*cos(a))
    const v=shade+.18*k;rgb.push(v,v,v)
   }
  }
  const g=new T.BufferGeometry(),ix=[]
  for(let i=0;i<N*3;i++)if(i%3!==2)ix.push(i,i+1,i+3,i+3,i+1,i+4)
  g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  ranges.push(mat);scene.add(new T.Mesh(g,mat))
 }
 const trees=forestMat.clone(),rock=new T.IcosahedronGeometry(1,0)
 function stone(c,x,y,z,w,h,d){land.add(rock,c,x,y,z,w,h,d)}
 function pine(x,y,z,h,a=0){
  land.add(pinePlane,rand()<.5?0xd9faff:0xffffff,x,y,z,h*.55,h,1,new T.Quaternion().setFromAxisAngle(V(0,1,0),a),trees)
 }
 for(let i=0;i<700;i++){
  const a=PI*2*i/700,r=77+6*cos(7*a)+rand()*5,h=1+3*rand()+2*sin(3*a)**2
  const x=r*sin(a),z=-r*cos(a)
  stone(0x243551,x,-.3,z,4,h*.36,3)
  pine(x,.36,z,h,-a)
 }
 // Lighted waterfront, with a tiny moving wheel beyond the launching barges.
 const town=group(scene,28,0,-62),city=batch(town)
 for(let i=0;i<34;i++){
  const x=-9+i*1.04,z=-rand()*7,w=1.3+rand()*1.6,h=1.6+rand()**1.6*(3+10*sin(i*.1)**2)
  city.box(i%2?0x51678b:slate,x,h*.5,z,w,h,1.7)
  city.box(slate,x,h+.18,z,w*.63,.43,1.2)
  if(h>8){
   city.box(slate,x,h+1,z,.11,2.2,.11)
   city.orb(rose,x,h+2.1,z,.093,.093,.093,lamp)
   city.box(0x8ceeff,x,h-.18,z+.87,w,.074,.04,lamp)
  }
  for(let y=.69;y<h-.3;y+=.47)for(let l=.26;l<w-.1;l+=.38)if(rand()<.47)
   city.box(rand()<.5?0xffd48a:0xb0d7ff,x-w/2+l,y,z+.86,.16,.21,.04,lamp)
 }
 city.done()
 const wheel=group(scene,15,5.57,-58),rim=batch(wheel)
 for(const s of [-1,1])land.line(white,[15,5.57,-57.8],[15+s*2,.45,-57.8],.095,lamp)
 for(let i=0;i<100;i++){
  const a=i*PI/50,pt=t=>[4.39*cos(t),4.39*sin(t),0]
  rim.line(0xffbfa2,pt(a),pt(a+.063),.046,lamp)
  if(i%5===0){
   rim.line(0xffaf76,[0,0,0],pt(a),.022,lamp)
   rim.orb(i%2?0xff9bce:white,...pt(a),.19,.21,.18,lamp)
  }
 }
 rim.orb(white,0,0,0,.38,.38,.24,lamp);rim.done()
 glow(15,5.57,-57.3,4)
 for(let i=0;i<140;i++){
  const x=i*.84-52,y=rand()*.48+.5,z=-56+sin(i*.08)*3
  stone(slate,x,-.2,z,2,.67,1.2)
  if(rand()<.63){
   land.orb(white,x,y,z+.8,.092,.104,.092,lamp);glow(x,y,z+1,1.9)
  }
 }
 const roof=new T.ConeGeometry(1,1,4,1,false,PI/4)
 function house(x,z,s){
  const b=batch(group(scene,x,.55,z))
  b.box(0x703744,0,1.13*s,0,3.6*s,2.3*s,2.7*s)
  for(let i=-2;i<=2;i++){
   b.box(i%2?white:amber,i*.64*s,1.29*s,1.36*s,.49*s,1.31*s,.07*s,lamp)
   b.box(brass,i*.64*s,1.29*s,1.42*s,.047*s,1.36*s,.05*s)
  }
  for(let y of [.6,1.63,2.1])b.box(brass,0,y*s,1.44*s,3.69*s,.08*s,.1*s)
  for(let k=0;k<2;k++){
   b.add(roof,slate,0,(2.77+k*1.19)*s,0,(3.42-k)*s,s*1.45,(2.91-k)*s)
   b.box(0x4d293b,0,(2.05+k*1.18)*s,0,(4.83-k*1.42)*s,.22*s,(4.14-k*1.42)*s)
   for(let l=-4;l<=4;l++)b.orb(amber,l*s*(.56-.16*k),(2.06+k*1.19)*s,(2.13-k*.71)*s,.056*s,.06*s,.05*s,lamp)
  }
  b.done();glow(x,1.7*s,z+s*1.5,6*s)
 }
 for(const side of [-1,1]){
  for(let i=0;i<104;i++){
   const x=side*(21+rand()*26),z=-42+rand()*42
   const h=1+max(0,Math.abs(x)-20)*.23
   stone(slate,x,-.8,z,5,h+1,4)
   pine(x,h*.59,z,3+rand()*10)
  }
  for(let i=0;i<38;i++){
   const x=side*(11+i*.56),z=-29+sin(i*.41)*1.2
   stone(0x2e4a55,x,-.43,z,2,1.23,2.2)
   pine(x,.51,z,1.8+rand()*4.8)
  }
  for(let i=0;i<7;i++)house(side*(12+i*2.9),-27+rand()*2.1,.45+rand()*.52)
  for(let i=0;i<45;i++){
   const x=side*(13+i*.44),z=-23+.7*sin(i*.2)
   stone(slate,x,-.17,z-1,1,.74,1.3)
   land.orb(amber,x,.72,z,.085,.13,.085,lamp);glow(x,.74,z+.15,1.5)
  }
  for(let i=0;i<11;i++){
   const x=side*(8.55+rand()*6),z=rand()*5
   land.orb(0x28354b,x,-.23,z,2.2,1.34,1.94)
   pine(x,.65,z,3.8+rand()*8.2)
  }
 }
 land.done()
 const paper=new T.MeshBasicMaterial({map:paint(128,256,(c,w,h)=>{
  const g=c.createRadialGradient(w/2,h*.6,3,w/2,h*.55,h*.57)
  g.addColorStop(0,'#fffde3');g.addColorStop(.51,'#ffe88e');g.addColorStop(1,'#b2492b')
  c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#8e321824'
  for(let i=0;i<h;i+=9)c.fillRect(0,i,w,2)
 })})
 const wood=new T.MeshPhongMaterial({map:timber(paint)})
 const dock=batch(scene)
 for(let i=0;i<34;i++)dock.box(i%2?0xbd7458:0xa16b54,0,.62,6.3+i*.33,15,.24,.325,wood)
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const x=s*(2.3+1.64*i),z=6.55
   dock.box(0x9a4a39,x,.89,z,.21,2.42,.21,wood)
   for(const y of [1.02,1.85,2.08])dock.box(brass,x,y,z,.254,.067,.254)
   dock.box(0x351f37,x,2.18,z,.34,.115,.34)
   dock.box(0xffffff,x,2.49,z,.254,.53,.254,paper)
   dock.add(roof,0x452b42,x,2.868,z,.36,.23,.36)
   dock.orb(brass,x,3,z,.05)
   for(const a of [-1,1])for(const k of [-1,1])dock.box(0x57303b,x+.127*a,2.49,z+.127*k,.024,.54,.024)
   glow(x,2.5,z+.19,1.59)
   if(!i){
    const light=new T.PointLight(0xff963c,2.4,5)
    light.position.set(x,2.44,z+.26);scene.add(light)
   }
   if(i===3)continue
   for(const y of [1,1.75])dock.box(0x8a463c,x+s*.82,y,z,1.65,.11,.15,wood)
   for(let k=1;k<8;k++)dock.box(0x733440,x+s*k*.205,1.36,z,.05,.74,.05)
  }
 }
 dock.done()
 const boats=group(scene),float=batch(boats)
 for(let i=0;i<42;i++){
  const z=5-rand()*45,x=(rand()-.5)*(20-z*.48),h=.13+.2*rand()
  float.box(0x552842,x,.039,z,h*1.38,.091,h*1.38)
  float.box(i%3?amber:rose,x,h*.5+.09,z,h*.78,h,h*.78,lamp)
  float.box(white,x,h*.47+.09,z+h*.4,h*.47,h*.73,.026,lamp)
  glow(x,.07+h*.54,z+h*.5,4*h)
 }
 float.done()
 const gl=new T.BufferGeometry()
 gl.setAttribute('position',new T.Float32BufferAttribute(glints.flatMap(p=>p.slice(0,3)),3))
 gl.setAttribute('radius',new T.Float32BufferAttribute(glints.map(p=>p[3]),1))
 gl.setAttribute('tint',new T.Float32BufferAttribute(glints.flatMap(p=>p.slice(4)),3))
 const lights=new T.Points(gl,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:env,
  vertexShader:`attribute float radius;attribute vec3 tint;varying vec3 c;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
    c=tint;gl_PointSize=clamp(630.*radius/-p.z,2.,200.);}`,
  fragmentShader:`varying vec3 c;uniform float night;
   void main(){float r=length(gl_PointCoord-.5);
    gl_FragColor=vec4(c,exp(-r*10.)*(.29+.65*night));}`
 }))
 scene.add(lights)
 // The reflected camera sees the same geometry, particles and launch trails.
 const water=new Reflector(new T.PlaneGeometry(510,510),{textureWidth:640,textureHeight:384,multisample:0,shader:{
  uniforms:{...Reflector.ReflectorShader.uniforms,time:{value:0},night:{value:0},storm:{value:0},column:{value:show.reflections},shade:{value:show.shades}},
  vertexShader:`uniform mat4 textureMatrix;varying vec4 ref;varying vec3 p;
   void main(){ref=textureMatrix*vec4(position,1.);p=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:common+`uniform sampler2D tDiffuse;uniform float time,night,storm;uniform vec4 column[7];uniform vec3 shade[7];
   varying vec4 ref;varying vec3 p;
   void main(){
    float d=distance(p,cameraPosition);
    vec2 f=p.xz*vec2(1.27,7.3);
    float h=n(f*.29+time*.26)-.5;
    float v=n(f+time*.74)-.5+.66*h+.46*(n(f*2.2-time*.82)-.5);
    float rough=clamp(23./d,.31,1.35)*(1.+storm);
    vec2 uv=ref.xy/ref.w+vec2(h*.006,v*.042)*rough;
    vec3 tint=mix(vec3(.043,.21,.34),vec3(.008,.019,.073),night);
    vec3 c=texture2D(tDiffuse,uv).rgb;
    vec2 dy=vec2(0.,.012*rough);
    vec3 scatter=texture2D(tDiffuse,uv+dy).rgb+texture2D(tDiffuse,uv-dy).rgb;
    c=c*.68+scatter*.16;
    // Broken, elongated highlights from the bright shells above the mirror frustum.
    vec2 dir=normalize(p.xz-cameraPosition.xz);
    for(int i=0;i<7;i++){
     vec4 src=column[i];
     if(src.w>0.){
      vec2 delta=src.xy-cameraPosition.xz;
      float lateral=(dir.x*delta.y-dir.y*delta.x)/src.z+.47*h+.24*v;
      float visible=smoothstep(0.,.8,dot(dir,normalize(delta)));
      float ripple=(.13+pow(clamp(.43+v,0.,1.),4.)*3.);
      c+=shade[i]*src.w*visible*ripple*exp(-lateral*lateral*4.)*smoothstep(0.,.21,cameraPosition.y/d);
     }
    }
    gl_FragColor=vec4(tint*(.29+.16*v)+c*vec3(.79,.85,.92)*(.94+.38*v),1.);
    #include <colorspace_fragment>
   }`
 }})
 water.rotation.x=-PI/2;scene.add(water)
 const reflect=water.onBeforeRender
 let last=-1,quality=1,active=false,view=-1
 water.onBeforeRender=function(...args){
  if(active&&env.time.value-last<[.084,.045,.021][quality])return
  const w=[464,828,1216][quality],aspect=args[2].aspect
  this.getRenderTarget().setSize(Math.round(w*min(1,aspect)),Math.round(w*min(1,1/aspect)))
  active=true;last=env.time.value
  // Foreshorten the high shells in the rippled reflection, keeping launch points fixed.
  fireworks.scale.y=.52;fireworks.updateMatrixWorld(true)
  try{reflect.apply(this,args)}
  finally{fireworks.scale.y=1;fireworks.updateMatrixWorld(true)}
 }
 function release(){if(active){water.getRenderTarget().dispose();active=false}}
 function frame(camera,target,angle,t){
  if(view!==angle||last>t){last=-1;view=angle}
  const narrow=T.MathUtils.clamp((1.2-camera.aspect)/.82,0,1)
  const [x,y,z,up,fov]=[
   [0,3.45,14,10.2,60],
   [-.85,1.96,9.24,11.2,63],
   [1.2,.99+.044*sin(t*1.34),-4,11.3,76],
   [0,1.53,-16,25,81]
  ][angle-23]
  camera.position.set(x,y,z+(angle===24?1.4:6)*narrow)
  target.set(0,y+up,-46)
  camera.fov=fov+10*narrow
 }
 function update(t,dt,camera,wet,q){
  quality=q
  const night=env.night.value,dusk=env.dusk.value,cloud=env.cloud.value
  const wash=show.render(dt,camera.aspect,q,night)
  flash.color.copy(wash);flash.intensity=.85
  sun.copy(env.sun.value);sun.x*=.57;sun.normalize()
  key.position.copy(sun);key.position.y=max(.27,key.position.y)
  key.color.copy(C(0xffe8be)).lerp(C(0xffa05f),dusk).lerp(C(0xa4bcff),night)
  key.intensity=(2.15-1.5*night)*(1-.7*cloud)
  fill.color.copy(C(0xe9eeff)).lerp(C(0x8391da),night)
  fill.groundColor.copy(C(0xc77a55)).lerp(C(0x584581),night)
  fill.intensity=1.65-.82*night
  lamp.color.setScalar(.46+.49*dusk+.82*night)
  scene.fog.color.copy(env.rim.value).lerp(C(0x674b82),night*.65).add(wash.clone().multiplyScalar(.04))
  scene.fog.density=.005+.008*cloud
  ranges.forEach((m,i)=>m.color.copy(C([0x817ca2,0x536b8c,0x325473][i])).multiplyScalar(1-.87*night).lerp(env.rim.value,.21-i*.099))
  trees.color.copy(forestMat.color).add(wash.clone().multiplyScalar(.085))
  wheel.rotation.z=t*.074
  boats.position.y=.035*sin(t*1.2)
  const u=water.material.uniforms
  u.time.value=t;u.night.value=night;u.storm.value=wet
 }
 return {...show,scene,frame,update,release}
}
