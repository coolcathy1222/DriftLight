import * as T from 'three'
import {random} from './detail.js'
import {refractLight} from './dive.js'
const {sin,cos,PI,sqrt}=Math,turn=PI*2
const V=(...args)=>new T.Vector3(...args),C=h=>new T.Color(h)

// Sweep a coloured surface around a growing axis, with welded radial seams.
function colony(grow){
 const pos=[],col=[],indices=[]
 function rings(n,m,sample){
  const start=pos.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<n;i++){
   const [p,c]=sample(j/m,turn*i/n)
   pos.push(...p);col.push(...c.toArray())
   if(j<m){
    const a=start+j*n+i,b=start+j*n+(i+1)%n
    indices.push(a,a+n,b,b,a+n,b+n)
   }
  }
 }
 grow(rings)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(indices);g.computeVertexNormals()
 return g
}

function fan(rings,far=false){
 const rand=random(792),bud=random(809)
 function sprig(start,angle,length,r,depth){
  const kink=rand()-.5,z=(rand()-.5)*length
  const end=V(sin(angle)*length,cos(angle)*length,z).add(start)
  rings(far?4:6,far?3:5,(u,a)=>{
   const p=start.clone().lerp(end,u)
   const width=r*(1-.43*u+.08*cos(12*u))*(u===1?.43:1)
   p.x+=cos(a)*cos(angle)*width+.13*kink*length*sin(PI*u)
   p.y-=cos(a)*sin(angle)*width
   p.z+=sin(a)*width
   const c=C(0xff3378).lerp(C(0xff6b39),.46+.4*sin(angle*5+p.y*3))
   c.lerp(C(0xffedb1),depth===0?u*u:.03).multiplyScalar(.44+.69*p.y)
   return [p.toArray(),c]
  })
  // Rounded polyp clusters break up the outer edge of the fan.
  if(!far&&depth<2){
   for(let j=0;j<4;j++){
    const f=.34+.21*j,theta=2.4*j+angle
    const center=start.clone().lerp(end,f)
    center.x+=r*cos(theta)+.13*kink*length*sin(PI*f)
    center.z+=r*sin(theta)
    const size=(.008+.01*bud())*(1+.43*f)
    rings(5,3,(u,a)=>{
     const w=size*sin(u*PI)
     const c=C(0xf35873).lerp(C(0xffdf9b),u)
     return [[center.x+w*cos(a),center.y-size*cos(PI*u),center.z+w*sin(a)],c]
    })
   }
  }
  if(!depth)return
  for(let sign of [-1,1]){
   const a=angle*.75+sign*(.21+.53*rand())
   sprig(start.clone().lerp(end,.82+rand()*.14),a,length*(.69+.18*rand()),r*.73,depth-1)
   if(!far&&depth===2)sprig(start.clone().lerp(end,.42),a+sign*.54,length*.42,r*.46,0)
  }
 }
 for(let i=far?-1:-2;i<=(far?1:2);i++)sprig(V(0,0,0),i*.56,.418,.054,far?2:3)
}
function anemone(rings){
 const rand=random(134)
 for(let i=0;i<51;i++){
  const a=i*2.39996,d=sqrt(i/51),h=.73+.32*rand()-.31*d
  rings(7,12,(f,v)=>{
   const u=f<.75?f*1.17:.8775+(f-.75)*.49
   const r=.049*(1.-.36*u)+.026*Math.exp(-((u-.918)**2)*358)
   const w=f===1?.003:r
   const x=cos(a)*(.46+.33*u)*d+.131*u*sin(a+4*u)
   const z=sin(a)*(.46+.33*u)*d+.07*u*cos(4*u+a)
   const c=C(0x572483).lerp(C(0xff5098),u).lerp(C(0xffbf85),T.MathUtils.smoothstep(u,.76,.94))
   return [[x+w*cos(v),h*u,z+w*sin(v)],c]
  })
 }
}
function scrolls(rings,far=false){
 for(let i=0;i<(far?5:8);i++){
  const a=i*2.4,w=.53-.021*i
  rings(far?19:48,far?3:5,(u,v)=>{
   const frill=.102*cos(6*v+a)+.043*sin(13*v+3*a)+.018*sin(21*v+a)
   const r=w*u*(1+.52*frill)
   const y=.081*i+.175*u*u+frill*u*.44+.11*cos(v-a)*u
   const c=C(0x392574).lerp(C(0xff7051),.5+.39*u).lerp(C(0xffc879),u**15)
   return [[.39*cos(a)+cos(v)*r,y,.39*sin(a)+sin(v)*r],c.multiplyScalar(.72+.036*i)]
  })
 }
}
function sponge(rings,far=false){
 const rand=random(73)
 for(let i=0;i<9;i++){
  const a=i*2.4,d=sqrt(i/9),h=.57+.53*rand()
  const form=[[.122,0],[.139,.31],[.11,.61],[.129,.85],[.156,.98],[.148,1],[.111,.983],[.093,.92],[.062,.72],[0,.65]]
  rings(far?9:22,form.length-1,(u,v)=>{
   const j=Math.round(u*(form.length-1)),[r,y]=form[j]
   const w=r*(1+.06*sin(6*v+a)+.04*sin(3*v+7*y))
   const c=C(0x631657).lerp(C(0xf071ea),y*y).lerp(C(0xffce8a),j===5?.94:j===4?.54:0)
   return [[d*(.41+.26*y)*cos(a)+w*cos(v),y*(h+.025*sin(v*4+a)),d*(.41+.26*y)*sin(a)+w*sin(v)],c.multiplyScalar(j>6?.097:1)]
  })
 }
}

export function gardens({coral,uniforms,floorY,rot,rock,limestone}){
 const rnd=random(997),types=[fan,scrolls,anemone,sponge].map(colony)
 const distant=[fan,scrolls,null,sponge].map(f=>f&&colony(rings=>f(rings,true)))
 const farRock=new T.IcosahedronGeometry(1,1)
 const mats=types.map((g,i)=>{
  const mat=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:26,specular:0x27334d})
  mat.onBeforeCompile=s=>{
   s.uniforms.drift=uniforms.time
   s.vertexShader='uniform float drift; varying vec3 local;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    local=position;
    `+(i===2?`
     float phase=drift*1.25+instanceMatrix[3].x+position.x*2.3;
     transformed.x+=.145*sin(phase+position.y*2.6)*position.y;
     transformed.z+=.11*cos(phase+position.y*2.)*position.y;
    `:''))
   s.fragmentShader='varying vec3 local;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 cells=(local.xz+local.y*vec2(.35,1.12))*42.;
    cells.x+=.5*mod(floor(cells.y),2.);
    float grain=length(fract(cells)-.5);
    float pore=1.-smoothstep(.032,.21,grain);
    float lip=exp(-43.*abs(grain-.26));
    float fade=1.-smoothstep(.32,.8,fwidth(cells.x)+fwidth(cells.y));
    diffuseColor.rgb*=1.+(.38*lip-.46*pore)*fade;
    float lum=.155+.085*mode+.012*night;
    totalEmissiveRadiance+=diffuseColor.rgb*lum;
    totalEmissiveRadiance+=vec3(.21,.115,.084)*pow(max(0.,vColor.g),3.)*(mode+.32*night);
   `)
  }
  refractLight(mat,uniforms,20+i)
  return mat
 })
 function plant(i,x,y,z,h,tint=0xffffff,az=0){
  coral.add((Math.abs(x)>4||z<-5||h<.65)&&distant[i]||types[i],tint,x,y,z,h,h,h,rot(.08*cos(x),az,.106*sin(z)),mats[i])
 }
 // Keep the sandy centre open. Offset the crowns on either side so they overlap in depth.
 for(const [x,z,r,i] of [
  [-2.84,.76,.83,1],[2.66,.92,.8,2],[-2.09,-.31,.74,2],[2.08,-.55,.73,1],
  [-3.28,-1.64,1.16,0],[3.51,-1.28,1.23,0],[-2.36,-3.3,1.06,1],
  [2.38,-3.57,1.02,3],[-2.71,-5.66,.85,3],[3.43,-6.81,1.3,1],
  [-1.65,-6.64,.68,0],[1.93,-7.5,.73,0],[-3.39,1.98,.85,3],[3.31,1.71,1,1]
 ]){
  const y=floorY(x,z)
  coral.add(rock,0x375877,x,y,z,r,r*.89,r,rot(.18,x,.22),limestone)
  plant(i,x,y+.67*r,z,r*(i===0?1.41:1.18),0xffffff,.16*sin(z))
  plant((i+1)%4,x-Math.sign(x)*r*.61,y+.36*r,z+.3*r,.62*r,0xffbbf3)
  plant(1,x+.2*r,y+.23*r,z+.71*r,.72*r,0x5dffff,1)
 }
 for(let j=0;j<74;j++){
  const x=(j%2?1:-1)*(3.96+rnd()*9),z=11-rnd()*31,r=.51+rnd()*1.09,y=floorY(x,z)
  coral.add(farRock,0x305678,x,y,z,r,r*.91,r,rot(.2,j,.3),limestone)
  const i=j%5===0?0:j%3===0?3:1
  plant(i,x,y+r*.56,z,r*(i===0?1.13:.87),[0xffd9eb,0x9cd4ff,0xffbe92][j%3],j)
 }
}
