import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {random} from './detail.js'

// The north quay is viewed over the handrail from the moving carriage.
export function waterfront({scene,group,batch,env,V,forestMat,pinePlane}){
 const town=group(scene,0,0,54)
 const rnd=random(3257)
 const {box,add,line,orb,light,done}=batch(town)
 const cube=new T.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,2,.15),up=V(0,1,0)
 const bronze=0xb17c5d,slate=0x35435d,cream=0xffdfae
 const lamp=new T.MeshBasicMaterial()
 const glass=new T.MeshPhongMaterial({shininess:51,specular:0x798196})
 // Use local coordinates in metres so neighbouring towers have the same storey
 // height. Filter the window grid in screen space at small scales.
 glass.onBeforeCompile=s=>{
  Object.assign(s.uniforms,env)
  s.vertexShader='varying vec3 facade,wall,blockOrigin;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    facade=position*vec3(instanceMatrix[0].x,instanceMatrix[1].y,instanceMatrix[2].z);
    wall=normal;blockOrigin=instanceMatrix[3].xyz;`)
  s.fragmentShader=`varying vec3 facade,wall,blockOrigin;
    uniform float night,dusk,cloud;uniform vec3 rim,midC;
    float randomPane(vec2 c){vec3 v=fract(c.xyx*.131);v+=dot(v,v.yzx+13.71);return fract((v.x+v.y)*v.z);}
    `+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(abs(wall.y)<.5){
     float y=facade.y+blockOrigin.y;
     float id=blockOrigin.x+blockOrigin.z*4.;
     float x=facade.x+facade.z;
     vec2 grid=vec2(x*(2.32+.64*fract(abs(id))),y*1.45);
     vec2 aa=min(vec2(.45),.46*fwidth(grid));
     vec2 f=abs(fract(grid)-.5);
     vec2 pane=1.-smoothstep(vec2(.375,.322)-aa,vec2(.375,.322)+aa,f);
     float suite=randomPane(vec2(floor(grid.x*.31),floor(grid.y))+floor(31.*id));
     float lit=.62*randomPane(floor(grid)+floor(31.*id))+.38*suite;
     float h=smoothstep(1.,17.,y);
     float band=.5+.5*sin(1.73*x+id+.39*y);
     vec3 sky=mix(rim,midC,.16+.72*h)*(.105+.32*band);
     vec3 windows=mix(outgoingLight*.72,sky,.43+.31*h);
     vec3 lightColor=mix(vec3(1.,.58,.24),vec3(.43,.8,1.),step(.7,randomPane(vec2(id,floor(grid.y)))));
     windows+=lightColor*smoothstep(.54,.77,lit)*(.04+.67*dusk+1.17*night)*(.33+lit*.68);
     outgoingLight=mix(outgoingLight*.63,windows,pane.x*pane.y);
     float glint=pow(.5+.5*cos(.73*x+id+.077*y),14.);
     outgoingLight+=vec3(1.,.71,.44)*glint*(.035+.18*dusk)*(1.-cloud)*(1.-night);
     outgoingLight+=vec3(.033,.026,.03)*(1.-night)*smoothstep(.4-aa.y,.4+aa.y,f.y);
     outgoingLight=mix(outgoingLight,midC,(.03+.17*(1.-h)+.19*cloud+.008*blockOrigin.z));
    }
    #include <opaque_fragment>`)
 }
 const shapes=[[-29,5,8,10],[-24,3.8,5,13],[-20,5.4,10,7],[-17,3.7,5,13],[-13,3.2,2,9],[-10,4.1,8,20],[-6,3.2,3,12],[-3,3.8,10,13],[.4,3.7,5,8],[4.1,4.7,9,24],[8,3.8,4,14],[12,3.28,8,18],[15,4.1,3,9],[19,5.5,9,13],[23,3.3,4,10],[27,4.5,8,8]]
 for(let [i,[x,w,z,h]] of shapes.entries()){
  const color=[0x748aa5,0x586282,0x947b86,0x4c7186,0x847798][i%5],d=3.4+rnd()*1.8
  const curved=i===3||i===9||i===12, fins=i===5||i===11
  const tiers=curved||i%4===0?1:fins?3:2
  let y=.84
  for(let k=0;k<tiers;k++){
   const level=tiers===1?h:k===0?h*.78:h*.22/(tiers-1),W=w*(1-.16*k),D=d*(1-.19*k)
   if(curved){
    // Round the footprint without squashing the tower's crown.
    const storeys=Math.ceil(level/4)
    for(let j=0;j<storeys;j++){
     const floor=level/storeys
     add(round,color,x,y+floor*(j+.5),z,W,floor,D,null,glass)
     add(round,slate,x,y+floor*j,z,W+.05,.27,D+.05)
     add(round,0x93efff,x,y+floor*j+.14,z,W+.04,.063,D+.04,null,lamp)
    }
    y+=level
    add(round,slate,x,y,z,W+.22,.51,D+.22)
    add(round,0x98efff,x,y+.28,z,W,.11,D,null,lamp)
    break
   }
   box(color,x,y+level/2,z,W,level,D,glass)
   if(fins)for(let j=-2;j<=2;j++){
    const X=x+j*W*.155
    box(bronze,X,y+level/2,z-D/2,.096,level+.38,.217)
    if(j%2===0)box(0xffca7c,X,y+level/2,z-D/2-.115,.04,level+.29,.019,lamp)
   }
   for(let side of [-1,1]){
    box(0xabb7c1,x+side*(W/2-.073),y+level/2,z-D/2,.128,level,.113)
    if(i%3===1)box(0xffbe6f,x+side*(W/2-.064),y+level/2,z-D/2-.061,.048,level,.028,lamp)
   }
   y+=level
   box(slate,x,y,z,W+.17,.186,D+.17)
   box(i%3?0xffd297:0xa4f4ff,x,y-.123,z,W+.094,.048,D+.094,lamp)
  }
  box(slate,x,y+.26,z,w*.41,.55,d*.38)
  if(i===9){
   for(let j=0;j<3;j++){
    add(round,slate,x,y+.48,z,w*(.73-.16*j),.94,d*(.73-.16*j))
    add(round,0x98efff,x,y+.94,z,w*(.73-.16*j),.125,d*(.73-.16*j),null,lamp)
    y+=.98
   }
  }
  if(h>15){
   line(cream,[x,y,z],[x,y+2.45,z],.048);light(x,y+2.45,z,.094)
   if(fins)for(let s of [-1,1])line(bronze,[x+s*w*.284,y,z],[x,y+1.86,z],.092)
  }
 }
 // The curving sea wall, terraces and trees break up the waterline.
 box(0x55657a,0,.08,8.7,63,1.35,22)
 const shore=x=>-5.2+.0026*x*x+.49*Math.cos(x*.38)
 for(let x=-32;x<=32;x++){
  const z=shore(x)
  box(0x646074,x,.11,z*.5+.12,1.012,1.27,-z+1.65)
  box(0xb89277,x,.783,z*.5+.12,1.017,.143,-z+1.76)
  for(let h of [.2,.59])box(0x978178,x,h,z-.727,1.02,.094,.12)
  if(x%2===0){
   line(slate,[x,.78,z-.51],[x,2.07,z-.51],.032)
   orb(slate,x,2.21,z-.51,.168,.07,.168)
   light(x,2.111,z-.51,.093)
  }
  if((x%3===1||x%3===-2)&&Math.abs(x+1)>2&&x!==16&&x!==-20){
   line(bronze,[x,.83,z+.24],[x,2.29,z+.24],.09)
   for(let i=0;i<7;i++)orb([0x638660,0x416951,x%2?0xbc7449:0x95a257][i%3],x+.47*Math.cos(i*2.4),1.62+i*.129+.18*Math.sin(x),z+.29+.41*Math.sin(i*2.4),.426,.47,.42)
  }
 }
 for(let i=0;i<70;i++){
  const x=rnd()*64-32,z=rnd()*13+2,h=2+rnd()*5
  add(pinePlane,0x8ed4bd,x,.6,z,h*.54,h,1,new T.Quaternion().setFromAxisAngle(up,.33*Math.sin(i)),forestMat)
 }
 for(let i=-8;i<=8;i++){
  if(i===-5||i===2)continue
  const x=i*3.6,z=shore(x)+2.31,h=1.7+rnd()*2.32,w=2.68+rnd()*.46
  const tile=[0x934b49,0x386377,0x635476,0x6b4650][(i+8)%4]
  box([0xbd8161,0xd7aa82,0x72898e,0xc48679][(i+8)%4],x,.82+h/2,z,w,h,2.34)
  const top=.82+h
  for(const side of [-1,1]){
   add(cube,tile,x,top+.41,z+side*.69,w+.34,.18,1.74,new T.Quaternion().setFromAxisAngle(V(1,0,0),side*.588))
   box(cream,x+side*(w/2-.034),.87+h/2,z-1.175,.085,h,.083)
  }
  box(cream,x,top+.88,z,w+.36,.08,.15)
  box(bronze,x-.97,top+.74,z-.18,.288,1.07,.36)
  for(let j=-1;j<=1;j++){
   box(slate,x+j*.84,1.45,z-1.18,.77,1.25,.07)
   box(j===0?0xffcc81:0xffae61,x+j*.84,1.49,z-1.23,.665,.94,.05,lamp)
   box(slate,x+j*.84,1.49,z-1.27,.042,1.03,.04)
   for(let k=0;k<2&&2.76+k*.94<top;k++){
    box(slate,x+j*.84,2.66+k*.94,z-1.18,.55,.68,.08)
    if(rnd()>.22)box(0xffc782,x+j*.84,2.66+k*.94,z-1.238,.398,.51,.056,lamp)
   }
  }
  for(let j=-4;j<=4;j++)add(cube,j%2?cream:tile,x+j*.313,2.113,z-1.41,.314,.108,.62,new T.Quaternion().setFromAxisAngle(V(1,0,0),-.31))
  for(let j=-4;j<=4;j++)light(x+j*.336,top-.08,z-1.22,.043)
 }
 for(const x of [-24,-8.6,7.9,23.7]){
  const z=shore(x)
  box(0x865d49,x,.55,z-2.9,1.41,.24,5.4)
  for(let s of [-1,1])for(let j=1;j<=5;j++){
   box(0x69443e,x+s*.65,.21,z-j,.125,1.3,.125)
   if(j===5)light(x+s*.65,.98,z-j,.082)
  }
 }
 // A pair of lateen rigs moored just offshore.
 const sail=new T.BufferGeometry()
 sail.setAttribute('position',new T.Float32BufferAttribute([0,.14,0, 1.51,.27,0, 0,3.27,0, -.12,.36,0, -.21,2.91,0, -1.14,.4,0],3))
 sail.computeVertexNormals()
 const canvas=new T.MeshPhongMaterial({side:T.DoubleSide})
 for(const [x,z,r] of [[-15,-12,.88],[12.5,-9,.62]]){
  const q=new T.Quaternion().setFromAxisAngle(up,x*.034)
  add(cube,slate,x,.12,z,3.46*r,.38*r,.85*r,q)
  add(cube,cream,x,.32*r,z,3.6*r,.092,.97*r,q)
  line(bronze,[x,.25,z],[x,3.91*r,z],.042)
  add(sail,cream,x,.33*r,z,r,r,r,q,canvas)
  light(x,3.91*r,z,.075)
 }
 done()
 return (night,dusk,cloud)=>{
  lamp.color.setScalar(.24+.47*dusk+.81*night+.08*cloud)
 }
}
