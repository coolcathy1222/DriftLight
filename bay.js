import * as T from 'three'
import {random,timber} from './detail.js'

const {PI,sin,cos,pow}=Math,turn=PI*2
// The sand mesh and the shoreline shader use the same signed distance.
export const bayProfile=`
 float shoreline(vec2 p){
  float u=clamp(p.y+10.,-68.,62.);
  return p.x-(.91-.011*u*u+.15*sin(.67*p.y));
 }
`
export function makeBay({parent,batch,paint,env,C,common}){
 const rnd=random(7139)
 const sand=(x,z)=>Math.min(1.08,(.91-.011*(z+10)**2+.15*sin(.67*z)-x)*.123)
 const b=batch(parent),{box,orb,line,add}=b
 const rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
 const wood=new T.MeshPhongMaterial({map:timber(paint),shininess:9})
 const trunk=new T.MeshLambertMaterial({map:timber(paint,true)})
 const lamp=new T.MeshBasicMaterial()
 const beam=0x815036,teak=0xbb8053,honey=0xe0aa6b
 const plank=new T.BoxGeometry()
 // Narrow planks step down from the bungalow to the beach.
 const path=t=>[-5.37+2.66*t-.42*sin(t*turn),-3.03+9.32*t]
 for(let j=0;j<58;j++){
  const t=j/47,[x,z]=path(t),[x1,z1]=path(t+.003)
  const y=sand(x,z)+.32,a=Math.atan2(x1-x,z1-z)
  add(plank,[0xb78d6b,0xb58762,0xcd9f76][j%3],x,y,z,1.45,.084,.184/cos(a),rot(.063,a,.059),wood)
  for(const side of [-1,1]){
   const px=x+.676*side*cos(a),pz=z-.676*side*sin(a)
   add(plank,beam,px,y-.107,pz,.095,.145,.22/cos(a),rot(0,a,0),wood)
   if(j%7===3){
    line(teak,[px,y-.59,pz],[px,y+.34,pz],.052,wood)
    line(0x694333,[px,y+.26,pz],[px,y+.296,pz],.057)
   }
   orb(0x523e32,px,y+.049-.035*side,pz,.012,.008,.012)
  }
 }
 // Bundles of rushes with a ragged hem and shorter highlights at each seam.
 const thatch=paint(512,256,(c,w,h)=>{
  c.fillStyle='#a67343';c.fillRect(0,0,w,h)
  for(let i=0;i<6900;i++){
   const x=rnd()*w,y=rnd()*h*1.4-90
   c.strokeStyle=['#ffc88385','#6035148a','#ffe4a695','#613a2050'][i%4]
   c.lineWidth=rnd()*2+.3
   c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd()*5-2.5,y+15+78*rnd());c.stroke()
  }
 })
 thatch.wrapS=T.RepeatWrapping;thatch.repeat.x=4
 const straw=new T.MeshLambertMaterial({map:thatch,side:T.DoubleSide})
 function canopy(x,y,z,r,h,n){
  const N=n*24,pts=[],uv=[],indices=[]
  for(let i=0;i<=N;i++){
   const a=i/N*turn,fray=rnd()
   const q=1+.026*cos(n*a)+.017*fray
   for(let j=0;j<=4;j++){
    const u=j/4,R=r*(.057+u*.943)*q
    pts.push(x+R*cos(a),y+h*(1-pow(u,.71))-(j===4?.024+.089*fray:0),z+R*sin(a))
    uv.push(i/N,1-u)
    const k=5*i+j
    if(i&&j)indices.push(k-6,k-5,k,k-6,k,k-1)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  parent.add(new T.Mesh(geo,straw))
  orb(teak,x,y+h,z,r*.091,h*.092,r*.091)
  for(let i=0;i<n;i++){
   const a=turn*i/n
   line(beam,[x,y+h*.77,z],[x+.89*r*cos(a),y+.04,z+.89*r*sin(a)],.026)
  }
 }
 const hx=-5.64,hz=-6.9,base=1.24
 for(let j=-10;j<=10;j++)box(teak,hx+j*.187,base,hz,.18,.113,4.04,wood)
 for(const s of [-1,1]){
  for(const t of [-1,1]){
   const x=hx+s*1.8,z=hz+t*1.84
   box(beam,x,1.94,z,.14,3.35,.14,wood)
   for(const y of [1.13,2.11,3.22])box(honey,x,y,z,.178,.061,.173)
  }
  for(const y of [1.09,1.44,2.07,3.43])box(beam,hx+s*1.82,y,hz,.123,.112,4.02,wood)
  for(let i=0;i<21;i++)box(teak,hx+s*1.82,1.75,hz-1.78+i*.177,.046,.67,.047)
  for(const y of [1.14,1.43,2.07,3.41])box(teak,hx+s*1.19,y,hz+1.93,1.19,.11,.095,wood)
  for(let i=0;i<7;i++)box(teak,hx+s*(.675+i*.18),1.74,hz+1.93,.043,.65,.046)
  for(let i=0;i<21;i++)box(i%3?teak:0xa56946,hx+s*1.56,2.34,hz-1.76+i*.117,.13,2.16,.114,wood)
  box(0x2d2729,hx+s*.831,2.34,hz+.61,1.36,2.11,.133)
  for(let j=-4;j<=4;j++)box(0xffcc7f,hx+s*.85+j*.12,2.38,hz+.69,.1,1.35,.054,lamp)
  for(const y of [1.68,2.38,3.06])box(beam,hx+s*.85,y,hz+.74,1.2,.063,.046)
 }
 box(beam,hx,2.36,hz-1.69,3.36,2.23,.24,wood)
 for(let j=0;j<6;j++)box(teak,hx,base-.056-j*.092,hz+2.16+j*.277,1.31,.107,.298,wood)
 canopy(hx,3.44,hz,2.94,1.46,8)
 const inside=new T.PointLight(0xffa24c,0,6)
 inside.position.set(hx,2.52,hz+1.39);parent.add(inside)
 function lounger(x,z,a){
  const y=sand(x,z)+.204
  const point=(u,v,w)=>[x+u*cos(a)+w*sin(a),y+v,z-u*sin(a)+w*cos(a)]
  for(const side of [-1,1]){
   const u=side*.337
   for(const k of [-.51,.59])line(beam,point(u,-.421,k),point(u,0,k),.041)
   line(beam,point(u,0,-.84),point(u,0,1.06),.046)
   line(teak,point(u,.047,-.28),point(u,.49,-.91),.042)
  }
  add(plank,0xfff7dd,...point(0,.066,.39),.649,.092,1.31,rot(0,a,0))
  add(plank,0xf8f0dc,...point(0,.304,-.57),.649,.094,.805,rot(.607,a,0))
  add(plank,0x61c2bd,...point(0,.119,.717),.668,.016,.33,rot(0,a,0))
 }
 for(const [x,z] of [[-2.63,-1.29],[-1.39,-7.07],[-1.52,-12.25]]){
  const y=sand(x,z)
  line(teak,[x,y-.1,z],[x,y+1.82,z],.039,wood)
  canopy(x,y+1.65,z,1.01,.53,10)
  lounger(x-.56,z+.77,.99);lounger(x+.42,z-.49,1.01)
 }
 const leaves=[],colors=[]
 function tri(a,b,c,col){
  leaves.push(...a,...b,...c)
  for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b)
 }
 // Separate curved leaflets let sunlight through the canopy.
 function palm(x,z,h,slope,close){
  const y=sand(x,z)-.14
  let p=[x,y,z]
  for(let i=1;i<=14;i++){
   const u=i/14,q=[x+h*slope*(1-(1-u)**1.44),y+h*u,z-.56*u*u]
   line(i%2?0x926548:0xaa8460,p,q,h*(.025-.012*u),trunk)
   p=q
  }
  for(let j=0;j<14;j++){
   const L=h*(.32+rnd()*.2),a=j*2.4+x,arc=h*(.096+.076*rnd()),fall=h*(.38-j*.036)
   const at=(u,w)=>[p[0]+cos(a)*L*u-w*sin(a),p[1]+arc*sin(PI*u)-fall*u*u-Math.abs(w)*(.74+.91*u),p[2]+sin(a)*L*u+w*cos(a)]
   const tint=C([0x4e8328,0x709330,0x59782b,0x9bad46,0x40763b][j%5])
   const count=close?34:13
   for(let i=0;i<count;i++){
    const u=i/count,v=u+.99/count
    for(const s of [-1,1]){
     const width=s*L*(.048+.078*sin(PI*u))*(.8+.35*rnd())
     const c=tint.clone().multiplyScalar(.59+.65*rnd())
     const end=at(u+.092,width)
     tri(at(u,0),at(v,0),end,c)
     tri(at(v,0),at(v+.084,width*.92),end,c)
    }
   }
  }
  for(let i=0;i<5;i++)orb(0x756222,p[0]+.128*cos(i*2),p[1]-.24,p[2]+.12*sin(i*2),.116,.14,.114)
 }
 for(const [x,z,h,slope] of [[-6.81,1.4,6.37,.34],[-7.8,-2.31,7.99,.17],[-8.66,-5,7.8,.18],[-5.41,-10.2,6.59,.4],[-5.3,-15,6.24,.51],[-7.7,-18,5.7,.38],[-9.2,-13,6,.07],[-7.64,-8.7,6,.22]])palm(x,z,h,slope,true)
 for(let i=0;i<23;i++)palm(-9.6-6*rnd(),4.2-rnd()*27,3.4+rnd()*4.41,rnd()*.57-.19,false)
 // Low wind-swept shrubs soften the line between the grove and the sand.
 for(let j=0;j<74;j++){
  const z=4.1-rnd()*24,x=z> -3?-6.33+.32*cos(z):z< -10?-4.28+.33*sin(z):-8.69
  const h=.18+.57*rnd(),y=sand(x,z)
  for(let i=0;i<8;i++){
   const a=i*2.4+j,tip=[x+h*cos(a),y+h*(.68+rnd()*.56),z+h*sin(a)]
   const p=[x,y,z],m=[x+.59*h*cos(a),y+1.03*h,z+.59*h*sin(a)]
   for(const sign of [-1,1]){
    const side=[m[0]-.17*h*sin(a)*sign,m[1]-.077*h,m[2]+.17*h*cos(a)*sign]
    const c=C([0x6c9c37,0x347036,0x8aab3c,0x42864e][i%4])
    tri(p,m,side,c);tri(m,tip,side,c)
   }
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(leaves,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
 parent.add(new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})))
 const bush=new T.IcosahedronGeometry(1,1)
 const foliage=new T.MeshLambertMaterial()
 foliage.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 leafP;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    leafP=position+instanceMatrix[3].xyz;`)
  s.fragmentShader=common+'varying vec3 leafP;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float leaf=fb(leafP.xy*14.+leafP.z*7.);
    diffuseColor.rgb*=.41+1.48*leaf;
    diffuseColor.rgb+=vec3(.19,.22,.018)*smoothstep(.64,.85,leaf);`)
 }
 for(let i=0;i<440;i++){
  const z=6-rnd()*34,x=-8.12-6*rnd()+1.37*sin(.49*z)+(z< -10?1.99:0)
  const r=.29+rnd()*.79
  add(bush,[0x55742a,0x356334,0x789642,0x477337][i%4],x,sand(x,z)+r*.59,z,r,r*(.58+.52*rnd()),r,null,foliage)
 }
 for(let i=0;i<283;i++){
  const x=-5+6*rnd(),z=5-20*rnd(),y=sand(x,z)
  if(y<.03)continue
  const r=.009+.023*rnd()
  orb(i%2?0xe0be93:0xfff8ee,x,y+.005,z,r,.012,r*.68)
 }
 b.done()
 karst({parent,env,common})
 return ()=>{
  const night=env.night.value,dusk=env.dusk.value
  lamp.color.setScalar(.23+.51*dusk+1.65*night)
  inside.intensity=night*4.3+dusk*1.3
 }
}

// Limestone buttresses, grooved rock and overgrown ledges share one mesh.
function karst({parent,env,common}){
 const v=[],ix=[],cover=[],rnd=random(889)
 for(const [x,z,r,h] of [[-14,-24,6.3,6.1],[-17,-32,10,8.1],[-9,-37,6.3,7.64],[-5,-41,5.44,9.32],[1.1,-45,4.57,7.17],[10,-62,1.85,2.5],[11,-148,14,6],[42,-87,6,4.6],[57,-99,11.7,8.97],[65,-97,7.43,6.51],[109,-58,13,11],[-20,9,11,7],[-23,21,16,11],[12,79,16,7],[59,34,10,8]]){
  const N=80,M=21,first=v.length/3
  for(let i=0;i<=N;i++){
   const a=i/N*turn,f=.047*sin(6*a+x)+.051*sin(11*a)+.027*cos(22*a+z)
   for(let j=0;j<=M;j++){
    const u=j/M,ledge=.05*sin(23*u+.4*cos(a*11))*(1-u)
    const d=r*pow(1-u*u,.32)*(1+f+.11*cos(a*3+z)+ledge+.029*rnd())
    v.push(x+d*cos(a),-.54+(h+.54)*u*(1+sin(a*7+z)*.04*(1-u)+.017*rnd()),z+.79*d*sin(a))
    cover.push(u)
    const k=first+i*(M+1)+j
    if(i&&j)ix.push(k-M-2,k-M-1,k,k-M-2,k,k-1)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));geometry.setAttribute('elev',new T.Float32BufferAttribute(cover,1))
 geometry.setIndex(ix);geometry.computeVertexNormals()
 const mat=new T.ShaderMaterial({uniforms:env,side:T.DoubleSide,
  vertexShader:`attribute float elev;varying vec3 p,N;varying float h;
   void main(){p=position;N=normal;h=elev;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:common+`varying vec3 p,N;varying float h;
   uniform vec3 sun,rim,midC;uniform float night,dusk,cloud;
   void main(){
    vec2 q=vec2(p.x+p.z*.61,p.y);
    float leaf=fb(q*3.8)+.12*n(q*14.);
    float groove=fb(q*vec2(3.4,.32))+.17*n(q*vec2(16.,1.8));
    vec3 rock=mix(vec3(.048,.066,.085),vec3(.54,.433,.365),smoothstep(.18,.91,groove));
    float forest=smoothstep(.58,.81,h+.52*(leaf-.5)+.29*(groove-.54)+.1*N.y);
    forest=max(forest,1.-smoothstep(.01,.21,h+.31*(leaf-.57)));
    vec3 color=mix(rock,mix(vec3(.006,.054,.029),vec3(.21,.39,.072),smoothstep(.24,.96,leaf)),forest);
    vec3 normal=normalize(N);
    float light=dot(normal,normalize(vec3(.67,.68,.38)));
    color*=.37+.9*max(.0,light)+.24*leaf;
    color*=.57+.43*smoothstep(.0,.47,p.y);
    float d=distance(cameraPosition,p);
    vec3 haze=mix(midC,rim,.32);
    color=mix(color,haze,1.-exp(-d*(.0044+.000018*d+.012*cloud)));
    color*=mix(vec3(1.),vec3(.98,.61,.64),.68*dusk);
    color*=1.-night*.91-cloud*.28*(1.-night);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 })
 const cliffs=new T.Mesh(geometry,mat)
 parent.add(cliffs)
}
