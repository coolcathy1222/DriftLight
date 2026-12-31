import {createFestival} from './festival.js'
import {forms} from './pyro.js'
import festivalCover from './covers/fireworks.jpg'
import {createLift} from './lift.js'
import liftCover from './covers/lift.jpg'
import {createMeadow} from './meadow.js'
import meadowCover from './covers/meadow.jpg'
import {waterfront} from './waterfront.js'
import {wheelLighting, lakeShadow, aerialLayer, lens} from './lighting.js'
import {random, timber, spruce, bouquet} from './detail.js'
import {createSea} from './sea.js'
import seaCover from './covers/sea.jpg'
import {createSummit} from './summit.js'
import summitCover from './covers/summit.jpg'
import wheelCover from './covers/wheel.jpg'
import cabinCover from './covers/cabin.jpg'
import {createCabin} from './cabin.js'
import {setupAmbience} from './ambience.js'
import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
const $=id=>document.getElementById(id), V=(...p)=>new T.Vector3(...p), C=h=>new T.Color(h),pi=Math.PI,ta=pi*2,{cos,sin,max,min,exp}=Math,clamp=(v,l=0,h=1)=>max(l,min(h,v))
let seed=6543
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.075,630)
function createRenderer(){
 try{return new T.WebGLRenderer({canvas:$('view'),antialias:true,preserveDrawingBuffer:true})}
 catch(error){window.driftUnavailable();throw error}
}
const renderer=createRenderer()
scene.fog=new T.FogExp2(0xebb7b4,.004)
let hemi=new T.HemisphereLight(0xfff5fa,0xffcac3,1.85),key=new T.DirectionalLight(0xffdfa9,2.2)
scene.add(hemi,key)
const group=(base,x=0,y=0,z=0)=>{const g=new T.Group();base.add(g);g.position.set(x,y,z);return g}
const common=`
float hash(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){return .54*n(p)+.26*n(p*2.1)+.13*n(p*4.4)+.07*n(p*9.6);}
`
const env={lodge:{value:0},lanterns:{value:0},park:{value:0},time:{value:0},sun:{value:V()},topC:{value:C()},midC:{value:C()},rim:{value:C()},cloud:{value:0},night:{value:0},dusk:{value:0}}
// Painted cloud mask wrapped around the sky. The R channel records edge lighting.
function paint(w,h,fn,linear=false){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 fn(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas);if(!linear)map.colorSpace=T.SRGBColorSpace
 return map
}
const cloudMap=paint(4096,512,(c,w,h)=>{
 c.scale(1,1)
 function puff(x,y,r,light){
   let g=c.createRadialGradient(x+r*.04,y+.24*r,.1*r,x,y,r)
   g.addColorStop(0,'#303030');g.addColorStop(.67,'#818181');g.addColorStop(.88,'#f8f8f8ad');g.addColorStop(1,'#ffffff00')
   c.globalAlpha=light;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 for(let n=0;n<60;n++){
  const x=rand()*w,y=h-30-rand()**2*325,r=13+rand()**3*64
  for(let dx of [-w,0,w]){
   if(x+dx< -r*5||x+dx>w+r*5)continue
   c.save();c.translate(x+dx,y);c.scale(1,.84)
   for(let t=0;t<19;t++){
    let f=t/18,b=Math.sin(f*pi),s=(.12+rand()*.44)*r*b+.12*r
    let a=(f-.5)*r*6,v=-b*b*r*.43+rand()*r*.15
    puff(a,v,s*1.42,.63)
    for(let i=0;i<12;i++)puff(a+s*(rand()-.5)*1.8,v+s*(rand()-.8)*1.5,s*(.25+rand()*.56),.32)
   }
   c.restore()
  }
 }
},true)
cloudMap.wrapS=T.RepeatWrapping
env.puffs={value:cloudMap}
const skyHeader=common+`
varying vec3 pos;
uniform vec3 topC,midC,rim,sun;
uniform float night,time,cloud,dusk;
uniform sampler2D puffs;
uniform float park;
vec4 cloudAt(vec2 coord){
 vec2 dx=dFdx(coord),dy=dFdy(coord);
 dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
 return textureGrad(puffs,coord,dx,dy);
}
`
const skyWeather=`
 float lunar=length(d-moon);
 #ifdef SUMMIT
 float phase=(1.-smoothstep(.031,.032,lunar))*smoothstep(.028,.029,length(d-moon-vec3(.014,.01,-.005)));
 float nightCover=.75;
 #else
 float nightCover=.59;
 float phase=(1.-smoothstep(.017,.018,lunar))*smoothstep(.016,.017,length(d-moon-vec3(.006,.006,-.006)));
 #endif
 col+=vec3(.18,.26,.46)*exp(-lunar*29.)*night;
 col=mix(col,vec3(1.,.86,.62),phase*night);
 vec3 tint=vec3(1.,.51,.15);
 float vis=(1.-cloud)*smoothstep(-.022,.044,sun.y);
 col+=tint*(.32*exp(-dist*10.)+.31*exp(-dist*3.)*dusk+.9*exp(-dist*48.))*vis;
 float h=fb(uv*.6+.52*fb(uv*1.7));
 vec2 cu=vec2(atan(d.x,-d.z)*.159155+.50+time*.00055,asin(min(1.,y))*1.27);
 vec2 warp=vec2(fb(cu*vec2(160.,21.)),fb(cu*vec2(380.,59.)))-.5;
 // Use continuous noise across the back meridian viewed through the gondola.
 if(park>.5)warp=vec2(fb(d.xy*vec2(25.,27.)+d.z*9.),fb(d.xy*vec2(63.,72.)-d.z*16.))-.5;
 cu+=warp*vec2(.0068,.041);
 vec4 puff=cloudAt(cu);
 float cover=smoothstep(.085,.93,puff.a)*(1.-smoothstep(.69,.94,cu.y));
 float edge=1.-cloudAt(cu+vec2(.0008,.018)).a;
 vec3 shade=mix(vec3(.65,.79,.99),vec3(.64,.32,.49),dusk);
 vec3 lit=mix(vec3(1.,.98,.93),vec3(1.21,.88,.55),dusk);
 vec3 cc=mix(shade,lit,clamp(.23+.58*edge+.25*(1.-puff.a)+.64*(h-.39)+.53*warp.x,0.,1.));
 cc=mix(cc,vec3(.033,.05,.11)*(.5+puff.r),night);
 cc+=vec3(.22,.12,.07)*dusk*edge;cc+=tint*(1.-night)*.53*dusk*exp(-dist*4.);
 if(park>.5){
  // A second bank of cumulus below the high drifting cloudlets.
  vec2 lowUV=vec2(cu.x+.185+time*.00013,cu.y*1.07+.045);
  vec4 bank=cloudAt(lowUV);
  float body=smoothstep(.15,.97,bank.a)*(1.-smoothstep(.21,.49,lowUV.y));
  float silver=1.-cloudAt(lowUV+vec2(.003,.026)).a;
  float ray=pow(max(0.,dot(d,sun)),5.);
  float golden=dusk*(1.-night);
  vec3 cloudShadow=mix(vec3(.51,.67,.9),vec3(.72,.39,.52),golden);
  vec3 sunny=mix(vec3(1.,.992,.96),vec3(1.22,.86,.56),golden);
  vec3 cotton=mix(cloudShadow,sunny,clamp(.07+.51*bank.r+.55*silver+.55*(h-.34)+ray*.35,0.,1.));
  cotton=mix(cotton,vec3(.027,.038,.097)*(.62+bank.r),night);
  col=mix(col,cotton,body*smoothstep(.014,.114,y)*(.76-.64*night));
  col+=vec3(.46,.22,.088)*golden*vis*exp(-dist*6.)*(.27+.57*h);
  col+=vec3(.072,.08,.14)*night*exp(-lunar*6.);
  // A few diffraction stars in angular coordinates, anchored to the sky.
  vec2 starCell=d.xy*vec2(18.,16.);
  vec2 posCell=floor(starCell);
  vec2 glint=abs(fract(starCell)-.15-.7*vec2(hash(posCell),hash(posCell+9.)));
  float seed=hash(posCell+1.31);
  float core=exp(-length(glint)*49.);
  float rays=exp(-min(glint.x,glint.y)*186.-max(glint.x,glint.y)*11.);
  float sparkle=step(.876,seed)*(.6+.4*sin(1.8*time+713.*seed))*smoothstep(.05,.17,y);
  col+=sparkle*(.9*core+.81*rays)*vec3(1.,.82,.48)*(.84*dusk+.62*night);

  cc=mix(cc,cotton,.22);
 }
 col=mix(col,cc,cover*(.85-night*nightCover)*smoothstep(.005,.126,y));
 col=mix(col,lit,h*h*.23*(1.-night));
 col=mix(col,vec3(1.85,1.48,1.08),vis*(1.-smoothstep(.018,.0195,dist)));
 col=mix(col,mix(rim,midC,smoothstep(.015,.36,y))*(.46+.74*h),cloud*.94);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`
const sky = new T.Mesh(new T.SphereGeometry(485,48,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:env,vertexShader:`
varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:skyHeader+`void main(){
 vec3 d=normalize(pos-cameraPosition);float y=max(0.,d.y);
 vec3 moon=normalize(vec3(-.82,.191+.024*cos(time*.001),-.84));
 float dist=length(d-sun);
 vec3 col=mix(rim,midC,smoothstep(-.02,.22,y));
 col=mix(col,topC,smoothstep(.12,.41,y));
 if(park>.5){
  float glow=dusk*(1.-night)*(1.-cloud);
  vec3 pastel=mix(vec3(1.,.76,.48),vec3(.91,.478,.56),smoothstep(-.04,.142,y));
  pastel=mix(pastel,vec3(.195,.295,.608),smoothstep(.054,.241,y));
  col=mix(col,pastel,glow*.88);
 }
 vec2 uv=d.xz/(y+.085)*vec2(1.4,2.1)+vec2(.01*time,2.);
 float neb=fb(d.xy*12.+d.z*4.);
 float band=abs(d.x-.95*d.y-.86*d.z+.115*(neb-.5));
 float dens=exp(-band*11.)*(.26+neb*neb*2.);
 col+=vec3(.097,.104,.21)*dens*night*(1.+.71*park)*fb(d.xy*74.);
 vec2 starUV=d.xz/(y+1.)*360.;
 float id=hash(floor(starUV));
 float st=1.-smoothstep(.0,.1+.22*id,length(fract(starUV)-.5));
 col+=step(.954-dens*.077,id)*night*st*smoothstep(.004,.065,y)*(.62+.38*sin(time*1.8+id*3432.))*vec3(1.,.95,.85);
`+skyWeather}))
sky.renderOrder=-100;scene.add(sky)

const water=new Reflector(new T.PlaneGeometry(700,700),{textureWidth:900,textureHeight:610,multisample:0,shader:{
uniforms:{...Reflector.ReflectorShader.uniforms,time:{value:0},storm:{value:0},sunDir:{value:V()},power:{value:0}},
vertexShader:`uniform mat4 textureMatrix; varying vec4 ref; varying vec3 world;void main(){ref=textureMatrix*vec4(position,1.);world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
fragmentShader:common+lakeShadow+`
uniform float park,night,dusk,cloud,lodge,lanterns;uniform vec3 rim;
varying vec4 ref;varying vec3 world;
uniform sampler2D tDiffuse;uniform float time,storm,power;uniform vec3 sunDir;uniform vec3 color;
void main(){
vec2 uv=ref.xy/ref.w;
vec2 p=world.xz;
float D=length(world-cameraPosition);
vec2 v=normalize((world-cameraPosition).xz);
vec2 k=vec2(dot(v,p*vec2(1.08,.94)),dot(vec2(-v.y,v.x),p));
float f=n(p*vec2(.68,3.45)+vec2(time*.29,time*.64))-.5;
float g=n(p*vec2(.31,1.42)-time*.28)-.5;
float r=n(p*vec2(1.21,9.2)-time*.91)-.5;
float wave=(f+g*.68+r*.46);
float s=(1.+storm)*clamp(30./D,.23,1.5);
uv+=vec2((g-r)*.005,wave*.021)*s;
vec3 c=texture2D(tDiffuse,uv).rgb*.56+.22*(texture2D(tDiffuse,uv+vec2(0.,.003*s)).rgb+texture2D(tDiffuse,uv-vec2(0.,.003*s)).rgb);
float a=clamp(cameraPosition.y/D*1.7,.14,.71);
if(park>.5)a*=.83;
c=mix(c*vec3(.84,.91,.98),color*(.94+wave*.22),a);
vec3 eye=normalize(world-cameraPosition);
vec3 beam=reflect(eye,vec3(0.,1.,0.));
float hot=pow(max(0.,dot(beam,sunDir)),84.);
c+=vec3(1.,.65,.32)*hot*power*(.045+1.8*smoothstep(.21,.73,wave));
c+=smoothstep(.57,.91,wave)*(.13+c)*.71;
if(park>.5){
 float shade=pierShade(world,wave)*(.48+.52*smoothstep(.03,.34,cameraPosition.y/D));
 float under=1.-smoothstep(.0,2.1,length(max(abs(p)-vec2(10.8,4.4),vec2(0.))));
 c*=1.-shade*vec3(1.,.83,.61);
 // Broken shafts of reflected light between the lamp posts and the observer.
 vec2 sight=normalize(cameraPosition.xz-p);
 float pool=0.;
 if(p.y>3.)for(int i=0;i<4;i++){
  float lampX=(i==0?-10.95:(i==1?-5.85:(i==2?5.85:10.95)));
  vec2 delta=p-vec2(lampX,4.65);
  float along=dot(delta,sight),side=abs(dot(delta,vec2(sight.y,-sight.x))+.5*wave);
  pool+=exp(-side*2.43-abs(along)*.234)*smoothstep(-.2,1.,along);
 }
 c+=vec3(1.,.54,.21)*pool*(.046+.51*night+.148*dusk)*(.06+smoothstep(.24,.69,wave+.26*r));

 c*=1.-under*.42;
 if(lanterns>.5&&p.y>19.){
  float lightSum=0.;
  for(int i=0;i<6;i++){
   vec2 offset=p-vec2(i<3?1.43:3.57,37.2-6.16*mod(float(i),3.));
   float lateral=abs(dot(offset,vec2(-sight.y,sight.x))+.15*wave);
   lightSum+=exp(-lateral*6.-length(offset)*.72)*smoothstep(-.42,.35,dot(offset,sight));
  }
  lightSum+=exp(-.42*abs(p.x)-.25*abs(p.y-39.));
  c+=vec3(1.,.45,.13)*lightSum*(.18+night+.37*dusk)*(.17+smoothstep(.17,.57,wave+.3*g));
 }
 float stripe=pow(max(0.,dot(beam,sunDir)),140.);
 float moonlit=pow(max(0.,dot(beam,normalize(vec3(-.82,.205,-.84)))),110.);
 float glitter=smoothstep(.19,.73,wave+.34*n(k*vec2(14.,3.)+time*.55));
 c+=vec3(1.,.69,.29)*stripe*glitter*(.84+1.12*dusk)*power*(1.-shade);
 c+=vec3(.35,.51,.93)*moonlit*night*(1.-cloud)*(.04+.68*glitter);
 float fog=(1.-exp(-max(0.,D-34.)*(.008+.012*cloud)))*(.36+.23*cloud);
 c=mix(c,rim,fog);
}
if(storm>.015){
 vec2 grid=p*1.41;
 float t=fract(time*1.62+hash(floor(grid)));
 float dist=length(fract(grid)-.5);
 c+=vec3(.16,.194,.23)*storm*(1.-t)*(1.-smoothstep(.005,.044,abs(dist-t*.48)));
}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`}})
for(let name of ['park','night','dusk','cloud','rim','lodge','lanterns'])water.material.uniforms[name]=env[name]
water.rotation.x=-pi/2;scene.add(water)
let reflectedAt=-100
const drawReflection=water.onBeforeRender
water.onBeforeRender=function(...args){
 if(elapsed-reflectedAt<(quality===0?.15:quality===1?.064:.026)&&!pointers.size)return
 reflectedAt=elapsed;drawReflection.call(this,...args)
}
// Distant mountain belts and the pine silhouettes along the opposite shore.
const hills=[]
for(let j=0;j<4;j++){
 let mat=new T.MeshBasicMaterial({side:T.DoubleSide,fog:false,vertexColors:true}),vert=[],idx=[],N=1150,R=[292,215,146,92][j]
 let noise=Array.from({length:500},rand)
 function ripple(x,f){let i=Math.floor(x*f),t=x*f-i;return noise[i%f]*(1-t)+noise[(i+1)%f]*t}
 for(let i=0;i<=N;i++){
 let u=i/N,t=u*ta,dx=sin(t),dz=cos(t)
 let h=(.16*ripple(u,12)+.064*ripple(u,31)+.023*ripple(u,106)+.009*ripple(u,390))*(1-j*.22)+.04-j*.012
 h*=1-.79*exp(-10*((dx+.74)**2+(dz+.67)**2))
 let r=R*(1+.07*sin(t*9+j))
 vert.push(r*dx,-2,r*dz,r*dx,h*r,r*dz)
 if(i)idx.push(i*2-2,i*2-1,i*2,i*2-1,i*2,i*2+1)
 if(j===3){
 let w=.22+rand()*.68,hh=.8+rand()**2*3.7
 let x=r*dx,z=r*dz

 for(let m=0;m<3;m++){
 let b=h*r-.5+m*.26*hh,l=w*(1-m*.22)
 idx.push(N*2+2+9*i+m*3,N*2+3+9*i+m*3,N*2+4+9*i+m*3)
 ;(mat.userData.buf??=[]).push(x-dz*l,b,z+dx*l,x+dz*l,b,z-dx*l,x,b+.59*hh,z)
 }
 }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vert.concat(mat.userData.buf||[]),3));geo.setIndex(idx)
 const rock=[]
 const coords=geo.attributes.position
 for(let k=0;k<coords.count;k++){
 let h=coords.getY(k)/R
 let b=clamp(1.47-h*5.7,.56,1.48)
 rock.push(b,b*.99,b*1.028)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(rock,3))
 aerialLayer(mat,j,env,common)
 scene.add(new T.Mesh(geo,mat));hills.push(mat)
}
// Batch repeated shapes. Only the axle and suspended cabins change transforms.
const tiny=new T.IcosahedronGeometry(1,0),stone=new T.SphereGeometry(1,8,5)
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,9),rod=new T.CylinderGeometry(1,1,1,10),cone=new T.CylinderGeometry(.14,1,1,10)
const solid=new T.MeshPhongMaterial({shininess:13,specular:0x17101c}),bulbs=new T.MeshBasicMaterial()
function batch(parent){
 let map=new Map(),obj=new T.Object3D(),dots=[]
 const add=(geo,c,x,y,z,w,h,d,q,mat=solid)=>{
 if(!map.has(geo))map.set(geo,new Map())
 let arr=map.get(geo);if(!arr.has(mat))arr.set(mat,[])
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.quaternion.copy(q||new T.Quaternion());obj.updateMatrix()
 arr.get(mat).push([obj.matrix.clone(),C(c)])
 }
 const box=(c,x,y,z,w,h,d,mat)=>add(cube,c,x,y,z,w,h,d,null,mat)
 const orb=(c,x,y,z,w,h=w,d=w,mat)=>add(w<.14?tiny:w<.85?stone:ball,c,x,y,z,w,h,d,null,mat)
 const line=(c,a,b,r,mat)=>{let p=V(...a),q=V(...b),d=q.clone().sub(p),l=d.length();add(rod,c,...p.lerp(q,.5).toArray(),r,l,r,new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),mat)}
 const light=(x,y,z,r=.07)=>{add(tiny,0xffe9a6,x,y,z,r*1.16,r*1.16,r*1.16,null,bulbs);dots.push(x,y,z)}
 function done(){
 for(let [geo,arr] of map)for(let [mat,items] of arr){
 let m=new T.InstancedMesh(geo,mat,items.length)
 items.forEach(([tr,c],i)=>{m.setMatrixAt(i,tr);m.setColorAt(i,c)})
 parent.add(m)}
 if(dots.length){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(dots,3));parent.add(new T.Points(geo,glow))}
 }
 return {box,orb,line,light,add,done}
}
const glow=new T.ShaderMaterial({uniforms:{power:{value:1},scale:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:`uniform float scale;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(scale/-p.z,2.,90.);}`,fragmentShader:`uniform float power;void main(){float t=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.58,.21,power*pow(max(0.,1.-t),3.));}`})
let brass=0xbb7a55,ivory=0xffefcf,pink=0xf2a7b1,blue=0x789fb5,wood=0x9b6050,iron=0x62465c,gold=0xffc477
const hub=11.52
const base=group(scene),wheel=group(scene,0,hub,0),R=8
{
const {box,line,orb,light,add,done}=batch(base)
box(wood,0,1,0,23,.55,10)
for(let i=0;i<40;i++)box([0xd18c65,0xdca17a,0xd99a71][i%3],0,1.32,i*.25-4.88,23,.13,.238)
for(let i=-5;i<=5;i++)for(let s of [-1,1]){
 let x=i*2.22,z=s*4.82
 if(s===1&&i===0){box(wood,x,.36,z,.36,1.85,.36);continue}
 box(wood,x,.36,z,.36,2.2,.36)
 box(brass,x,1.96,z,.12,1.18,.12)
 orb(gold,x,2.57,z,.102)
 if(i<5){
 line(wood,[x,-.05,z],[x+2.22,.97,z],.088)
 line(wood,[x,.97,z],[x+2.22,-.05,z],.088)
 if(i===-1&&s===1||i===0&&s===1)continue
 for(let h of [1.57,2.42])box(brass,x+1.11,h,z,2.22,.074,.09)
 for(let k=1;k<8;k++)box(iron,x+k*.2775,1.99,z,.043,.84,.043)
 }}
for(let i=0;i<6;i++)box(0xc98966,0,1.24-i*.164,5.1+i*.39,4.25,.22,.46)
for(let s of [-1,1]){
 for(let z of [-1.55,1.55]){
 const foot=s*4.54
 box(blue,foot,1.62,z,1.22,.5,.82);box(ivory,foot,1.91,z,1.1,.16,.78)
 for(let a of [-1,1])line(blue,[foot+a*.44,1.9,z],[a*.29,hub,z],.142)
 for(let i=0;i<10;i++){
 let v=i*.1,x=foot*(1-v),w=.44-.15*v,y=1.9+(hub-1.9)*v
 for(let a of [-1,1])line(0xbad4d5,[x+a*w,y,z],[x-foot*.1-a*(w-.015),y+(hub-1.9)/10,z],.05)
 }
 }
 for(let x of [-10.95,-5.85,5.85,10.95]){
 let z=4.65*s
 line(iron,[x,1.37,z],[x,4.15,z],.077)
 add(cone,brass,x,1.84,z,.18,1,.18)
 box(gold,x,4.06,z,.45,.095,.45);box(0xffeba1,x,4.37,z,.32,.56,.32,bulbs)
 light(x,4.37,z,.19);add(cone,iron,x,4.82,z,.42,.38,.42);orb(gold,x,5.08,z,.08)
 }
 for(let m of [-1,1]){
 const cable=t=>[m*(5.85+t*5.1),3.97-3.17*t*(1-t),s*4.65]
 for(let i=0;i<12;i++){
 let p=cable(i/12),q=cable((i+1)/12)
 line(iron,p,q,.018);if(i)light(p[0],p[1]-.07,p[2],.078)}
 }
}
// ticket kiosk
box(0x9ad4c7,8.53,2.14,2.55,2.35,1.55,1.8)
box(0x463957,8.53,3.38,2.55,2.15,1.15,1.6)
for(let x of [7.45,9.61])for(let z of [1.72,3.38])box(ivory,x,3.37,z,.18,1.4,.18)
box(pink,8.53,4.03,2.55,2.82,.27,2.24)
add(new T.CylinderGeometry(.6,1,.77,4,1,false,pi/4),blue,8.53,4.55,2.55,2,1,1.56)
orb(gold,8.53,5,2.55,.17)
for(let i=-5;i<=5;i++)light(8.53+i*.25,4.05,3.7,.061)
box(gold,8.53,2.85,3.56,2.6,.1,.46)
line(iron,[0,hub,-2],[0,hub,2],.45)
done()
}
// Wood grain, contact shadows and the pools of light around the pier lamps.
const deck=paint(1536,768,(c,w,h)=>{
 c.scale(w/23,h/10);c.translate(11.5,5)
 function wash(x,z,r,s,col){
 c.save();c.translate(x,z);c.scale(r,s)
 let grad=c.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,col);grad.addColorStop(1,'transparent')
 c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore()
 }
 c.fillStyle='#643e36';c.fillRect(-11.5,-5,23,10)
 for(let i=0;i<40;i++){
 let y=i*.25-5
 for(let j=0;j<5;j++){
 let x=-16+(i*3%5)+j*5
 c.fillStyle=['#cf906e','#d89a75','#e2a97c','#e1a277'][Math.floor(rand()*4)]
 c.fillRect(x,y,4.985,.237)
 c.fillStyle='#ffe4a67a';c.fillRect(x,y,4.98,.018)
 for(let k=0;k<15;k++){
 c.fillStyle=k%2?'#fff2cc32':'#72424a3d'
 c.fillRect(x+rand()*3.8,y+rand()*.22,.4+1.1*rand(),.008)
 }
 for(let k=0;k<2;k++){
 c.fillStyle='#845445';c.beginPath();c.arc(x+.056,y+.063+.12*k,.017,0,ta);c.fill()
 }
 }
 }
 wash(0,0,9.7,3,'#481a36a6')
 wash(8.6,2.5,2.69,2,'#34162dda');wash(-8.45,2.16,2.62,2.32,'#56303abe')
 for(let s of [-1,1])for(let t of [-1,1]){
 wash(t*4.6,s*1.55,1.7,1,'#260e21df')
 for(let z of [5.84,10.92])wash(s*z,t*4.55,2.1,1.9,'#ffe698ef')
 }
 for(let i=-5;i<=5;i++)for(let s of [-1,1])wash(i*2.22,s*4.81,1.3,.6,'#3a0f244a')
})
deck.anisotropy=4
const woodFinish=new T.MeshPhongMaterial({map:deck,specular:0x2e1a14,shininess:17})
const surface=new T.Mesh(new T.PlaneGeometry(23,10),woodFinish)
surface.rotation.x=-pi/2;surface.position.y=1.392;scene.add(surface)
const shineMap=paint(128,128,(c)=>{
 const g=c.createRadialGradient(64,64,1,64,64,64)
 g.addColorStop(0,'#fff5cc');g.addColorStop(.35,'#ff9a4b8c');g.addColorStop(1,'#ff964c00')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const warmth=new T.MeshBasicMaterial({map:shineMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
const mats=new T.InstancedMesh(new T.PlaneGeometry(1,1),warmth,11)
let spotIndex=0
function pool(x,z,w,h){
 let m=new T.Object3D();m.position.set(x,1.405,z);m.rotation.x=-pi/2;m.scale.set(w,h,1);m.updateMatrix();mats.setMatrixAt(spotIndex++,m.matrix)
}
for(let x of [-10.24,-5.68,5.68,10.24])for(let z of [-4.02,4.02])pool(x,z,2.54,1.86)
pool(8.49,3.65,3.55,2.44);pool(0,3.66,4.48,2.64);pool(-8.25,2.1,2.5,1.82)
scene.add(mats)
const bounce=new T.DirectionalLight(0xffefdd,1.04)
bounce.position.set(-4,7,6);scene.add(bounce)
const archLights=new T.PointLight(0xffb766,16,11,1.6)
archLights.position.set(0,4,5);scene.add(archLights)
// Snow catches on upward surfaces and timber.
const frost={value:0}
for(let material of [solid,woodFinish]){
 material.onBeforeCompile=shader=>{
 shader.uniforms.frost=frost
 for(const name of ['park','dusk','night','cloud','sun','lodge'])shader.uniforms[name]=env[name]
 shader.vertexShader='varying vec3 lampPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  lampPos=mvPosition.xyz*mat3(viewMatrix)+cameraPosition;`)
 shader.fragmentShader='varying vec3 lampPos;uniform float lodge,park,dusk,night,cloud;uniform vec3 sun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  if(park>.5){
   vec3 N=normal*mat3(viewMatrix);
   vec3 E=normalize(cameraPosition-lampPos);
   float edge=pow(1.-abs(clamp(dot(E,N),-1.,1.)),3.);
   float backlight=max(0.,dot(sun,-E));
   vec3 rimColor=mix(vec3(.42,.51,.69),vec3(1.,.6,.39),dusk);
   outgoingLight+=rimColor*edge*(.056+.29*backlight)*(1.-cloud*.8)*(1.-.59*night);
   // Soft light leaking from the rim, including onto the suspended carriages.
   float wheelR=length(lampPos.xy-vec2(0.,11.52));
   float dial=abs(wheelR-8.);
   vec3 p=abs(lampPos);
   if(p.z<2.64){
    float rimLight=(1.-smoothstep(.02,1.4,dial))*(1.-smoothstep(1.,2.64,p.z));
    float spokeLight=1.-smoothstep(.4,4.6,wheelR);
    outgoingLight+=vec3(1.,.51,.24)*(rimLight+.63*spokeLight)*(.17*dusk+.29*night)*(.32+diffuseColor.rgb);
   }
   float dx=min(abs(p.x-10.95),abs(p.x-5.85));
   vec3 diff=vec3(dx,p.y-4.37,p.z-4.65);
   float gleam=1./(1.+dot(diff,diff)*1.74);
   if(p.z>8.7&&p.z<41.&&lodge<.5){
    vec3 post=vec3(p.x-2.075,p.y-1.82,mod(p.z-8.86,6.4)-3.2);
    gleam+=.63/(1.+dot(post,post)*4.);
   }
   vec3 kiosk=lampPos-vec3(8.53,3.28,3.51);
   gleam+=.54/(1.+dot(kiosk,kiosk));
   outgoingLight+=vec3(1.,.45,.14)*gleam*(.89*night+.31*dusk)*(.43+diffuseColor.rgb);
  }
  #include <opaque_fragment>`)
 shader.vertexShader='varying float frostUp;\n'+shader.vertexShader.replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
 frostUp=dot(normalize(transformedNormal),viewMatrix[1].xyz);`)
 shader.fragmentShader='uniform float frost;varying float frostUp;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.91,.935,1.),smoothstep(.51,.94,frostUp)*frost);`)
 }
}


const newSpoke=new T.CylinderGeometry(.067,.289,3.04,8)
const starPath=new T.Shape()
for(let i=0;i<10;i++){let a=ta*i/10,r=i%2?.487:1;starPath[i?'lineTo':'moveTo'](r*sin(a),r*cos(a))}
const star=new T.ExtrudeGeometry(starPath,{depth:.2,bevelSegments:1,bevelThickness:.055,bevelSize:.048})
{
 const {box,line,orb,light,add,done}=batch(wheel)
 const xy=(a,r,z)=>[cos(a)*r,sin(a)*r,z]
 for(let s of [-1,1]){
 let z=s*.875
 for(let [r,w,col] of [[R,.131,pink],[7.84,.041,ivory],[6.24,.08,pink],[3.88,.055,brass],[1.04,.15,pink]]){
 add(new T.TorusGeometry(r,w,6,112),col,0,0,z,1,1,1)}
 for(let i=0;i<16;i++){
 let a=i*ta/16
 line(brass,[0,0,z],xy(a,8,z),.039)
 add(newSpoke,pink,...xy(a,2.36,z),1,1,1,new T.Quaternion().setFromAxisAngle(V(0,0,1),a-pi/2))
 for(let k of [-1,1])line(brass,xy(a,3.88,z),xy(a+k*pi/16,6.25,z),.024)
 if(s>0)add(star,0xffdd86,...xy(a+pi/16,5.32,z+s*.065),.29,.29,.29,null,bulbs)
 if(s>0){
 line(brass,xy(a,8,-1.03),xy(a,8,1.03),.08)
 line(gold,xy(a+pi/16,5.32,z),xy(a+pi/16,6.25,z),.032)
 for(let k of [-1,1])line(gold,xy(a+pi/16,5.32,z),xy(a+pi/16+k*pi/16,6.25,z),.018)
 }
 for(let j=0;j<10;j++)light(...xy(a+j*ta/160,8,z+s*.133),.066)
 if(s>0)for(let j=0;j<5;j++)light(...xy(a,1.48+j*.51,z+s*(.236-.034*j)),.073)
 }
 orb(brass,0,0,s*1.94,1.22,1.22,.22)
 orb(pink,0,0,s*2.045,1.08,1.08,.235)
 for(let j=0;j<10;j++){
 const a=j*ta/10
 add(newSpoke,0xffde89,...xy(a,.584,s*2.295),.73,.178,.52,new T.Quaternion().setFromAxisAngle(V(0,0,1),a-pi/2),bulbs)
 }
 orb(gold,0,0,s*2.32,.44,.44,.123,bulbs)
 light(0,0,s*2.453,.21)
 for(let i=0;i<30;i++)light(...xy(i*ta/30,1.085,s*2.16),.056)
 }
 done()
}
// The sixteen cabins share a single set of geometry buffers.
const pods=[],podParts=[],lantern=new T.IcosahedronGeometry(1,0)
const podShell=new T.LatheGeometry([[.46,-1.91],[.58,-1.86],[.735,-1.58],[.765,-1.3],[.765,-1.27]].map(p=>new T.Vector2(...p)),16)
const dome=new T.LatheGeometry([[.81,-.36],[.8,-.305],[.62,-.175],[.18,-.095],[.12,-.042]].map(p=>new T.Vector2(...p)),16)
const trim=new T.TorusGeometry(1,.043,5,20),horizontal=new T.Quaternion().setFromAxisAngle(V(1,0,0),pi/2)
const opal=new T.MeshPhongMaterial({emissive:0x131c29,color:0x97bed4,transparent:true,opacity:.49,shininess:55,depthWrite:false})
// Catch the sky along curved glass and warm the lower panes from inside.
opal.onBeforeCompile=shader=>{
 for(const k of ['park','night','dusk','cloud','midC','rim'])shader.uniforms[k]=env[k]
 shader.fragmentShader='uniform float park,night,dusk,cloud;uniform vec3 midC,rim;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  if(park>.5){
   vec3 eye=normalize(vViewPosition);
   float edge=pow(1.-abs(dot(eye,normal)),2.);
   vec3 direction=reflect(-eye,normal)*mat3(viewMatrix);
   float h=smoothstep(-.12,.57,direction.y);
   vec3 reflection=mix(rim,midC,h)*(.46+.53*h);
   outgoingLight=mix(outgoingLight,reflection,.31+.55*edge);
   outgoingLight+=vec3(1.,.63,.26)*(.08*dusk+.39*night)*(1.-h);
   outgoingLight+=vec3(.37,.59,.86)*edge*(1.-.67*night);
   diffuseColor.a=.64+.24*edge;
  }
  #include <opaque_fragment>`)
}
const cabinSet=group(scene)
{
 const {line,orb,light,add,done}=batch(cabinSet)
 const makeRing=(r,h,c)=>add(trim,c,0,h,0,r,r,r,horizontal)
 const colors=[0xffa7b1,0x93f3e2,0xffe098,0xe3baff]
 const enamel=new T.MeshPhongMaterial({specular:0xfab090,shininess:39,emissive:0x321520})
 for(let i=0;i<16;i++){
 const col=colors[i%4]
 pods.push(new T.Object3D())
 add(podShell,col,0,0,0,1,1,1,null,enamel)
 add(dome,col,0,0,0,1,1,1,null,enamel)
 makeRing(.79,-.34,gold);makeRing(.76,-1.28,gold);makeRing(.54,-1.86,brass)
 orb(col,0,-1.88,0,.56,.082,.56)
 orb(0xffffff,0,-.83,0,.756,.734,.756,opal)
 line(brass,[0,0,0],[0,-.21,0],.108)
 for(let k=0;k<8;k++){
 let a=(k+.5)*ta/8,x=sin(a),z=cos(a)
 let p=(h,r)=>[x*r,h,z*r]
 line(gold,p(-.127,.24),p(-.329,.777),.016)
 line(ivory,p(-1.29,.744),p(-.95,.79),.037)
 line(ivory,p(-.95,.79),p(-.51,.718),.037)
 line(ivory,p(-.51,.718),p(-.35,.59),.037)
 line(gold,p(-1.78,.62),p(-1.28,.752),.021)
 add(lantern,0xffeb9d,...p(-.34,.8),.06,.075,.06,null,bulbs)
 }
 for(let s of [-1,1])add(star,0xffea9f,0,-1.526,s*.757,.166,.166,.084,null,bulbs)
 }
 done()
 for(const mesh of cabinSet.children){
 const originals=mesh.instanceMatrix.array.slice()
 mesh.frustumCulled=false
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 podParts.push({mesh,originals,stride:mesh.count/16})
 }
}
function movePods(){
 const local=new T.Matrix4()
 for(let i=0;i<16;i++){
 let p=pods[i],t=spin+i*ta/16
 p.position.set(R*cos(t),hub+R*sin(t),0)
 p.rotation.z=.012*sin(elapsed*1.22+i)+.006*cos(2.2*elapsed+i)
 p.updateMatrix()
 for(const {mesh,originals,stride} of podParts){
 for(let j=i*stride;j<(i+1)*stride;j++){
 local.fromArray(originals,16*j).premultiply(p.matrix)
 mesh.setMatrixAt(j,local)
 }
 if(i===15)mesh.instanceMatrix.needsUpdate=true
 }
 }
}
// A straight run of timber planks from the steps to the viewing point.
const approach=group(scene), landscapeSeed=seed
{
 const {line,orb,box,add,light,done}=batch(approach)
 const boards=woodFinish.clone();boards.map=timber(paint);boards.onBeforeCompile=woodFinish.onBeforeCompile
 const pole=boards.clone();pole.map=boards.map.clone();pole.map.center.set(.5,.5);pole.map.rotation=pi/2;pole.onBeforeCompile=boards.onBeforeCompile
 const patina=new T.MeshPhongMaterial({shininess:44,specular:0xffc78d})
 const ring=new T.TorusGeometry(.12,.016,6,16)
 const {bloom,sprig}=bouquet({add,orb})
 const reflections=new T.Mesh(new T.PlaneGeometry(4.24,32),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(128,1024,(c,w,h)=>{
  for(let i=0;i<11;i++)for(let x of [0,w]){
   let y=i*h/10
   if(i%2){
    const a=c.createRadialGradient(x,y,0,x,y,59)
    a.addColorStop(0,'#ffc65dab');a.addColorStop(1,'#fec37300')
    c.fillStyle=a;c.fillRect(0,y-60,w,120)
   }
   const b=c.createRadialGradient(x,y,0,x,y,29)
   b.addColorStop(0,'#271227e6');b.addColorStop(1,'#4f243400')
   c.fillStyle=b;c.fillRect(0,y-30,w,60)
  }
 })}))
 reflections.rotation.x=-pi/2;reflections.position.set(0,.507,24.86);approach.add(reflections)
 const planks=[0xc88b65,0xca8966,0xd9a379,0xd49872,0xdca47c,0xd29972]
 const z0=8.86
 box(0x583c40,0,.318,24.86,4.23,.19,32)
 for(let i=0;i<100;i++){
  const z=z0+.16+i*.32
  box(planks[(i*7+Math.floor(i/4))%6],0,.451,z,4.3,.102,.312,boards)
  for(const side of [-1,1])box(iron,side*1.87,.504,z,.038,.008,.038)
 }
 for(const side of [-1,1]){
  const x=side*2.075
  for(let i=0;i<=10;i++){
   const z=z0+3.2*i
   box(wood,x,.785,z,.205,1.63,.205,pole)
   box(brass,x,1.51,z,.227,.068,.227)
   box(iron,x,1.62,z,.25,.06,.25)
   if(i%2===1){
    box(0xffdf94,x,1.821,z,.21,.36,.21,bulbs)
    for(let a of [-1,1])for(let b of [-1,1])line(iron,[x+a*.107,1.63,z+b*.107],[x+a*.126,2,z+b*.126],.012)
    add(cone,iron,x,2.097,z,.222,.201,.222)
    orb(gold,x,2.209,z,.037);light(x,1.832,z,.105)
   }else orb(gold,x,1.721,z,.076)
   for(let y of [.62,1.29,1.46])box(brass,x,y,z,.222,.035,.222,patina)
   if(i%2)add(ring,gold,x,1.67,z,1.29,1.29,1.29,horizontal,patina)
   if(i===10)continue
   if(i%2===0){
    const X=x+.126*side
    box(wood,X,1.275,z+1.6,.34,.22,1.87,pole)
    for(let y of [1.19,1.375])box(gold,X,y,z+1.6,.365,.025,1.92)
    for(let j=0;j<24;j++){
     let Z=z+.78+j*.072,Y=1.44+.086*cos(3.8*j)
     sprig(j%2?0x487b55:0x8cac55,X,1.35,Z,.17,.29,j*2.4,.95)
     if(j%2)bloom([0xff8c9e,0xffcf79,0xfff4da][j%3],X,Y+.096,Z,.104,j*2.4,1.07,5)
    }
   }
   box(wood,x,1.384,z+1.6,.137,.099,3.2,pole)
   box(gold,x,1.427,z+1.6,.138,.018,3.2)
   const sag=u=>[x-.03*side,1.25-.89*u*(1-u),z+3.2*u]
   for(let k=0;k<10;k++){
    line(iron,sag(k/10),sag((k+1)/10),.014)
    if(k%2===1){const [px,py,pz]=sag(k/10);light(px,py-.038,pz,.046)}
   }
  }
 }
 done()
}

seed=landscapeSeed
// Sculpted front gate, wood and enamel signage
const signMap=paint(1024,320,(c,w,h)=>{
 c.translate(w/2,0)
 function plaque(stroke,fill,size){
 c.beginPath();c.moveTo(-481,124);c.quadraticCurveTo(0,-77,481,124)
 c.lineTo(481,264);c.quadraticCurveTo(0,104,-481,264);c.closePath()
 c.fillStyle=fill;c.fill();c.lineWidth=size;c.strokeStyle=stroke;c.stroke()
 }
 plaque('#7c413b','#ffdea0',37);plaque('#e69c64','#fff1cc',15)
 c.font='bold 97px Georgia,serif';c.fillStyle='#683944';c.textAlign='center'
 ;[...'DRIFT WHEEL'].forEach((k,i)=>{let x=(i-5)*79;c.save();c.translate(x,138+.000386*x*x);c.rotate(Math.atan(.00077*x));c.fillText(k,0,0);c.restore()})
})
let sign=new T.Mesh(new T.PlaneGeometry(5.1,1.594),new T.MeshBasicMaterial({map:signMap,alphaTest:.42}))
sign.position.set(0,4.43,4.21);base.add(sign)
{
 const {box,line,orb,light,add,done}=batch(base)
 const finial=(x,y,z)=>{orb(gold,x,y,z,.127,.21,.127);orb(ivory,x,y-.174,z,.163,.04,.163)}
 for(let s of [-1,1]){
 let x=s*2.38
 line(brass,[x,1.39,4.1],[x,4.53,4.1],.091)
 for(let y of [1.56,1.88,3.89,4.53])line(gold,[x,y-.048,4.1],[x,y+.048,4.1],.14)
 finial(x,4.8,4.1)
 for(let j=0;j<11;j++){
 let a=j/11,b=(j+1)/11
 line(brass,[x*a,4.96-.435*a*a,4.11],[x*b,4.96-.435*b*b,4.11],.068)
 if(j%2===1)light(x*a,5.005-.435*a*a,4.147,.052)
 }
 for(let z of [-4.75,4.75]){
 for(let i=0;i<4;i++){
 let z0=-4.82+i*2.41
 if(z>0){
 for(let h of [1.57,2.42])box(brass,11.1*s,h,z0+1.205,.105,.09,2.41)
 for(let k=1;k<=8;k++)box(wood,11.1*s,1.98,z0+k*.301,.056,.87,.056)
 box(wood,11.1*s,1.98,z0,.137,1.22,.137)
 }
 }
 for(let x0 of [5.85,10.95])for(let a of [-1,1])for(let b of [-1,1])line(iron,[s*x0+a*.17,4.07,z/4.75*4.65+b*.17],[s*x0+a*.224,4.65,z/4.75*4.65+b*.224],.023)
 }
 for(let i=0;i<7;i++){
 const z=5+i*.39,y=1.35-i*.164
 box(0xf7c58b,0,y,z+.28,4.26,.033,.07)
 if(i%2===0)box(wood,s*2.17,y+.39,z,.115,.96,.115)
 }
 line(brass,[s*2.17,2.26,5],[s*2.17,1.27,7.34],.067)
 for(let i=0;i<4;i++)box(wood,s*2.13,.2,7.45+i*.34,.18,.83,.18)
 box(0xd19872,0,.37,8.1,4.35,.21,1.6)
 for(let i=0;i<9;i++)box(0xf3ba82,0,.485,7.39+i*.17,4.26,.025,.146)
 }
 add(star,gold,0,5.17,4.2,.268,.268,.2,null,bulbs)
 // Window boxes planted along the front rails.
 for(const x of [-8.85,-3.96,3.96,8.85]){
 box(0x864c43,x,1.86,5,1.83,.32,.374)
 box(0xffcc91,x,2.012,5,1.91,.052,.393)
 for(let i=0;i<19;i++){
 const px=x+.085*(i-9),py=2.073+.087*sin(i*2.35)
 add(tiny,i%2?0x559574:0x8dbc7c,px,py,5,.142,.14,.17)
 add(tiny,[0xff839c,0xffcd7b,0xffedc4,0xe87d97][i%4],px,py+.083,5+.1*sin(i*4.2),.092,.094,.099)
 }
 }
 // kiosk valance, ticket window, corner pilasters and hanging pennants
 for(let i=-5;i<=5;i++){
 let x=8.53+i*.246,c=i%2?ivory:pink
 box(c,x,3.95,3.68,.244,.23,.18);orb(c,x,3.835,3.68,.122,.088,.092)
 }
 box(0xffc38d,8.53,3.39,3.354,1.92,.86,.05,bulbs)
 for(let j=0;j<5;j++)box(wood,7.57+j*.48,3.39,3.405,.043,.86,.064)
 for(let y of [1.53,1.68,2.61,2.76,4.22])box(gold,8.53,y,2.57,2.45,.059,1.92)
 for(let s of [-1,1]){
 box(s<0?pink:0x91d5d2,s*10.52,3.3,4.64,.69,1.13,.05)
 add(star,ivory,s*10.52,3.38,4.68,.19,.19,.05)
 }
 // terrace parasol, table and benches
 line(brass,[-8.2,1.4,2.21],[-8.2,4.22,2.21],.05)
 const canopy=new T.CylinderGeometry(.06,1,.51,3,1,true,0,ta/12)
 for(let i=0;i<12;i++){
 let t=i*ta/12
 add(canopy,i%2?0xfe9785:ivory,-8.2,4,2.21,1.54,1,1.54,new T.Quaternion().setFromAxisAngle(V(0,1,0),t))
 orb(i%2?0xfe9785:ivory,-8.2+1.36*sin(t+pi/12),3.738,2.21+1.36*cos(t+pi/12),.436,.147,.426)
 }
 finial(-8.2,4.46,2.21);orb(wood,-8.2,2.32,2.21,.84,.082,.84)
 for(let x of [-9.39,-7.01]){
 box(wood,x,1.87,2.2,.51,.14,1.62)
 for(let z of [1.54,2.82])box(brass,x,1.64,z,.32,.46,.13)
 }
 done()
}

// Spruce branches are painted once and placed as upright camera-facing cards.
const forestMat=new T.MeshBasicMaterial({side:T.DoubleSide,alphaTest:.43,vertexColors:false,map:paint(512,1024,spruce)})
const woodland=[],treeDummy=new T.Object3D(),pinePlane=new T.PlaneGeometry(1,1)
pinePlane.translate(0,.5,0)
const lowRock=new T.IcosahedronGeometry(1,0)
// Crossed tree crowns replace overlapping solid ellipsoids on the far islands.
const crownMap=paint(320,320,(c,w,h)=>{
 const rnd=random(642)
 for(let i=0;i<48;i++){
  const r=93*Math.sqrt(rnd()),x=160+cos(i*2.4)*r,y=167+sin(i*2.4)*r
  const light=.64+.27*rnd()-.27*y/h
  for(let k=0;k<96;k++){
   let a=k*2.4,l=52*rnd(),u=x+l*cos(a),v=y+l*sin(a)
   let b=clamp(light+.17*rnd()-.22*sin(a))
   c.fillStyle='hsl(40,16%,'+b*100+'%)'
   c.beginPath();c.arc(u,v,3+11*rnd(),0,ta);c.fill()
  }
 }
})
const crown=new T.MeshLambertMaterial({map:crownMap,side:T.DoubleSide,alphaTest:.39})
const crowns=new T.PlaneGeometry()

{
 const {box,line,orb,light,add,done}=batch(base)
 for(let [x,z,r] of [[-42,4,20],[31,-21,20],[-8,-55,24],[58,27,26],[-34,63,18],[7,77,19]]){
 orb(0x645465,x,-.64,z,r,2.15,r*.59)
 orb(0x628768,x,-.18,z,r*.96,2.12,r*.57)
 for(let m=0;m<78;m++){
 let a=m*ta/78,w=.33+rand()*.97
 let px=x+cos(a)*r*.929,pz=z+sin(a)*r*.55
 add(lowRock,[0x79647c,0x877885,0x938686][m%3],px,.08,pz,w,w*rand()*.64,w*.85)
 if(m%2===0)for(let k=0;k<2;k++)add(crowns,[0x8baf6b,0xff9fa9,0xa4c484,0x699d80][m/2%4],x+cos(a)*r*.81,1.05,z+sin(a)*r*.46,w*3.6,w*2.33,1,new T.Quaternion().setFromAxisAngle(V(0,1,0),m+k*pi/2),crown)
 }
 for(let j=0;j<116;j++){
 let a=rand()*ta,d=Math.sqrt(rand())*.908,X=x+r*cos(a)*d,Z=z+r*.56*sin(a)*d,h=1.75+rand()**1.8*7.02,Y=1.65-d*d*1.3
 if(x===31&&X<28&&Z>-22)continue
 if(j%7===0){h*=.79;
 line(wood,[X,Y-.8,Z],[X,Y+h*.6,Z],h*.027)
 for(let k=0;k<3;k++){
 let cf=C([0xffb68b,0xff9fae,0xc896bb,0xbec975,0x83c081][j%5])
 add(crowns,cf,X,Y+h*.622,Z,h*.83,h*1.06,1,new T.Quaternion().setFromAxisAngle(V(0,1,0),j+k*pi/3),crown)
 }
 }else woodland.push([X,Y-.29,Z,h,h*(.36+rand()*.24),C([0x88cbbb,0x6ea4bd,0xb3d9ac,0x7d96bc,0xccddb7][j%5])])
 }}
 const trees=new T.InstancedMesh(pinePlane,forestMat,woodland.length)
 woodland.forEach(([x,y,z,h,w,c],i)=>{
 treeDummy.position.set(x,y,z);treeDummy.rotation.y=Math.atan2(-x,17-z)
 treeDummy.scale.set(w,h,1);treeDummy.updateMatrix();trees.setMatrixAt(i,treeDummy.matrix);trees.setColorAt(i,c)
 })
 base.add(trees)


 box(wood,23,2.66,-16,6,3.3,4.5)
 for(let s of [-1,1]){
 add(cube,0x50405a,23+s*1.62,5,-16,4.27,.4,5.5,new T.Quaternion().setFromAxisAngle(V(0,0,1),-s*.61))
 {
 box(0xffb755,23+s*1.52,2.96,-13.72,1.26,1.37,.1,bulbs)
 box(wood,23+s*1.52,2.96,-13.63,.075,1.37,.1)
 box(0xffbe77,19.96,2.96,-16+s*1.02,.1,1.37,1.35,bulbs)
 }}
 box(wood,23,4.77,-16,3.4,1.47,4.5);box(gold,23,4.9,-13.7,.82,.84,.12,bulbs)
 done()
}
// A flowering bough beside the lakeside lookout, outside the walking pier.
const cherry=group(scene,12.31,11.94,32.18)
cherry.rotation.y=.5
{
 const b=batch(cherry),{bloom,sprig}=bouquet(b),rnd=random(51)
 const branch=(start,end,r)=>{
  const p=V(...start),e=V(...end)
  const path=u=>p.clone().lerp(e,u).add(V(.047*sin(u*11),.066*sin(u*8),.04*sin(u*7)))
  for(let i=0;i<11;i++){
   const q=path(i/11),a=i*2.4
   b.line(0x633a49,q.toArray(),path((i+1)/11).toArray(),r*(1-i*.086))
   const v=q.clone().add(V(.19*cos(a),.16+.22*rnd(),.23*sin(a)))
   b.line(0x7b4646,q.toArray(),v.toArray(),.015)
   for(let j=0;j<4;j++){
    const t=j*2.4+a
    sprig(j%2?0x8ea355:0x588052,...q.toArray(),.16,.34,t,1.1)
    bloom([0xffafbf,0xffdee2,0xff8495,0xffbeaa][j],v.x+.13*cos(t),v.y+.1*rnd(),v.z+.13*sin(t),.076+.078*rnd(),t,1.26,5)
   }
  }
  return i=>path(i/11).toArray()
 }
 b.line(wood,[-7,-12,0],[-6,-2,0],.32)
 const joint=branch([-6,-2,0],[-2.61,-3.36,.25],.066)
 branch(joint(3),[-4.26,-1.04,0],.06)
 branch(joint(6),[-3.47,-2.27,.39],.045)
 branch(joint(0),[-5.51,.05,-.3],.061)
 b.done()
}
const town=group(scene)
const cityTime=waterfront({scene:town,group,batch,env,V,forestMat,pinePlane})
const particles=(count,material,lines=false)=>{
 let geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(count*3),3)
 geo.setAttribute('position',p)
 let m=lines?new T.LineSegments(geo,material):new T.Points(geo,material)
 m.frustumCulled=false;scene.add(m);return {m,p}
}
const disc=document.createElement('canvas');disc.width=disc.height=32
const ctx=disc.getContext('2d');ctx.beginPath();ctx.arc(16,16,14,0,ta);ctx.fillStyle='#fff';ctx.fill()
let snow=particles(1850,new T.PointsMaterial({size:.071,map:new T.CanvasTexture(disc),color:0xffffff,transparent:true,depthWrite:false}))
let rain=particles(2700,new T.LineBasicMaterial({color:0xbadeff,transparent:true,depthWrite:false}),true)
const drops=Array.from({length:1850},()=>[rand()*42-21,rand()*28,rand()*42-21,.6+.7*rand()])
let sparks=particles(4200,new T.PointsMaterial({vertexColors:true,size:.121,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
let colors=new T.BufferAttribute(new Float32Array(4200*3),3)
sparks.m.geometry.setAttribute('color',colors)
let bursts=[],next=3.3,elapsed=0
function burst(){
 let f=camera.getWorldDirection(V());f.y=0;f.normalize()
 let q=V(-f.z,0,f.x)
 let center=camera.position.clone().addScaledVector(f,68).addScaledVector(q,(Math.random()*.35-.79)*(angle===1?min(57,62*camera.aspect):min(32,25*camera.aspect)));center.y+=angle===1?29:angle===2?4:6+5*Math.random()
 if(angle>=19){
  center=camera.position.clone().addScaledVector(f,61).addScaledVector(q,(Math.random()-.5)*Math.min(54,38*camera.aspect))
  center.y+=angle===22?-9:9+Math.random()*7
 }
 else if(angle===4)center=cabin.world(14,13,-49)
 else if(angle>=3)center.y+=angle===6?13:9
 let col=C([0xffbc5b,0xff86bb,0x76e5ff,0xffdf9f][Math.floor(Math.random()*4)])
 let dots=Array.from({length:93},()=>V().randomDirection().multiplyScalar(6.1+Math.random()*3.1))
 bursts.push({center,col,dots,start:elapsed});if(bursts.length>3)bursts.shift()
}
function effects(t,wet,ice){
 for(let [o,amount,b] of [[rain,wet,true],[snow,ice,false]]){
 o.m.visible=amount>.01;if(!o.m.visible)continue
 o.m.material.opacity=amount*(b?.41:.89)
 for(let i=0;i<(b?1350:1850);i++){
 let [x,y,z,v]=drops[i],h=(y-t*v*(b?13:1.25))%28
 h=(h+28)%28;x+=camera.position.x+(b?h*.16:sin(t*v+i));z+=camera.position.z
 let yy=h+max(0,camera.position.y-14)
 if(angle>=19&&angle<22&&Math.abs(x)<2&&Math.abs(z)<2)yy=-8
 if(angle>=3&&angle<11&&(angle>=7?summit:cabin).sheltered(x,yy,z))yy=-6
 if(b){o.p.setXYZ(i*2,x,yy,z);o.p.setXYZ(i*2+1,x+.072,yy+.46,z)}else o.p.setXYZ(i,x,yy,z)
 }
 o.p.needsUpdate=true
 }
 let index=0
 bursts=bursts.filter(b=>t-b.start<2.7)
 for(let {center:c,col,dots,start} of bursts){
 for(let v of dots)for(let i=0;i<15;i++){
 let a=max(0,t-start-i*.022),r=1-exp(-a*1.35),k=(1-i/15)**1.3*(1-a/2.7)**1.32*1.86
 sparks.p.setXYZ(index,c.x+r*v.x,c.y+r*v.y-1.34*a*a,c.z+v.z*r)
 colors.setXYZ(index++,k*col.r,k*col.g,k*col.b)
 }}
 sparks.m.geometry.setDrawRange(0,index);sparks.p.needsUpdate=colors.needsUpdate=true
}
// Close-up carriage interior. Only the passenger camera sees this layer.
const interior=group(scene)
{
 const {line,orb,add,box,done}=batch(interior)
 const ring=new T.TorusGeometry(1,.023,7,64)
 const post=(a,y,r)=>[sin(a)*r,y,cos(a)*r]
 for(let [r,y,c] of [[.876,-.42,brass],[.884,-.365,gold],[.91,.49,gold],[.886,.511,brass],[.82,-.29,brass],[.819,-.279,ivory]]){
 add(ring,c,0,y,0,r,r,r,horizontal)
 }
 const skirt=new T.CylinderGeometry(.886,.745,.55,40,1,true)
 add(skirt,0x803e50,0,-.657,0,1,1,1,null,new T.MeshStandardMaterial({side:T.DoubleSide}))
 add(skirt,0xf5b993,0,.76,0,1,1,1,null,new T.MeshStandardMaterial({side:T.DoubleSide}))
 for(let s of [-1,1]){
 for(let t of [1,-1]){
 let a=t>0?.726:2.35
 for(let u of [-1,1]){
 let k=s*a+.051*u
 line(brass,post(k,-.38,.87),post(k,.5,.896),.019)
 }
 line(0xfdd094,post(s*a,-.38,.871),post(s*a,.51,.896),.044)
 for(let y of [-.338,.401])orb(brass,...post(s*a,y,.875),.077,.029,.077)
 }
 box(0x764451,.73*s,-.344,0,.066,.53,.97)
 box(0xb95568,.613*s,-.49,0,.32,.11,.98)
 }
 done()
 interior.traverse(o=>o.layers.set(1))
 camera.layers.enable(1)
}
const dropsGlass=new T.Mesh(new T.CylinderGeometry(.926,.926,.975,48,1,true),new T.ShaderMaterial({
 uniforms:{wet:{value:0},t:{value:0}},transparent:true,side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:common+`varying vec2 tex;uniform float wet,t;
 void main(){
 vec2 q=tex*vec2(86.,14.);
 float id=hash(vec2(floor(q.x),8.));
 q.y+=t*(.09+id*id*1.7);q.x+=sin(q.y*.83+id*66.)*.075;
 float j=hash(floor(q));vec2 f=fract(q)-.5;f.x+=.43*(j-.5);f.y+=.39*(hash(floor(q)+5.)-.5);
 f.y*=.54+.45*j;
 float h=length(f),s=(.014+.078*j);
 float bead=(1.-smoothstep(s-.012,s+.013,h))*step(.49,j);
 vec3 c=mix(vec3(.18,.26,.41),vec3(.96,.99,1.),smoothstep(-s*.23,s*.55,f.y));
 float shine=pow(max(0.,cos(tex.x*31.+tex.y*3.)),28.);
 gl_FragColor=vec4(mix(vec3(.82,.85,1.),c,bead),.018+shine*.027+bead*.45*wet);
 }`}))
interior.add(dropsGlass);dropsGlass.layers.set(1)
const balloonTex=paint(128,192,(c,w,h)=>{
 let g=c.createRadialGradient(64,99,8,64,99,64)
 g.addColorStop(0,'#ffe795');g.addColorStop(.36,'#ff9a2d63');g.addColorStop(1,'#ff660000')
 c.fillStyle=g;c.fillRect(0,26,w,138)
 let paper=c.createLinearGradient(42,78,85,113)
 for(let [u,col] of [[0,'#ed7845'],[.47,'#ffbc63'],[.74,'#fff197'],[1,'#eb732f']])paper.addColorStop(u,col)
 c.fillStyle=paper;c.beginPath();c.moveTo(48,110);c.lineTo(43,76);c.quadraticCurveTo(64,61,85,76);c.lineTo(80,110);c.closePath();c.fill()
 c.fillStyle='#fff6b3';c.beginPath();c.ellipse(64,109,16,5,0,0,ta);c.fill()
})
const floating=new T.SpriteMaterial({map:balloonTex,depthWrite:false,transparent:true,fog:false})
const skyLights=Array.from({length:26},(_,i)=>{
 let a=i*ta/26+.028*sin(i*53),sprite=new T.Sprite(floating)
 let size=1.6+rand()*1.09
 sprite.scale.set(size,1.5*size,1);scene.add(sprite)
 return {a,sprite,start:rand()*25}
})
const starFlies=particles(84,new T.PointsMaterial({map:shineMap,color:0xffff8f,transparent:true,depthWrite:false,blending:T.AdditiveBlending,size:.34}))
function atmosphere(){
 const v=env.night.value,d=env.dusk.value
 floating.opacity=clamp(v+d)*(1-cloud)
 for(let {sprite,start,a} of skyLights){
 const h=(start+.255*elapsed)%27
 sprite.position.set(46*sin(a)+sin(elapsed*.17+a)*1.4,1+h,46*cos(a))
 let size=((angle<3?3.34:2.09)+.45*cos(8*a))*clamp(h/3)*clamp((27-h)/4)
 sprite.scale.set(size,size*1.5,1)
 }
 starFlies.m.material.opacity=clamp(v+.46*d)*(1-cloud)
 for(let i=0;i<84;i++){
 let t=elapsed*.44+i
 if(angle>=3){
  let p=cabin.world((i%2?1:-1)*(2.4+6*Math.abs(sin(i*3)))+sin(t),.1+cos(t*1.2),-7+7*cos(i*22.9)+cos(t))
  starFlies.p.setXYZ(i,p.x,p.y,p.z)
 }else starFlies.p.setXYZ(i,18*sin(i*52)+sin(t),1.4+2*sin(i*2)+cos(t*1.2),8+5*cos(i*22.9)+cos(t))
 }
 starFlies.p.needsUpdate=true
 interior.visible=angle===2
 if(interior.visible){
 interior.position.copy(camera.position);interior.position.y-=.12;interior.rotation.z=pods[0].rotation.z
 dropsGlass.material.uniforms.wet.value=wet;dropsGlass.material.uniforms.t.value=elapsed
 }
}


const palettes=[
 [0,0x040b20,0x102a59,0x795e89,0x112042,1,0],
 [4.7,0x101c45,0x514b81,0xf49ca0,0x294267,.82,.4],
 [6,0x5e72b7,0xf4acc1,0xffe5aa,0x6089a3,.05,1],
 [8,0x337aca,0x89cfff,0xffefcc,0x389aaa,0,.12],
 [12,0x2667c7,0x6fc5f6,0xc2f7ff,0x168caa,0,0],
 [16,0x4a83d5,0x9ccbeb,0xffe6be,0x458da4,0,.18],
 [17.7,0x537ac4,0xe597ba,0xffdb99,0x767ac2,.02,1],
 [18.5,0x38286d,0xc66a95,0xff9a70,0x5c5481,.24,1],
 [19.8,0x111746,0x403574,0xcd7089,0x272f65,.76,.45],
 [21,0x040b20,0x102a59,0x795e89,0x112042,1,0],
 [24,0x040b20,0x102a59,0x795e89,0x112042,1,0]]
let hour=17.79,play=true,weather=0,auto=false,change=0,cloud=0,wet=0,ice=0
function skyTime(dt){
 let i=palettes.findIndex(p=>p[0]>hour),l=palettes[i-1],r=palettes[i],f=(hour-l[0])/(r[0]-l[0]),val=j=>l[j]+(r[j]-l[j])*f,night=val(5),dusk=val(6)
 let rate=1-exp(-dt*(auto?.19:2.8))
 cloud+=([0,.81,1,.9][weather]-cloud)*rate
 wet+=((weather===2?1:0)-wet)*rate;ice+=((weather===3?1:0)-ice)*rate
 let col=(j,c)=>C(l[j]).lerp(C(r[j]),f).lerp(C(c).multiplyScalar(1-night*.88),cloud*.87)
 let high=col(1,0x536885),mid=col(2,0x8192a7),rim=col(3,0xc8d2da)
 for(let [k,v] of Object.entries({time:elapsed,night,dusk,cloud,topC:high,midC:mid,rim}))env[k].value=v
 let sun=env.sun.value,alpha=(hour-6)*pi/12
 sun.set(.74*cos(alpha),.082+.68*sin(alpha),-.72).normalize()
 
 warmth.opacity=.08+.16*dusk+.46*night
 opal.emissive.copy(C(0x121527).lerp(C(0xffad5f),night*.24+dusk*.096))
 frost.value+=(ice*.89-frost.value)*(1-exp(-dt*.35))
 archLights.intensity=3+5*dusk+14*night
 bounce.color.copy(C(0xffe5d0).lerp(C(0xffc599),dusk).lerp(C(0xc3d5ff),night))
 bounce.intensity=(1.51-.59*night)*(1-.42*cloud)
 forestMat.color.copy(C(0xfff8e7).lerp(C(0x6982b0),dusk*.35).lerp(C(0x334172),night))
 key.position.copy(sun).lerp(V(-.68,.68,-.66),night).normalize().multiplyScalar(20);key.color.copy(C(0xfffaf4).lerp(C(0xffab78),dusk).lerp(C(0xbacaff),night))
 key.intensity=(2.25-.48*dusk-night*1.56)*(1-.78*cloud)
 hemi.color.copy(C(0xfff6ff).lerp(C(0xffe3ea),dusk).lerp(C(0x8095f0),night))
 hemi.groundColor.copy(C(0xc397ae).lerp(C(0x504879),night))
 hemi.intensity=(1.67-night*.69)*(1-.31*cloud)
 cityTime(night,dusk,cloud);bulbs.color.setScalar(.77+night*.8+dusk*.38);glow.uniforms.power.value=.245+night*.81+dusk*.42
 scene.fog.color.copy(rim);scene.fog.density=.0025+.0105*cloud
 hills.forEach((mat,j)=>mat.color.copy(C([0x927698,0x716b98,0x4a6488,0x284262][j]).multiplyScalar(1-night*.89)).lerp(rim,[.57,.34,.18,.052][j]+.23*cloud))
 const park=angle<7
 env.park.value=Number(park)
 env.lodge.value=Number(park&&angle>=3)
 env.lanterns.value=env.lodge.value*Number(cabin.state.lamps)
 if(park){
  const golden=dusk*(1-cloud)
  key.color.lerp(C(0xffc48b),golden*.85)
  bounce.color.copy(C(0xfff3ef).lerp(C(0xffe1bd),golden).lerp(C(0xb6bdff),night))
  bounce.intensity=(.96+.38*golden-.32*night)*(1-.24*cloud)
  hemi.intensity=1.24+.22*cloud-.49*night
  hemi.color.copy(C(0xbcdcff).lerp(C(0xefdbff),golden).lerp(C(0x828ecc),night))
  hemi.groundColor.copy(C(0xbb849a).lerp(C(0x433867),night))
  scene.fog.color.copy(mid).lerp(rim,.46).lerp(C(0x353864),night*.68)
  scene.fog.density=.0043+.0014*golden+.009*cloud
  forestMat.color.lerp(C(0xffdfbd),golden*.56)
  warmth.opacity=.09+.18*golden+.5*night
  archLights.intensity=2+golden*3.5+10*night
  glow.uniforms.power.value=.19+.41*golden+.9*night
  bulbs.color.setRGB(.77+.51*dusk+1.47*night,.69+.44*dusk+.63*night,.58+.28*dusk+.31*night)
  opal.emissive.copy(C(0x111837)).lerp(C(0xffba61),.41*night+.17*golden)
 }
 if(env.lodge.value){
  bounce.intensity*=.62
  hemi.intensity*=.87
  scene.fog.density+=.0006
 }
 lightPark(angle,quality,elapsed,hour,dusk,night,cloud,spin,cabin.windowX())
 let u=water.material.uniforms;u.color.value.copy(col(4,0x465e7c));u.time.value=elapsed;u.storm.value=wet;u.sunDir.value.copy(sun);u.power.value=(1-cloud)*(1-night*.9)
}
const finishPark=lens(renderer,env)
const cabin=createCabin({scene,group,batch,paint,V,solid,shineMap,dropsGlass,common,env,forestMat,pinePlane})
const lightPark=wheelLighting(renderer,scene,key,water,[base,wheel,cabinSet,approach,town,cabin.root],[surface,interior])
let summit,sea,meadow,lift,festival
const paths={
speed:'M2 17a10 10 0 1 1 20 0M12 14l5-6M10 15a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
levels:'M5 4h3v3H5zM16 4h3v3h-3zM5 11h3v3H5zM16 11h3v3h-3zM5 18h3v3H5zM16 18h3v3h-3z',
lift:'M3 21V6h18v15Zm9-15v15M8 3l2-2 2 2m2-2 2 2 2-2',
replay:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
flip:'M6 20V4L2 8m4-4 4 4m8-4v16l-4-4m4 4 4-4',
roof:'M2 20h20M4 20V8h16v12M2 8l10-5 10 5M9 20v-7h6v7',
flower:'M12 12C1 3 16-3 12 12C20-1 29 13 12 12C27 16 15 26 12 12C10 26-2 16 12 12C-5 12 4 0 12 12ZM12 12V22M12 21Q14 16 20 17Q18 22 12 21',
fly:'M8 9C5 7 2 7 2 10s4 4 8 1m6-2c3-2 6-2 6 1s-4 4-8 1M9 8a3 3 0 1 1 6 0v6a3 3 0 1 1-6 0zM9 12h6M12 20v2M6 17l-2 2m14-2 2 2',
wind:'M3 8h10a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M5 16h9a3 3 0 1 1-3 3',
mill:'M7 21h10l-2-8H9zM12 10l-7-8-2 3 9 5 7-8 2 3-9 5-9 6 2 2 7-8 9 6-2 2z',
wave:'M2 7q2-3 5 0t5 0 5 0 5 0M2 12q2-3 5 0t5 0 5 0 5 0M2 17q2-3 5 0t5 0 5 0 5 0',
boat:'M12 3 4 13h8zM15 6v7h5zM2 16h20l-4 5H6z',
fish:'M3 8l5 4-5 4zM8 12q7-11 14 0-7 11-14 0Zm9-1h.1',
jelly:'M3 12a9 9 0 0 1 18 0q-2 2-4.5 0T12 12t-4.5 0T3 12ZM6 15q2 1 0 5m4-5q2 4 0 7m4-7q-2 3 0 6m4-6q-2 1 0 5',
bubble:'M11 16a4 4 0 1 0-8 0 4 4 0 1 0 8 0M20 6a4 4 0 1 0-8 0 4 4 0 1 0 8 0M21 18a2 2 0 1 0-4 0 2 2 0 1 0 4 0',

shoot:'M16 3l1.2 3.9L21 8l-3.8 1.1L16 13l-1.3-3.9L11 8l3.7-1.1zM3 17l6-6M6 21l6-6M3 12l4-4',
aurora:'M2 17q5-13 10-7t10-6M2 21q5-13 10-7t10-6M3 13V6m4 4V3m5 7V4m5 7V7',
tent:'M2 20 14 3m-4 0 12 17H2Zm5 0 5-8 5 8',

window:'M3 3h18v17H3zM12 3v17M3 10h18M2 21h20',
fire:'M12 2C9 7 15 7 7 12L6 7C-6 27 32 26 16 6l-1 5zM12 13q-6 7 0 8 6-1 0-8Z',
porch:'M2 10h20M2 19h20M4 10v9m4-9v9m4-9v9m4-9v9m4-9v9M5 7l7-5 7 5',
lamp:'M9 3h6l4 11H5zM12 14v7m-4 0h8',
sunset:'M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v4M3 8l2 2m16-2-2 2',
sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
moon:'M20.9 14a9 9 0 1 1-11-11A8 8 0 0 0 21 14ZM17 2v6m-3-3h6',
cloud:'M6 18a4 4 0 0 1-1-8A7 7 0 0 1 18.5 9 4.5 4.5 0 0 1 18 18Z',
rain:'M6 15a4 4 0 0 1-1-8 7 7 0 0 1 13.5-1A4.5 4.5 0 0 1 18 15M8 14l-2 6m7-6-2 7m7-7-2 6',
snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M17 19l-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1',
shuffle:'M3 6h3q2 0 6 6t6 6h3m-3-3 3 3-3 3M3 18h3l3-3m6-6 3-3h3m-3-3 3 3-3 3',
boom:'M12 2v5m0 6v9M2 11h5m10 0h5M5 4l3 3m8 8 3 3M5 18l3-3m8-8 3-3M12 10v1',
photo:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
clean:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
run:'M8 5v14m8-14v14',stop:'M7 4v16l12-8Z',
lake:'M2 15 9 4l7 11H2Zm11-5 3-4 6 9h-6M3 19q2-2 5 0t5 0 5 0h3',
pier:'M2 10h20M5 19V5m14 14V5M2 15h20M5 5q7 6 14 0',
pod:'M3 4h18m-9 0v4M6 8h12l3 9-3 4H6l-3-4ZM4 16h16M12 8v8'}
const icon=k=>'<svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
for(let id of ['boom','photo','clean','run','moon','dawn'])$(id).innerHTML=icon(id==='dawn'?'sun':id)
const labels=['晴天','阴天','下雨','下雪','随机天气'],glyph=['sun','cloud','rain','snow','shuffle']
const pointers=new Map();let quality=1,zoom=1
let angle=0,yaw=0,pitch=0,gy=0,gp=0,speed=1,drag=null,spin=0
function addButton(parent,txt,ic,fn){let b=document.createElement('button');b.innerHTML=icon(ic)+txt;b.onclick=fn;$(parent).append(b);return b}
const names=['星湾摩天轮','湖边木屋','山顶星空','果冻海','萤火花海','观光电梯','烟花大会'],routes=['','#cabin','#summit','#sea','#meadow','#lift','#fireworks']
const areaOf=i=>i>=23?6:i>=19?5:i>=15?4:i>=11?3:i>=7?2:i>=3?1:0
const route=()=>max(0,routes.indexOf(location.hash))
const locations=['湖岸','栈桥','吊舱','窗边','壁炉','阳台','码头','营地','帐篷','云海','仰望','浅滩','小船','珊瑚','水母','花径','花丛','风车','萤火林','轿厢','贴窗','转角','天台','灯岸','栈台','湖心','仰望'].map((s,i)=>addButton('angles',s,['lake','pier','pod','window','fire','porch','pier','fire','tent','cloud','shoot','wave','boat','fish','jelly','flower','wind','mill','fly','lift','window','pier','roof','lamp','pier','boat','boom'][i],()=>select(i)))
const memory=[0,3,7,11,15,19,23]
const sceneCards=names.map((name,i)=>{
 const button=addButton('scenes',name,['pod','window','tent','wave','flower','lift','boom'][i],()=>{select(memory[i]);closeMenus();try{history.replaceState(null,'',location.pathname+location.search+routes[i])}catch{}})
 button.id=['toWheel','toCabin','toSummit','toSea','toMeadow','toLift','toFireworks'][i]
 button.style.backgroundImage='linear-gradient(transparent 27%, #0d142aaa 80%, #11162aca),url('+[wheelCover,cabinCover,summitCover,seaCover,meadowCover,liftCover,festivalCover][i]+')'
 return button
})
const controls=[['open','window','推开窗','关上窗'],['fire','fire','生火','熄火'],['lamps','lamp','开灯','关灯']].map(([key,ic,off,on])=>{
 const button=addButton('actions','',ic,()=>{cabin.state[key]=!cabin.state[key];update()})
 function update(){
  button.innerHTML=icon(ic)+(cabin.state[key]?on:off)
  button.setAttribute('aria-pressed',cabin.state[key])
 }
 update();return button
})
function clearNight(){
 if(hour<20&&hour>=4)hour=21.5
 if(weather!==0||auto){weather=0;auto=false;refresh()}
}
const bonfire=addButton('actions','','fire',()=>{summit.state.fire=!summit.state.fire;mountainUI()})
const curtains=addButton('actions','','aurora',()=>{summit.state.aurora=!summit.state.aurora;mountainUI()})
const stargaze=addButton('actions','晴夜观星','moon',()=>{clearNight();hour=21.5;reflectedAt=-100})
function mountainUI(){
 for(const [b,on,ic,label] of [[bonfire,summit.state.fire,'fire','篝火'],[curtains,summit.state.aurora,'aurora','极光']]){
  b.innerHTML=icon(ic)+label
  b.setAttribute('aria-pressed',on)
  b.title=(on?'关闭':'开启')+label
 }
 curtains.title+=' · 晴朗夜空可见'
}
const sail=addButton('actions','船身起伏','boat',()=>{sea.state.sway=!sea.state.sway;updateSea()})
const shoal=addButton('actions','鱼群','fish',()=>{sea.state.fish=!sea.state.fish;updateSea()})
const daylight=addButton('actions','日光','sun',()=>{hour=11;weather=0;auto=false;refresh()})
const glowNight=addButton('actions','夜光','moon',()=>{clearNight();hour=21.5})
const coast=addButton('actions','帆船','wave',()=>{sea.state.bay=!sea.state.bay;select(11)})
function updateSea(){
 coast.innerHTML=icon(sea.state.bay?'boat':'wave')+(sea.state.bay?'帆船':'椰湾')
 coast.title=sea.state.bay?'切换到帆船浅滩':'切换到椰湾沙滩'
 sail.setAttribute('aria-pressed',sea.state.sway)
 shoal.setAttribute('aria-pressed',sea.state.fish)
}
const breeze=addButton('actions','','wind',()=>{
 meadow.state.wind=(meadow.state.wind+1)%3;meadowUI()
})
const insects=addButton('actions','萤火','fly',()=>{
 if(hour>5.8&&hour<17.4){hour=19.7;meadow.state.flies=true}
 else meadow.state.flies=!meadow.state.flies
 meadowUI()
})
const golden=addButton('actions','日落','sunset',()=>{hour=18.18;weather=0;auto=false;refresh()})
function meadowUI(){
 breeze.innerHTML=icon('wind')+['静风','微风','花浪'][meadow.state.wind]
 breeze.title='切换风力'
 insects.setAttribute('aria-pressed',meadow.state.flies)
 insects.title='切换萤火虫 · 白天会跳到傍晚'
}
const stopLift=addButton('actions','','lift',()=>{lift.state.running=!lift.state.running;liftUI()})
const turnLift=addButton('actions','换向','flip',()=>{lift.reverse();liftUI()})
const speedLift=addButton('actions','','speed',()=>{const s=lift.state;s.speed=s.speed===1?2:s.speed===2?.5:1;liftUI()})
let liftLabel=''
function liftUI(){
 const {level,dir,running,speed,target}=lift.state
 const destination=target===null?'选层':'到 '+target+'F'
 if(chooseLift.textContent!==destination)chooseLift.innerHTML=icon('levels')+destination
 const label=(running?'停靠':'继续')+' '+level+'F'
 if(label===liftLabel&&speedLift.textContent===speed+'×'&&turnLift.dataset.dir===String(dir))return
 liftLabel=label
 stopLift.innerHTML=icon('lift')+label
 stopLift.setAttribute('aria-pressed',String(!running))
 turnLift.dataset.dir=dir;turnLift.innerHTML=icon('flip')+(dir>0?'下行':'上行')
 speedLift.innerHTML=icon('speed')+speed+'×'
 speedLift.title='切换电梯速度'
}
const pauseShow=addButton('actions','','run',()=>{
 festival.state.running=!festival.state.running
 if(!festival.state.running)mixAmbience.silence()
 festivalUI()
})
const replayShow=addButton('actions','重播','replay',()=>{mixAmbience.silence();festival.restart();festivalUI()})
const styleShow=addButton('actions','','boom',()=>{
 festival.state.form=(festival.state.form+1)%forms.length
 festival.launch();festivalUI()
})
const nightShow=addButton('actions','晴夜','moon',()=>{clearNight();hour=20.67})
function festivalUI(){
 const {running,form}=festival.state
 pauseShow.innerHTML=icon(running?'run':'stop')+(running?'暂停':'继续')
 pauseShow.title=running?'暂停烟花表演':'继续烟花表演'
 styleShow.innerHTML=icon('boom')+forms[form]
 styleShow.title='切换造型并放一发烟花'
}
const floors=$('floors'),floorInput=$('floorInput')
function floorPreview(n){
 floorInput.value=n
 $('floorNumber').textContent=n+' F'
 for(const b of $('stops').children)b.setAttribute('aria-pressed',Number(b.dataset.floor)===n)
}
const chooseLift=addButton('actions','选层','levels',()=>{
 closeMenus()
 floorPreview(lift.state.target??lift.state.level)
 floors.showModal()
})
chooseLift.id='chooseLift'
chooseLift.setAttribute('aria-haspopup','dialog')
floorInput.oninput=()=>floorPreview(+floorInput.value)
for(const b of $('stops').children)b.onclick=()=>floorPreview(+b.dataset.floor)
floors.onclick=e=>{
 if(e.target!==floors)return
 const rect=floors.getBoundingClientRect()
 if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)floors.close()
}
$('floorClose').onclick=()=>floors.close()
for(const id of ['floorJump','floorRide'])$(id).onclick=()=>{
 lift.visit(+floorInput.value,id==='floorJump')
 liftUI();floors.close()
}
floors.onclose=()=>showUI()
function select(i){
 if(floors.open)floors.close()
 if(i!==angle && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  $('view').animate([{opacity:.4},{opacity:1}],{duration:370,easing:'ease-out'})
 }
 const area=areaOf(i),home=area===1,peak=area===2,ocean=area===3,field=area===4,high=area===5,show=area===6
 if(areaOf(angle)!==area)bursts=[]
 if(peak||ocean)key.visible=true
 if(!peak&&summit)summit.release()
 if(peak&&!summit)summit=createSummit({renderer,env,common,sky,skyHeader,skyWeather,group,batch,paint,shineMap,forestMat,pinePlane,V,C,solid,frost})
 if(!ocean&&sea)sea.release()
 if(ocean&&!sea)sea=createSea({renderer,env,common,sky,group,batch,paint,shineMap,V,C,lights:[hemi,key,bounce]})
 if(ocean)updateSea()
 if(!show&&festival&&angle>=23){festival.release();mixAmbience.silence()}
 if(show&&!festival)festival=createFestival({env,sky,paint,V,C,group,batch,common,forestMat,pinePlane,cue:(...args)=>mixAmbience.cue(...args)})
 pauseShow.hidden=replayShow.hidden=styleShow.hidden=nightShow.hidden=!show
 if(show)festivalUI()
 if(!high&&lift&&areaOf(angle)===5){mixAmbience.stopLift();lift.release()}
 if(high&&!lift)lift=createLift({env,sky,paint,V,C,group,batch,common})
 chooseLift.hidden=stopLift.hidden=turnLift.hidden=speedLift.hidden=!high||i===22
 sparks.m.material.size=high?.205:.121
 if(high)liftUI()
 if(!field&&meadow)meadow.release()
 if(field&&!meadow)meadow=createMeadow({renderer,env,common,sky,group,batch,paint,forestMat,pinePlane,V,C,frost})
 breeze.hidden=insects.hidden=golden.hidden=!field
 if(field)meadowUI()
 coast.hidden=i!==11
 sail.hidden=i!==12
 shoal.hidden=!ocean||i<13
 daylight.hidden=glowNight.hidden=!ocean
 $('actions').classList.toggle('alpine',area>=2)
 if(peak)mountainUI()
 for(let o of [rain.m,snow.m,sparks.m]){
  const parent=show?festival.scene:high?lift.scene:field?meadow.scene:peak?summit.scene:ocean?sea.scene:scene
  if(o.parent!==parent)parent.add(o)
 }
 $('rideSettings').hidden=area>=2
 $('boom').innerHTML=icon(field?'flower':ocean?(i>=13?'bubble':'wave'):peak?'shoot':'boom')
 $('boom').title=field?'吹起花瓣':ocean?(i>=13?'冒泡泡':'泛起涟漪'):peak?'晴夜流星雨':'放烟花'
 $('boom').setAttribute('aria-label',$('boom').title)
 bonfire.hidden=!peak||i>8
 curtains.hidden=stargaze.hidden=!peak
 controls[2].hidden=!home
 memory[area]=i
 $('place').textContent=names[area]
 document.title='栖光漫游 Driftlight · '+names[area]
 sceneCards.forEach((e,k)=>e.setAttribute('aria-pressed',k===area))
 $('actions').hidden=area===0||i===22
 controls[0].hidden=!home||i>4
 controls[1].hidden=!home||i>4
 $('hint').hidden=area!==0
 town.visible=area===0
 cabin.root.visible=home
 reflectedAt=-100;zoom=1;angle=i;yaw=pitch=gy=gp=0
 locations.forEach((e,k)=>{e.hidden=areaOf(k)!==area;e.classList.toggle('on',k===i);e.setAttribute('aria-pressed',k===i)})
 $('weather').hidden=true
}
if(route()===2)hour=21.5
if(route()===3)hour=11
if(route()===4)hour=18.18
if(route()===6)hour=20.67
if(route()===5)hour=18.84
select(memory[route()])
window.addEventListener('hashchange',()=>{select(memory[route()]);closeMenus();showUI()})
const options=labels.map((s,i)=>addButton('weather',s,glyph[i],()=>{auto=i===4;if(auto)roll();else weather=i;refresh();$('weather').hidden=true}))
function refresh(){options.forEach((e,k)=>e.classList.toggle('on',k===(auto?4:weather)));$('show').innerHTML=icon(glyph[weather])+(auto?'随机 · ':'')+labels[weather]}
function roll(){weather=weather===1?[0,0,2,2,3][Math.floor(Math.random()*5)]:1;change=elapsed+65+Math.random()*45;refresh()}
refresh()

$('run').onclick=()=>{play=!play;sync()}
function sync(){$('run').innerHTML=icon(play?'run':'stop');$('run').title=play?'暂停时间':'继续时间';$('run').setAttribute('aria-label',$('run').title)}
sync()
$('speed').onclick=()=>{speed=speed===1?5:speed===5?20:1;$('speed').textContent=speed+'×'}
$('time').oninput=e=>hour=+e.target.value/60
$('moon').onclick=()=>hour=21.5
$('dawn').onclick=()=>hour=6.16
$('boom').onclick=()=>{
 if(angle>=23){festival.launch();festivalUI();return}
 if(angle>=15&&angle<19){meadow.trigger(camera);return}
 if(angle>=11&&angle<15){sea.trigger(elapsed,camera,angle>=13);return}
 if(angle>=7&&angle<11){clearNight();summit.shoot(elapsed,camera,true);return}
 const area=areaOf(angle)
 burst();for(let delay of [540,1070])setTimeout(()=>{if(areaOf(angle)===area)burst()},delay)
}
$('photo').onclick=()=>{const a=document.createElement('a');a.download='栖光漫游-'+$('place').textContent+'-'+locations[angle].textContent+'-'+$('clock').textContent.replace(':','')+'.png';a.href=$('view').toDataURL();a.click()}

let canvas=$('view'),rideRate=1,scrub=false,idleTimer,pinch=0,zoomStart=1,lastTap=-1000,autoHide=true
const hud=$('hud'),prefs=$('prefs')
const mixAmbience=setupAmbience()
const prefsIcon='M3 7h5m4 0h9M3 17h9m4 0h5M8 4h4v6H8zM12 14h4v6h-4z'
paths.prefs=prefsIcon
paths.eye='M2 12q10-16 20 0Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
paths.pop='M12 6v3m-3-1.5h6M5 12H2m4-6L4 4m14 2 2-2M19 12h3m-4 5 2 2M6 17l-2 2M12 13v9'
$('settings').innerHTML=icon('prefs');$('clean').innerHTML=icon('eye')
function sceneMenu(open){
 $('scenes').hidden=!open
 $('places').setAttribute('aria-expanded',open)
}
$('places').onclick=()=>{let open=$('scenes').hidden;closeMenus();sceneMenu(open)}
function closeMenus(){sceneMenu(false);prefs.hidden=true;$('weather').hidden=true}
function resetTimer(){
 clearTimeout(idleTimer)
 if(autoHide)idleTimer=setTimeout(()=>{
 if(floors.open||pointers.size||scrub||!$('scenes').hidden||!prefs.hidden||!$('weather').hidden||document.activeElement?.matches(':focus-visible'))return
 hud.classList.add('hide')
 },7200)
}
function showUI(){hud.classList.remove('hide');resetTimer()}
function hideUI(){closeMenus();hud.classList.add('hide')}
$('clean').onclick=hideUI
$('settings').onclick=()=>{sceneMenu(false);prefs.hidden=!prefs.hidden;$('weather').hidden=true}
$('show').onclick=()=>{sceneMenu(false);prefs.hidden=true;$('weather').hidden=!$('weather').hidden}
document.addEventListener('pointerdown',e=>{
 if(hud.contains(e.target)&&!prefs.contains(e.target)&&!$('weather').contains(e.target)&&!e.target.closest('#show,#settings,#places,#scenes'))closeMenus()
 resetTimer()
})
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'&&!pointers.size){
 if(hud.classList.contains('hide')&&(e.clientY<48||e.clientY>innerHeight-48))showUI()
 else resetTimer()
 }
})
document.addEventListener('keyup',e=>{if(e.key==='Escape'||e.key==='Tab'){if(e.key==='Escape')closeMenus();showUI()}})
document.addEventListener('touchend',resetTimer)
$('time').addEventListener('pointerdown',()=>scrub=true)
for(let type of ['pointerup','pointercancel','blur'])window.addEventListener(type,()=>{scrub=false;resetTimer()})
function switches(id,items,current,change){
 let tabs=items.map((label,i)=>{
 let b=document.createElement('button');b.textContent=label;b.type='button'
 b.onclick=()=>{change(i);update(i)}
 $(id).append(b);return b
 })
 function update(i){tabs.forEach((b,j)=>{b.classList.toggle('on',i===j);b.setAttribute('aria-pressed',i===j)})}
 update(current);return update
}
try{const q=localStorage.getItem('vista-quality');if(['0','1','2'].includes(q))quality=Number(q)}catch{}
switches('quality',['省电','标准','高清'],quality,i=>{
 quality=i;resize()
 try{localStorage.setItem('vista-quality',String(i))}catch{}
})
switches('rideRate',['正常','慢速','停留'],0,i=>{rideRate=[1,.4,0][i]})
$('idle').onchange=e=>{autoHide=e.target.checked;resetTimer()}
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();closeMenus()}
 catch{$('full').textContent='全屏不可用'}
}
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'退出全屏':'进入全屏';resize()})
$('reset').onclick=()=>{select(angle);closeMenus()}
$('evening').innerHTML=icon('sunset');$('evening').onclick=()=>{hour=17.8;reflectedAt=-100}
$('time').addEventListener('input',()=>reflectedAt=-100)
const distance=()=>{const [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
function setZoom(z){zoom=clamp(z,.86,2.75);reflectedAt=-100}
canvas.onwheel=e=>{e.preventDefault();setZoom(zoom*exp(-e.deltaY*.001));resetTimer()}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 drag=[e.clientX,e.clientY,gy,gp,!$('weather').hidden||!$('scenes').hidden||!prefs.hidden||pointers.size>1]
 closeMenus();clearTimeout(idleTimer)
 if(pointers.size===2){pinch=max(1,distance());zoomStart=zoom}
}
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId)||!drag)return
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 if(pointers.size>1){setZoom(zoomStart*distance()/pinch);return}
 let x=e.clientX-drag[0],y=e.clientY-drag[1]
 if(Math.hypot(x,y)>5)drag[4]=true
 gy=drag[2]-x*.004/zoom;gp=clamp(drag[3]+y*.003/zoom,-.53,.72)
}
canvas.onpointerup=e=>{
 if(!drag)return
 if(!drag[4]){
 const now=performance.now()
 if(now-lastTap<330){select(angle);showUI();lastTap=-1000}
 else{hud.classList.contains('hide')?showUI():hideUI();lastTap=now}
 }
 pointers.delete(e.pointerId)
 drag=pointers.size?[...[...pointers.values()][0],gy,gp,true]:null
 resetTimer()
}
canvas.onpointercancel=()=>{pointers.clear();drag=null;resetTimer()}
resetTimer()

function resize(){
 reflectedAt=-100;camera.aspect=innerWidth/innerHeight;renderer.setPixelRatio(min(devicePixelRatio,[1,1.5,2][quality],[1100,1760,2400][quality]/max(innerWidth,innerHeight)));renderer.setSize(innerWidth,innerHeight,false)
 glow.uniforms.scale.value=canvas.height*1.26
 water.getRenderTarget().setSize(min([440,790,1180][quality],canvas.width*.68|0),min([320,540,840][quality],canvas.height*.68|0))
}
resize();window.onresize=resize
function frame(dt){
 let a=camera.aspect,portrait=a<.94,k=1-exp(-dt*11)
 yaw+=(gy-yaw)*k;pitch+=(gp-pitch)*k
 
 const previous=spin
 spin+=dt*ta/82*rideRate
 if(angle===2&&previous%ta<pi/2&&spin%ta>=pi/2&&weather===0&&hour>=17){next=elapsed-.1}
 wheel.rotation.z=spin
 if(angle<7)movePods()
 let target=V()
 approach.visible=angle===1;cherry.visible=angle===0
 let lensShift=0
 if(angle===0){
 camera.position.set(16.6,12.7,40.1)
 target.set(portrait?-.5:-5.3,8.83,0)
 camera.fov=max(39,2*Math.atan(.337/a)*180/pi)
 }else if(angle===1){
 // Level lens with vertical shift keeps the gate upright and the rim circular.
 const distance=clamp(24.7+11*(1.08-a),24.7,33.6)
 const eye=2.19,halfHeight=max(13.57,10.08/a)
 camera.position.set(0,eye,distance);target.set(0,eye,0)
 camera.fov=2*Math.atan(halfHeight/distance)*180/pi
 lensShift=(8.56-eye)/halfHeight
 }else if(angle>=3){
 const location=angle>=23?festival:angle>=19?lift:angle>=15?meadow:angle>=11?sea:angle>=7?summit:cabin
 location.frame(camera,target,angle,elapsed)
 if((angle>=3&&angle<=6)||angle>=19&&angle<23){
  // Architectural projection: preserve vertical mullions and wheel supports.
  const delta=target.clone().sub(camera.position)
  lensShift=delta.y/Math.hypot(delta.x,delta.z)/Math.tan(camera.fov*pi/360)
  target.y=camera.position.y
 }
 }else{
 camera.position.copy(pods[0].position);camera.position.y-=.78;camera.position.z=2.46
 target.copy(camera.position).add(V(0,-.094,1));camera.fov=portrait?83:66
 }
 if(angle===2){gy=clamp(gy,-1.02,1.02);yaw=clamp(yaw,-1.02,1.02)}
 let dir=target.sub(camera.position).normalize(),az=Math.atan2(dir.x,-dir.z)+yaw,el=clamp(Math.asin(dir.y)+pitch,-1.14,1.31)
 if(angle===3||angle===5||angle>=19&&angle<23){
  // Shift the lens while looking around from the window or balcony.
  lensShift+=Math.tan(el)/Math.tan(camera.fov*pi/360)
  el=0
 }
 camera.lookAt(camera.position.clone().add(V(sin(az)*cos(el),sin(el),-cos(az)*cos(el))))
 camera.zoom=zoom;glow.uniforms.scale.value=canvas.height*.355/Math.tan(camera.fov*pi/360);camera.updateProjectionMatrix()
 if(lensShift){
  camera.projectionMatrix.elements[9]=lensShift*zoom
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
 }
}
const fmt=n=>String(Math.floor(n)).padStart(2,'0')
let lastMinute=-1,firstFrame=true,last=performance.now()
document.addEventListener('visibilitychange',()=>{last=performance.now();reflectedAt=-100})
renderer.setAnimationLoop(()=>{
 let now=performance.now();if(quality===0&&now-last<32)return;let dt=Math.min(.1,(now-last)/1000);last=now
 elapsed+=dt;if(play&&!scrub)hour=(hour+dt*speed/30)%24
 if(auto&&elapsed>=change)roll()
 const m=Math.floor(hour*60)
 if(m!==lastMinute){
 lastMinute=m
 $('clock').textContent=fmt(m/60)+':'+fmt(m%60);if(!scrub)$('time').value=m
 }
 if(angle>=19&&angle<23){
  if(lift.advance(dt,angle))mixAmbience.arrival()
  liftUI()
 }
 frame(dt);skyTime(dt)
 if(angle>=23)festival.update(elapsed,dt,camera,wet,quality)
 else if(angle>=19)lift.update(elapsed,wet,quality)
 else if(angle>=15)meadow.update(elapsed,dt,camera,angle,quality,wet,ice)
 else if(angle>=11)sea.update(elapsed,angle,wet,quality)
 else if(angle>=7)summit.update(elapsed,dt,camera,quality)
 else {
  atmosphere()
  if(angle>=3)cabin.update(elapsed,dt,wet,quality)
 }
 mixAmbience(elapsed,angle,env.night.value,wet,ice,camera.position.y,angle>=23?festival.state:angle>=19?lift.state:angle>=15?meadow.state:angle>=11?sea.state:angle>=7?summit.state:cabin.state)
 if(angle<7&&elapsed>next&&(hour>17||hour<2)&&weather===0){burst();next=elapsed+14+Math.random()*15}
 const diving=angle===13||angle===14
 effects(elapsed,diving?0:wet,diving?0:ice)
 renderer.render(angle>=23?festival.scene:angle>=19?lift.scene:angle>=15?meadow.scene:angle>=11?sea.scene:angle>=7?summit.scene:scene,camera)
 finishPark(quality>0)
 if(firstFrame&&!renderer.getContext().isContextLost()){
  firstFrame=false
  window.driftReady()
  showUI()
 }
})
