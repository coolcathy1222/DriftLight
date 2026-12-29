import * as T from 'three'
import {random} from './detail.js'

const {sin,cos,PI}=Math
const turn=2*PI
// Build a shared plant mesh for each species. The fourth colour channel
// marks petals so that stem, pollen and leaves keep their own colours.
function plant(kind,far){
 const rnd=random(452+kind),pos=[],colors=[],tint=[]
 function triangle(a,b,c,shade,dye=0){
  for(const v of [a,b,c]){
   pos.push(...v);colors.push(...new T.Color(shade).multiplyScalar(.62+.53*v[1]).toArray());tint.push(dye)
  }
 }
 const grass=kind===0
 for(let i=0;i<(grass?5:far?1:5);i++){
  let a=turn*i*.382,h=grass?.5+.5*rnd():i?.31+i*.068:1
  let width=grass?.058:i?.064:.014
  let dx=sin(a)*width,dz=cos(a)*width
  let x=grass?(rnd()-.5)*.56:0,z=grass?(rnd()-.5)*.56:0
  let l=grass?.12+rnd()*.39:i?.32:0,y=grass||!i?0:h-.22
  let base=[x-dx,y,z-dz],edge=[x+dx,y,z+dz],tip=[x+cos(a)*l,h,z-sin(a)*l]
  let green=grass?0xffffff:i?0x82ac3e:0x73913c
  if(!far){
   let m=[x+cos(a)*l*.29-dx*.75,(h+y)*.5,z-sin(a)*l*.29-dz*.75]
   triangle(base,edge,m,green,grass?1:0)
   triangle(m,edge,tip,green,grass?1:0)
   if(!grass&&!i){
    const n=[-.013,.52,0],t=[-.009,1,0]
    triangle([.013,0,0],[-.013,0,0],n,green)
    triangle(n,tip,[.013,0,0],green);triangle(n,t,tip,green)
   }
  }else triangle(base,edge,tip,green,grass?1:0)
 }
 if(!grass){
  const count=far?6:kind===1?8:kind===2?12:5,rad=kind===1?.158:kind===2?.122:.105
  // Tilt the whole corolla so blooms present a range of profiles.
  const tilt=kind===1?.78:kind===2?.54:.39
  function point(a,r,y){
   return [cos(a)*r,1+cos(tilt)*y-sin(tilt)*sin(a)*r,sin(tilt)*y+cos(tilt)*sin(a)*r]
  }
  for(let j=0;j<count;j++){
   let a=turn*j/count,da=PI/count,r=rad*(.91+.15*rnd()),h=r*(kind===3?.67:.23+.14*rnd())
   const root=point(a,0,0),l=point(a-da*.86,r*.83,h),t=point(a,r,h*1.15),b=point(a+da*.86,r*.83,h)
   if(far){
    triangle(root,l,b,0xffffff,1)
   }else{
    let m=point(a,r*.6,h*.23),u=point(a-da*.46,r,h*1.08),v=point(a+da*.46,r,h*.98)
    triangle(root,l,m,0xe4b5ce,1);triangle(m,l,u,0xfff9ff,1)
    triangle(m,u,t,0xffffff,1);triangle(m,t,v,0xffffff,1)
    triangle(m,v,b,0xfff9f2,1);triangle(m,b,root,0xffd8ea,1)
   }
   triangle(point(a-da,r*.262,.012),point(a+da,r*.262,.012),point(a,0,.037),j%2?0xffbe25:0xff941a)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('dye',new T.Float32BufferAttribute(tint,1))
 geo.computeVertexNormals()
 return geo
}
export function flowers(scene,env,frost,H,path,clearing){
 const wind={value:.8},gust={value:0}
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const depth=new T.MeshDepthMaterial({side:T.DoubleSide,depthPacking:T.RGBADepthPacking})
 // Share the deformation between main and shadow passes.
 function bend(shader){
  Object.assign(shader.uniforms,{tWind:env.time,wind,gust})
  shader.vertexShader='uniform float tWind, wind, gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec2 root=instanceMatrix[3].xz;
   float pulse=sin(root.x*1.28+root.y*.72-tWind*2.8+.5*sin(root.y*1.4+tWind));
   float lean=(.12+.22*pulse+.066*sin(tWind*4.6+5.7*root.y+root.x))*wind+gust*.39;
   // Cap bending at the calyx to translate the flower head as one piece.
   float bend=position.y*position.y;
   #ifdef BLOOM
    if(position.y>.84)bend=1.;
   #endif
   vec3 offset=vec3(lean,-.52*lean*lean,.085*wind*cos(2.*tWind+root.y));
   transformed+=offset*mat3(instanceMatrix)*bend;
   #ifdef USE_COLOR
    vColor*=1.+wind*(.16*smoothstep(-.22,.38,pulse)-.14);
   #endif
  `)
 }
 depth.onBeforeCompile=bend
 mat.onBeforeCompile=s=>{
  bend(s)
  Object.assign(s.uniforms,{frost,night:env.night,dusk:env.dusk,cloud:env.cloud})
  s.vertexShader='attribute float dye; varying float translucency; uniform float frost;\n'+s.vertexShader.replace('#include <color_vertex>',`
   translucency=dye*smoothstep(.25,.98,position.y);
   vColor=color*mix(vec3(1.),instanceColor,dye);
   #ifndef BLOOM
    vColor*=mix(vec3(.39,.51,.49),vec3(1.24,1.13,.84),smoothstep(.1,.88,position.y));
   #endif
   vColor=mix(vColor,vec3(.83,.89,1.),frost*.85*translucency);
  `)
  s.fragmentShader='varying float translucency; uniform float night,dusk,cloud;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float backlit=(1.-night)*(1.-cloud)*(.16+.32*dusk);
    outgoingLight+=diffuseColor.rgb*(.023+translucency*backlit*vec3(1.,.72,.45));
    #include <opaque_fragment>
  `)
 }
 const rnd=random(92832),obj=new T.Object3D()
 const lists=Array.from({length:8},()=>[])
 const pink=[0xffbfd6,0xff669b,0xfc4387,0xff9dad,0xfff3e5,0xff79ac,0xfcbddd,0xff5276]
 const green=[0x628d36,0x90ae48,0x5c923d,0xabbb49,0x477737]
 for(let i=0;i<77100;i++){
  let x=rnd()*42-21,z=rnd()*36-23
  const far=Math.abs(x)>10||z<-6||z>8
  const edge=Math.abs(x-path(z))-.69+.08*sin(z*8+x*4)
  if(edge<-.09||clearing(x,z))continue
  let mass=.5+.21*sin(x*1.35+z*.7)+.18*cos(z*1.67-x*.52)+.11*sin(x*2+z*3)
  let kind=0,c,h
  if(i<30500){
   h=(.18+.28*rnd())*(.78+mass*.48)
   c=green[Math.floor(rnd()*5)]
  }else{
   if(edge<.045||rnd()>.045+mass*mass*.76)continue
   const patch=cos(x*.93+z*.91)+sin(z*.6-x*1.27)+rnd()*1.83
   kind=patch<-.29?3:patch<.32||rnd()<.16?2:1
   c=kind===2?0xfff5ea:kind===3?0xffba14:pink[Math.floor(rnd()*pink.length)]
   h=(kind===1?.51:kind===2?.45:.36)+.16*mass+.28*rnd()
  }
  if(edge<.14)h*=.58+edge*2.9
  const size=h*(far?1.45:1)
  obj.position.set(x,H(x,z)-.024,z)
  obj.rotation.set(.17*(rnd()-.5),turn*rnd(),.35*(rnd()-.5))
  obj.scale.set(size,h,size);obj.updateMatrix()
  lists[kind+(far?4:0)].push(obj.matrix.clone(),new T.Color(c))
 }
 const bloom=mat.clone(),silhouette=depth.clone()
 bloom.defines={BLOOM:1};silhouette.defines={BLOOM:1}
 bloom.onBeforeCompile=mat.onBeforeCompile;silhouette.onBeforeCompile=bend
 const meshes=lists.map((list,j)=>{
  const m=new T.InstancedMesh(plant(j%4,j>=4),j%4?bloom:mat,list.length/2)
  m.customDepthMaterial=j%4?silhouette:depth
  for(let i=0;i<list.length;i+=2){
   m.setMatrixAt(i/2,list[i]);m.setColorAt(i/2,list[i+1])
  }
  m.receiveShadow=true
  scene.add(m)
  return m
 })
 return (level,burst,quality,dt)=>{
  wind.value+=([0,.36,.95][level]-wind.value)*(1-Math.exp(-3*dt))
  gust.value=burst
  meshes.forEach((m,i)=>{
   m.castShadow=i<4&&(i!==0||quality===2)
   m.count=quality===0?Math.floor(m.instanceMatrix.count*(i%4===0?.7:.79)):m.instanceMatrix.count
  })
 }
}
