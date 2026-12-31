import * as T from 'three'
import {random} from './detail.js'

// Tileable cloud density. One projection for all receivers, including the
// mirror camera. No extra shadow map or per-frame canvas upload.
export function coastWeather(env,reduced){
 const size=256,bytes=new Uint8Array(size*size),rnd=random(595)
 const field=new Float32Array(size*size)
 const ease=x=>x*x*(3-2*x)
 for(let scale=4,amp=.48;scale<=64;scale*=2,amp*=.56){
  const grid=Float32Array.from({length:scale*scale},rnd)
  const at=(x,y)=>grid[(y%scale)*scale+x%scale]
  for(let i=0;i<field.length;i++){
   const x=i%size*scale/size,y=Math.floor(i/size)*scale/size
   const u=Math.floor(x),v=Math.floor(y),a=ease(x-u),b=ease(y-v)
   field[i]+=amp*((1-b)*((1-a)*at(u,v)+a*at(u+1,v))+b*((1-a)*at(u,v+1)+a*at(u+1,v+1)))
  }
 }
 for(let i=0;i<bytes.length;i++)bytes[i]=Math.round(255*Math.min(1,field[i]))
 const map=new T.DataTexture(bytes,size,size,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.needsUpdate=true
 const uniforms={cloudField:{value:map},windTime:{value:0},windForce:{value:0},cloudRay:{value:new T.Vector2()},shadeStrength:{value:0}}
 function update(t,storm){
  const {x,y,z}=env.sun.value,cloud=env.cloud.value,night=env.night.value
  uniforms.cloudRay.value.set(x+.41,z).multiplyScalar(1/Math.max(.32,y))
  uniforms.windTime.value=reduced?0:t
  uniforms.windForce.value=reduced?0:.83+.32*cloud+.59*storm
  uniforms.shadeStrength.value=(1-night)*(1-.78*cloud)*(.43+.11*cloud)
 }
 return {uniforms,update}
}

export const cloudProjection=`
 uniform sampler2D cloudField;
 uniform vec2 cloudRay;
 uniform float windTime,shadeStrength;
 float bankAt(vec2 p){
  vec2 drift=windTime*vec2(.97,-.22);
  return texture2D(cloudField,(p+drift)*vec2(.013,.017)+vec2(.13,.43)).r;
 }
 float penumbra(vec3 p){
  float veil=bankAt(p.xz+cloudRay*(21.-p.y));
  return shadeStrength*smoothstep(.495,.73,veil);
 }
`

// Curve the entire midrib around its attachment. A second, shorter wave
// travels to the tips. Depth and colour passes must use identical wind.
export function bendFronds(mesh,weather){
 const vertex=`
  attribute vec4 rootPhase;
  uniform float windTime,windForce;
  vec3 bendPalm(vec3 v,float u){
   vec3 origin=rootPhase.xyz;
   float phase=windTime*1.39+dot(origin.xz,vec2(.43,-.16))-.89*u;
   float gust=.72+.28*sin(.41*phase+.44*sin(.38*windTime));
   float a=windForce*gust*u*(.038+.075*sin(phase)+.037*sin(phase*2.07+rootPhase.w-1.34*u));
   vec3 axis=vec3(.221,0.,.97527);
   vec3 r=v-origin;
   vec3 bent=r*cos(a)+cross(axis,r)*sin(a)+axis*dot(axis,r)*(1.-cos(a));
   bent.y+=windForce*u*u*.061*sin(phase*3.01+rootPhase.w-2.3*u);
   return origin+bent;
  }`
 const mat=mesh.material
 mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:mat.map,alphaTest:mat.alphaTest,side:T.DoubleSide})
 for(const m of [mat,mesh.customDepthMaterial]){
  const before=m.onBeforeCompile
  m.onBeforeCompile=s=>{
   before.call(m,s)
   Object.assign(s.uniforms,weather)
   s.vertexShader=vertex+'\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    transformed=bendPalm(transformed,uv.x);`)
  }
 }
}

// Keep the common mesh materials used in other scenes untouched.
export function shadeGrove(parent,weather){
 const variants=new Map()
 parent.traverse(mesh=>{
  if(!mesh.isMesh)return
  const source=mesh.material
  if(source.isShaderMaterial||source.isMeshBasicMaterial)return
  if(!variants.has(source)){
   const m=source.clone(),before=source.onBeforeCompile,key=source.customProgramCacheKey()
   m.customProgramCacheKey=()=>key+'-lagoon'
   m.onBeforeCompile=s=>{
    before.call(source,s)
    Object.assign(s.uniforms,weather)
    s.vertexShader='varying vec3 coastPosition;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 worldPoint=vec4(transformed,1.);
      #ifdef USE_INSTANCING
       worldPoint=instanceMatrix*worldPoint;
      #endif
      coastPosition=(modelMatrix*worldPoint).xyz;`)
    s.fragmentShader=cloudProjection+'varying vec3 coastPosition;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=1.-penumbra(coastPosition)*vec3(.89,.78,.62);
      #include <opaque_fragment>`)
   }
   variants.set(source,m)
  }
  mesh.material=variants.get(source)
 })
 return variants
}

// Phase advances from open water towards negative shoreline distance.
// The first harmonic steepens the face, then the crest spills over the beach.
// x = height, y = shoreline advance, z = crest, w = phase.
export const surfProfile=`
 vec4 breaker(vec2 q,float s,float t,float rain){
  float phase=t*1.09+.21*q.y+.21*sin(.69*q.y+.43*t)+.35*sin(.73*t-.19*q.y);
  float run=.43+.118*sin(.55*t+.39*q.y)+.22*rain;
  float swash=run*(sin(phase)+.16*sin(2.*phase+.4))+.086;
  float a=phase+s*1.52;
  float crest=pow(.5+.5*sin(a),6.);
  float pulse=(.036*sin(a)+.062*crest+.017*sin(s*3.7+.3*q.y+1.73*t))*(1.+.48*rain);
  float h=mix(.123*swash,pulse,smoothstep(.0,1.57,s));
  h+=.016*sin(.78*q.y+2.6*s+t*1.76)*smoothstep(.12,2.1,s);
  return vec4(h,swash,crest,phase);
 }
`
