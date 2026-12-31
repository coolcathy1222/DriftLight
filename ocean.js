import * as T from 'three'
import {Reflector} from 'three/examples/jsm/objects/Reflector.js'
import {random} from './detail.js'

// Periodic cell edges and their wider, softer penumbra. Bake once, then move
// two scales through the same refracted coordinates on every lit surface.
export function lightMap(){
 const n=512,k=9,rand=random(927)
 const seeds=Array.from({length:k*k},()=>[.1+.8*rand(),.1+.8*rand()])
 const data=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const u=k*x/n,v=k*y/n,ix=Math.floor(u),iy=Math.floor(v)
  let first=9,second=9
  for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
   const pt=seeds[(i+k)%k+(j+k)%k*k]
   const a=u-i-pt[0],b=v-j-pt[1],d=a*a+b*b
   if(d<first){second=first;first=d}else if(d<second)second=d
  }
  const r=Math.sqrt(second)-Math.sqrt(first),o=4*(y*n+x)
  data[o]=255*Math.exp(-390*r*r)
  data[o+1]=255*Math.exp(-43*r*r)
  data[o+2]=255*Math.min(1,first*1.77)
  data[o+3]=255
 }
 const map=new T.DataTexture(data,n,n)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
 map.generateMipmaps=true;map.needsUpdate=true
 return map
}

export const caustics=`
 uniform sampler2D lattice;
 float caustic(vec2 x){
  float t=time*.61;
  vec2 w=x+.116*vec2(sin(2.81*x.y+t)+cos(1.82*x.x-t),cos(3.15*x.x+.81*t)+sin(2.13*x.y+t));
  w+=.035*sin(w.yx*7.5-t);
  vec3 a=texture2D(lattice,w*.132+vec2(t*.013,-t*.009)).rgb;
  vec3 b=texture2D(lattice,mat2(.148,-.11,.11,.148)*w+vec2(.34-t*.017,t*.008)).rgb;
  return (.66*a.r+.39*a.g+.12*a.b)*(.34+.77*b.b)+(.48*b.r+.29*b.g)*(.33+.82*a.b)+.83*a.g*b.g;
 }
 vec2 projected(vec3 wp){
  return wp.xz+(.35*sun.xz+vec2(-.12,.26))*(3.9-wp.y);
 }
`

// Reuse the shadow atlas of the active side of the water, including for the
// sand and reef shaders which do not run Three's standard lighting chunks.
export const sunMask=`
 #include <packing>
 uniform mat4 depthTransform;
 uniform sampler2D lightDepth;
 uniform float depthStep;
 float shadowAt(vec3 pos){
  vec3 s=(depthTransform*vec4(pos,1.)).xyz;
  float border=max(abs(s.x-.5),abs(s.y-.5));
  if(border>.5||s.z<=0.||s.z>=1.)return 0.;
  float v=0.;
  for(int i=0;i<7;i++){
   float a=float(i)*2.4;
   vec2 uv=s.xy+vec2(cos(a),sin(a))*(.5+.37*float(i))*depthStep;
   v+=step(unpackRGBAToDepth(texture2D(lightDepth,uv)),s.z-.00056);
  }
  return v*(1.-smoothstep(.39,.5,border))/7.;
 }
`

export function oceanMirror(grid,header,body,uniforms){
 const shader={
  uniforms:Reflector.ReflectorShader.uniforms,
  vertexShader:header+`
   uniform mat4 textureMatrix;
   varying vec4 reflection;
   void main(){
    p=vec3(position.x,0.,-position.y);
    float shore=shoreDist(p.xz);
    float swell=bay>.5?breaker(p.xz,shore,time,storm).x:waves(p.xz);
    p.y=max(min(-shore*.123,1.08),swell);
    reflection=textureMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
  fragmentShader:header+sunMask+`
   varying vec4 reflection;
   uniform sampler2D tDiffuse;
   void main(){`+body+`
   #include <colorspace_fragment>
   }`
 }
 const water=new Reflector(grid,{textureWidth:2,textureHeight:2,multisample:0,shader})
 water.rotation.x=-Math.PI/2;water.frustumCulled=false
 Object.assign(water.material.uniforms,uniforms)
 return water
}

export function illumination({scene,lamps,surface,reef,water,seabed,uniforms}){
 const [sky,sun,fill]=lamps
 const shadow=sun.shadow,cam=shadow.camera
 scene.add(sun.target)
 sun.castShadow=true;shadow.autoUpdate=false
 shadow.bias=-.00014
 const target=water.getRenderTarget(),renderMirror=water.onBeforeRender
 const U=uniforms
 U.depthTransform.value=shadow.matrix
 let inlet=false,last=-100,lastShadow=-100,view=-1,level=1,active=false,bright=-1
 const sample=()=>{U.lightDepth.value=shadow.map?.texture}
 seabed.onBeforeRender=sample
 water.onBeforeRender=function(renderer,world,camera,...args){
  sample()
  const t=U.time.value,w=renderer.domElement.width,h=renderer.domElement.height
  const scale=Math.min([.38,.56,.76][level],[448,828,1376][level]/Math.max(w,h))
  const W=Math.max(2,Math.ceil(w*scale)),H=Math.max(2,Math.ceil(h*scale))
  // Reproject the last reflection between captures to keep swells fluid.
  if(active&&t>=last&&t-last<[.134,.061,.026][level]&&W===target.width&&H===target.height&&Math.abs(U.night.value-bright)<.023)return
  target.setSize(W,H)
  renderMirror.call(this,renderer,world,camera,...args)
  active=true;last=t;bright=U.night.value
 }
 for(const root of [surface,reef])root.traverse(o=>{
  if(!o.isMesh||o===water||o.material.transparent||o.material.isShaderMaterial)return
  o.receiveShadow=true
  o.castShadow=!o.material.isMeshBasicMaterial
 })
 function release(){
  if(active){target.dispose();active=false}
  if(shadow.map){shadow.map.dispose();shadow.map=null;U.lightDepth.value=null}
  view=-1
 }
 const direction=new T.Vector3(),previous=new T.Vector3(),tint=new T.Color()
 function update(renderer,i,q){
  const under=i>=13,night=U.night.value,cloud=U.cloud.value,dusk=U.dusk.value
  renderer.shadowMap.enabled=true
  const bay=U.bay.value>.5,extent=under?13:bay?15:11
  const size=Math.min(renderer.capabilities.maxTextureSize,[768,1536,2048][q])
  if(view!==i||level!==q||inlet!==bay){
   inlet=bay
   last=lastShadow=-100
   view=i;level=q
   if(under&&active){target.dispose();active=false}
   if(size!==shadow.mapSize.x){
    shadow.map?.dispose();shadow.map=null
    shadow.mapSize.set(size,size)
   }
   U.depthStep.value=1.42/size
   Object.assign(cam,{near:1,far:57,left:-extent,right:extent,top:extent,bottom:-extent})
   cam.updateProjectionMatrix()
   sun.target.position.set(bay?-3:0,under?-2:0,bay?-6:-3)
   shadow.normalBias=q===0?.03:.015
   shadow.radius=[1.08,1.59,2.16][q]
  }
  direction.copy(U.sun.value)
  direction.x+=(-.82-direction.x)*night
  direction.y=under?1.47:Math.max(.126,direction.y+.29*night)
  if(bay)direction.x+=.41*(1.-night)
  direction.normalize()
  const t=U.time.value
  const rotated=direction.distanceToSquared(previous)>.000004
  const due=t-lastShadow>[.17,.082,.047][q]
  if(!shadow.map||lastShadow<0||t<lastShadow||rotated||(!under&&due)){
   previous.copy(direction)
   sun.position.copy(direction).multiplyScalar(26).add(sun.target.position)
   shadow.needsUpdate=true;lastShadow=t
  }
  shadow.intensity=(.89-.36*night)*(1.-.58*cloud)
  if(!under){
   sun.intensity=(3.14+.51*dusk-2.36*night)*(1-.81*cloud)
   sky.color.lerp(tint.setHex(0x9bdeff),.43)
   sky.groundColor.lerp(tint.setHex(0x3bc8c1),.32)
   sky.intensity=1.26-.74*night
   fill.intensity=.71-.39*night
  }
 }
 return {update,release}
}
