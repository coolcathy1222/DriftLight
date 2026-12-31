import {bendFronds,shadeGrove,cloudProjection} from './surf.js'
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
export function makeBay({parent,batch,paint,env,C,common,weather}){
 const rnd=random(7139)
 const sand=(x,z)=>Math.min(1.08,(.91-.011*(z+10)**2+.15*sin(.67*z)-x)*.123)
 const b=batch(parent),{box,orb,line,add}=b
 const rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
 const wood=new T.MeshPhongMaterial({map:timber(paint),shininess:9})
 const glass=new T.MeshPhongMaterial({color:0x496168,emissive:0xffae5d,shininess:68})
 glass.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 pane;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pane=(instanceMatrix*vec4(position,1.)).xyz;`)
  s.fragmentShader=common+'varying vec3 pane;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float sky=smoothstep(2.16,2.41,pane.y+.19*fb(pane.xy*6.));
    float drape=smoothstep(.52,1.,abs(pane.x+5.64)+.09*cos(39.*pane.x));
    outgoingLight*=.54+.57*sky+.4*drape;
    outgoingLight+=diffuseColor.rgb*.29*sky;
    #include <opaque_fragment>`)
 }
 const lamp=new T.MeshBasicMaterial()
 const beam=0x815036,teak=0xbb8053,honey=0xe0aa6b
 // Sun-bleached decking, with lengthwise fibres and darkened end grain.
 const boards=new T.MeshPhongMaterial({map:wood.map,shininess:7})
 boards.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 board;varying float plankId;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   board=position;plankId=float(gl_InstanceID);`)
  s.fragmentShader=common+'varying vec3 board;varying float plankId;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 q=vec2(board.x,board.z+plankId*1.86);
   float fibre=fb(q*vec2(5.,46.)+vec2(.0,1.8*sin(q.x*4.+q.y)));
   float knots=fb(q*vec2(3.,6.));
   float wear=smoothstep(.21,.52,abs(board.x));
   diffuseColor.rgb*=.53+.72*fibre+.37*knots-.23*wear;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.48,.39,.298),.22*knots);
   diffuseColor.rgb*=1.-.41*smoothstep(.43,.51,abs(board.z));`)
 }
 const plank=new T.BoxGeometry()
 // Narrow planks step down from the bungalow to the beach.
 const path=t=>[-5.64+2.74*t-.32*sin(t*turn),-3.03+9.32*t]
 for(let j=0;j<58;j++){
  const t=j/47,[x,z]=path(t),[x1,z1]=path(t+.003)
  const y=sand(x,z)+.302,a=Math.atan2(x1-x,z1-z)
  add(plank,[0xc7ab8c,0xc1a083,0xd4b591,0xb79779,0xd7bda0][(j*j+3*j+Math.floor(j/2))%5],x,y,z,1.45,.084,.184/cos(a),rot(.061,a,.059),boards)
  for(const side of [-1,1]){
   const px=x+.676*side*cos(a),pz=z-.676*side*sin(a)
   add(plank,beam,px,y-.107,pz,.095,.145,.22/cos(a),rot(0,a,0),wood)
   if(j%7===3){
    line(teak,[px,y-.76,pz],[px,y+.34,pz],.052,wood)
    for(let i=0;i<3;i++)line(0xc49f72,[px,y+.241+i*.016,pz],[px,y+.253+i*.016,pz],.06,wood)
    line(0x694333,[px,y+.294,pz],[px,y+.309,pz],.057)
   }
   orb(0x523e32,px,y+.045+.04*side,pz,.012,.008,.012)
  }
 }
 // Bundles of rushes with a ragged hem and shorter highlights at each seam.
 const thatch=paint(512,256,(c,w,h)=>{
  c.fillStyle='#ab8055';c.fillRect(0,0,w,h)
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
 const leaves=[],colors=[]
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
  // Recessed sliding doors, bamboo shutters and projecting beam ends.
  box(0x493325,hx+s*.756,2.34,hz+.61,1.51,2.11,.133,wood)
  for(let i=0;i<4;i++)box(i%2?0xc7eaf3:0xb1d5d7,hx+s*(.19+.26*i),2.36,hz+.695,.249,1.77,.024,glass)
  for(let i=0;i<=4;i++)box(teak,hx+s*(.06+.26*i),2.36,hz+.724,.028,1.92,.048,wood)
  for(const y of [1.46,1.74,2.86,3.21])box(teak,hx+s*.59,y,hz+.75,1.13,.045,.059,wood)
  for(let j=0;j<32;j++)box(j%3?teak:honey,hx+s*1.33,1.5+.054*j,hz+.75,.34,.04,.097,wood)
  box(teak,hx+s*.13,2.18,hz+.78,.029,.29,.032)
  for(const offset of [.59,1.86]){
   box(beam,hx+s*1.8,2.32,hz+offset,.145,2.31,.149,wood)
   line(beam,[hx+s*1.79,2.86,hz+offset],[hx+s*1.23,3.38,hz+offset],.046,wood)
  }
  const x=hx+s*1.45
  line(beam,[x,3.35,hz+1.58],[x,3.02,hz+1.58],.014)
  box(0xffc378,x,2.927,hz+1.58,.128,.22,.128,lamp)
  for(const y of [3.04,2.81])box(beam,x,y,hz+1.58,.17,.032,.17,wood)
  for(let i=0;i<5;i++)box(teak,hx+s*.72,.938-i*.054,hz+2.13+i*.336,.079,.895-.046*i,.079,wood)
  line(honey,[hx+s*.72,1.4,hz+2.06],[hx+s*.72,1.09,hz+3.59],.047,wood)
 }
 box(beam,hx,3.361,hz+1.86,4.57,.17,.145,wood)
 box(beam,hx,1.13,hz+1.98,4.09,.17,.145,wood)
 box(beam,hx,2.36,hz-1.69,3.36,2.23,.24,wood)
 for(let j=0;j<6;j++)box(teak,hx,base-.042-j*.055,hz+2.16+j*.277,1.39,.089,.288,wood)
 // Four pitched, overlapping planes. Each bundle runs down the pitch
 // instead of converging on a single umbrella pole.
 function bungalowRoof(){
  const rand=random(971),roof={pts:[],uv:[],rgb:[],faces:[]}
  for(let f=0;f<4;f++){
   const a=f*PI/2,dx=sin(a),dz=cos(a),ridge=f%2?.44:0
   const at=(s,t,dy=0)=>{
    const u=s*((f%2?0:.44)*(1-t)+2.48*t),v=ridge*(1-t)+2.48*t
    return [hx+u*dz+v*dx,5.04-1.55*(1.27*t-.27*t*t)+dy+.036*s*s*t,hz-u*dx+v*dz]
   }
   for(let i=0;i<13;i++)line(beam,at(i/6-1,0,-.18),at(i/6-1,1,-.125),.045,wood)
   for(let layer=0;layer<5;layer++){
    const N=124
    for(let i=0;i<=N;i++){
     const u=i/N,s=2*u-1,seam=.012*cos(146*u)+.007*cos(u*47)+rand()*.009
     const length=.007*rand()+.009*rand()**3
     for(let j=0;j<=4;j++){
      const v=j/4,t=(layer+v)*.2+(layer<4?.017*v:0)+length*v
      const col=C(0xfff2dd).multiplyScalar((1.14+seam*5)*(.82+.28*sin(1.99*v)))
      gridVertex(roof,at(s,t,seam+.028*v-.029*t),u*.75,1-v,col,i,j,4)
     }
    }
   }
   // The lower edge is irregular and has thickness when seen from the deck.
   for(let i=0;i<495;i++){
    const s=i/248-1,len=.024+.057*rand(),drop=.056+.13*rand()
    const c=C([0xb68a61,0xeccb90,0x92643c,0xcdab7e][i%4])
    tri(at(s,.97,.045),at(s+.01,.97,.041),at(s+.007*rand(),1+len,-drop),c)
   }
   line(0xcd9c6a,at(-1,0,.018),at(-1,.45,-.022),.063,straw)
   line(0xcd9c6a,at(-1,.45,-.022),at(-1,1,-.06),.059,straw)
  }
  line(0xe6bf90,[hx-.47,5.073,hz],[hx+.47,5.073,hz],.096,straw)
  finish(roof,new T.MeshLambertMaterial({map:thatch,vertexColors:true,side:T.DoubleSide}))
 }
 bungalowRoof()
 const inside=new T.PointLight(0xffa24c,0,6)
 inside.position.set(hx,2.52,hz+1.39);parent.add(inside)
 function lounger(x,z,a){
  const y=sand(x,z)+.196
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
 for(const [x,z] of [[-2.02,-2.08],[-1.39,-7.07],[-1.52,-12.25]]){
  const y=sand(x,z)
  line(teak,[x,y-.1,z],[x,y+1.82,z],.039,wood)
  canopy(x,y+1.65,z,.9,.45,10)
  lounger(x-.56,z+.77,.99);lounger(x+.42,z-.49,1.01)
 }
 function tri(a,b,c,col){
  leaves.push(...a,...b,...c)
  for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b)
 }
 // Four feather patterns share a cutout map. The central rib and the two
 // folded halves follow the same curved rachis, including in the shadow pass.
 const leafRand=random(1204)
 const fronds=paint(1024,1024,(ctx,w,h)=>{
  for(let row=0;row<4;row++){
   ctx.save();ctx.translate(0,128+256*row)
   const stroke=(x,y,u,v,X,Y,t,c)=>{
    ctx.lineWidth=t;ctx.strokeStyle=c
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(u,v,X,Y);ctx.stroke()
   }
   for(const sign of [-1,1]){
    for(let j=0;j<76;j++){
     const x=35+j*12.4+leafRand()*7,f=j/76
     const end=x+Math.min(1000-x,27+leafRand()*59+f*31)
     const y=sign*(70+46*leafRand())*(1-.56*f**7)*(leafRand()<.07?.52:1)
     const mid=x+9+18*leafRand(),l=6+leafRand()*10
     ctx.beginPath();ctx.moveTo(x,0)
     ctx.quadraticCurveTo(mid,y*.74,end,y)
     ctx.quadraticCurveTo(mid+l,y*.71,x+l,0)
     const grad=ctx.createLinearGradient(x,0,end,y),g=117+120*leafRand()
     for(const [pos,k] of [[0,.55],[.32,.81],[.73,1],[1,.69]]){
      const a=g*k
      grad.addColorStop(pos,'rgb('+Math.round(a*1.05)+','+Math.round(a)+','+Math.round(.95*a)+')')
     }
     ctx.fillStyle=grad;ctx.fill()
     stroke(x+3,0,mid+3,y*.74,end,y,1.9,'#fffbc490')
    }
   }
   for(let i=0;i<9;i++)stroke(0,0,90+i*46,0,1024-i*105,0,3+i*1.2,'#ebda87')
   ctx.restore()
  }
 })
 fronds.anisotropy=4
 const crown={pts:[],uv:[],rgb:[],faces:[]},stem={pts:[],uv:[],rgb:[],faces:[]}
 function gridVertex(mesh,pt,u,v,color,i,j,steps){
  const k=mesh.pts.length/3
  mesh.pts.push(...pt);mesh.uv.push(u,v);mesh.rgb.push(color.r,color.g,color.b)
  if(i&&j)mesh.faces.push(k-steps-2,k-1,k,k-steps-2,k,k-steps-1)
 }
 function finish(mesh,material){
  const g=new T.BufferGeometry()
  for(const [name,key,size] of [['position','pts',3],['uv','uv',2],['color','rgb',3]])g.setAttribute(name,new T.Float32BufferAttribute(mesh[key],size))
  g.setIndex(mesh.faces);g.computeVertexNormals()
  const object=new T.Mesh(g,material)
  parent.add(object)
  return object
 }
 const bark=paint(512,1024,(ctx,w,h)=>{
  ctx.fillStyle='#bba793';ctx.fillRect(0,0,w,h)
  for(let i=0;i<3600;i++){
   const x=leafRand()*w,y=leafRand()*h
   ctx.fillStyle=i%2?'#52382941':'#f8e8cd54'
   ctx.fillRect(x,y,1+leafRand()*4,2+leafRand()*32)
  }
  for(let j=0;j<52;j++){
   const y=19.7*j,phase=leafRand()*turn
   for(let x=0;x<w;x++){
    const Y=y+2.7*sin(x*.0368+phase)+3*leafRand()
    ctx.fillStyle='#462e1f9a';ctx.fillRect(x,Y,1,1+leafRand()*4)
    ctx.fillStyle='#ffebc490';ctx.fillRect(x,Y-2,1,2)
   }
  }
 })
 bark.anisotropy=4
 const anchors=[]
 const palmRand=random(389)
 function palm(x,z,h,slope,close){
  const y=sand(x,z)-.16,az=palmRand()*turn
  const center=u=>[x+h*slope*(1-(1-u)**1.54),y+h*u,z-.49*u+.23*sin(PI*u+az)]
  const bands=close?78:13,sides=close?10:6
  for(let i=0;i<=bands;i++){
   const u=i/bands,[X,Y,Z]=center(u)
   const radius=h*(.0188-.005*u+.009*(1-u)**11+.004*u**12)*(i%2?.965:1.04)
   const tint=C(0xf4e6cb).multiplyScalar(.52+.51*sin(u*2.74)+.06*sin(i*3.8))
   for(let j=0;j<=sides;j++){
    const a=j*turn/sides
    gridVertex(stem,[X+cos(a)*radius,Y,Z+sin(a)*radius],j/sides,u,tint,i,j,sides)
   }
  }
  const p=center(1),count=close?19:12
  for(let j=0;j<count;j++){
   const age=1-j/(count-1),a=j*2.4+az,roll=palmRand()-.5
   const span=h*(.33+.145*palmRand())*(.39+.61*sin(PI*age)**.52)
   const height=h*(.31-.49*age+.06*roll),bend=h*(.052+.073*age+.034*palmRand())
   const tint=C(age>.92?0xb29b4d:age<.25?0xb7cd49:[0x8ab941,0x619837,0x81a73b,0x50823d][j%4])
   const steps=close?10:5,F=close?4:2
   for(let i=0;i<=steps;i++){
    const u=i/steps,L=u*span,wide=(.01+.064*pow(sin(PI*u),.72))*h
    const col=tint.clone().multiplyScalar(.43+.82*pow(u,.48))
    for(let k=0;k<=F;k++){
     const v=k/F*2-1,w=v*wide
     const X=L+Math.abs(w)*(.17+.41*u),Z=w+.15*roll*u*u*h
     const Y=height*u+bend*sin(PI*u)+w*roll-Math.abs(w)*(.39+.34*u+.44*Math.abs(v))
     anchors.push(...p,a)
     gridVertex(crown,[p[0]+cos(a)*X-sin(a)*Z,p[1]+Y,p[2]+sin(a)*X+cos(a)*Z],u,(j%4+.5+.49*v)/4,col,i,k,F)
    }
   }
  }
  if(close)for(let i=0;i<9;i++)orb(i%2?0x948433:0x867029,p[0]+.167*cos(i*2),p[1]-.08-.036*i,p[2]+.167*sin(i*2),.102,.129,.097)
 }
 for(const [x,z,h,slope] of [[-6.95,1.65,6.8,.29],[-8.3,-2.24,7.94,.27],[-9.46,-6,7.63,.19],[-5.51,-10.2,6.12,.37],[-5.93,-14,7.36,.58],[-7.7,-18,5.7,.38],[-9.2,-13,6,.07],[-7.64,-8.7,7.8,.31]])palm(x,z,h,slope,true)
 for(let i=0;i<17;i++)palm(-10-6*rnd(),4.2-rnd()*27,3.4+rnd()*4.41,rnd()*.57-.19,false)
 finish(stem,new T.MeshLambertMaterial({map:bark,vertexColors:true,side:T.DoubleSide}))
 const leafMat=new T.MeshPhongMaterial({map:fronds,vertexColors:true,alphaTest:.36,side:T.DoubleSide,shininess:17,specular:0x485527})
 leafMat.onBeforeCompile=s=>{
  s.uniforms.sunDir=env.sun;s.uniforms.twilight=env.night;s.uniforms.overcast=env.cloud
  s.fragmentShader='uniform vec3 sunDir;uniform float twilight,overcast;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float transmission=pow(max(0.,dot(normalize((viewMatrix*vec4(sunDir,0.)).xyz),-normalize(vViewPosition))),2.);
    outgoingLight+=diffuseColor.rgb*vec3(.78,.71,.23)*(.14+.75*transmission)*(1.-twilight)*(1.-overcast);
    #include <opaque_fragment>`)
 }
 const canopyMesh=finish(crown,leafMat)
 canopyMesh.geometry.setAttribute('rootPhase',new T.Float32BufferAttribute(anchors,4))
 bendFronds(canopyMesh,weather)
 // Low wind-swept shrubs soften the line between the grove and the sand.
 for(let j=0;j<74;j++){
  const z=4.1-rnd()*24,x=z> -3?-6.33+.32*cos(z):z< -10?-4.28+.33*sin(z):-8.69
  const h=.14+.245*rnd(),y=sand(x,z)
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
 // Break up the grove's edge with small glossy sea-grape leaves in dense sprays.
 const shrubSeed=random(196)
 const shrubs=paint(512,512,(c,w,h)=>{
  const r=shrubSeed
  for(let i=0;i<470;i++){
   const a=i*2.4,d=pow(r(),.51),x=256+188*d*cos(a),y=256+187*d*sin(a)
   const g=83+161*r()+(256-y)*.21,rad=9+19*r()
   c.save();c.translate(x,y);c.rotate(a+r()*1.82)
   const grad=c.createLinearGradient(-rad,-rad,rad,rad)
   for(const [t,v] of [[0,.45],[.46,.83],[.52,1.15],[1,.71]]){
    grad.addColorStop(t,'rgb('+Math.round(g*v*.92)+','+Math.round(g*v)+','+Math.round(g*v*.81)+')')
   }
   c.fillStyle=grad;c.beginPath();c.ellipse(0,0,rad*1.57,rad,0,0,turn);c.fill();c.restore()
  }
 })
 const sprig=new T.PlaneGeometry(1,1,4,4),verts=sprig.attributes.position
 for(let i=0;i<verts.count;i++)verts.setZ(i,.19-.73*(verts.getX(i)**2+verts.getY(i)**2))
 sprig.computeVertexNormals()
 const leafSpray=new T.MeshLambertMaterial({map:shrubs,alphaTest:.45,side:T.DoubleSide})
 for(let j=0;j<198;j++){
  const z=4.8-shrubSeed()*25
  const x=(z> -3?-6.51+.53*cos(z):z< -9.8?-4.62+.54*sin(z):-8.59)-1.24*shrubSeed()
  const h=.35+shrubSeed()*.64,y=sand(x,z)
  for(let i=0;i<3;i++){
   const a=i*2.39+j*1.52
   add(sprig,[0x639736,0x71a248,0x398544,0x99b54c][j%4],x+.28*h*cos(a),y+h*(.28+shrubSeed()*.43),z+.28*h*sin(a),1.28*h,1.08*h,h,rot(-.93*shrubSeed(),a,shrubSeed()),leafSpray)
  }
 }
 // Fill the back of the grove with crossing sprays at staggered heights.
 for(let j=0;j<159;j++){
  const z=6-rnd()*32,x=-8.87-4.7*rnd()+1.02*sin(.49*z)+(z< -10?2.17:0)
  const r=.87+rnd()*1.18,y=sand(x,z)+r*.57
  for(let i=0;i<3;i++){
   add(sprig,[0x769937,0x4c8639,0x87af43,0x477337][j%4],x,y,z,1.64*r,1.54*r,r,rot(-.34*rnd(),j*1.39+i*2.09,rnd()),leafSpray)
  }
 }
 for(let i=0;i<283;i++){
  const x=-5+6*rnd(),z=5-20*rnd(),y=sand(x,z)
  if(y<.03)continue
  const r=.009+.023*rnd()
  orb(i%2?0xe0be93:0xfff8ee,x,y+.005,z,r,.012,r*.68)
 }
 b.done()
 const materials=shadeGrove(parent,weather)
 karst({parent,env:{...env,...weather},common})
 return ()=>{
  const night=env.night.value,dusk=env.dusk.value
  lamp.color.setScalar(.66+.73*dusk+1.85*night)
  const pane=materials.get(glass)||glass
  pane.emissiveIntensity=.008+.44*dusk+.97*night
  inside.intensity=night*4.3+dusk*1.3
 }
}

// Asymmetric towers, saddle ridges and wave-cut bases. Shorter cuts on
// the far shore keep its silhouette distinct without tessellating every crag.
function karst({parent,env,common}){
 const v=[],ix=[],cover=[],rnd=random(889),tufts=[]
 const peaks=[
  [-14,-24,7,6.1],[-17,-33,11,9.8],[-8,-37,7.3,8.8],[-3,-42,5.78,9.73],
  [1.1,-44,3.65,6.24],[8.06,-46,3.52,8.46],[10.19,-47,1.68,4.61],
  [19,-62,1.33,1.96],[12,-148,16,5.7],[27,-174,13,7.69],
  [57,-105,3.79,3.47],[70,-110,6.26,4.38],[76,-108,7.43,8.67],[82,-107,4.6,5.41],
  [109,-58,13,11],[-20,9,11,7],[-23,21,16,11],[12,79,16,7],[59,34,10,8]
 ]
 for(const [x,z,r,h] of peaks){
  const near=z<0&&z>-63&&x<18
  const N=near?84:44,M=near?23:12,first=v.length/3
  for(let i=0;i<=N;i++){
   const a=i/N*turn
   const wall=.063*sin(6*a+x)+.054*sin(11*a+x)+.042*cos(22*a+z)+.026*sin(34*a+x)
   const shoulder=.17*cos(a*3+z)+.082*sin(a*2+x)
   for(let j=0;j<=M;j++){
    const u=j/M,ledge=.029*sin(36*u+.7*cos(a*11))+.015*cos(u*59+a*5)
    const crown=Math.max(0,(u-.59-.095*sin(x*.73))/ .49)
    const taper=pow(Math.max(0,1-u**3),.39)
    const d=r*taper*(.92+wall+shoulder+.047*sin(5*a+u*7)+ledge-.068*Math.exp(-((u-.11)**2)*171)-.32*crown*crown)
    const X=x+d*cos(a)+r*u*u*.33*sin(z),Z=z+.87*d*sin(a)
    const Y=-.65+(h+.65)*u*(1+(.114*sin(a*3+x)+.064*cos(a*7+z)+.049*sin(a*14))*taper*u)
    v.push(X,Y,Z);cover.push(u)
    const k=first+i*(M+1)+j
    if(i&&j)ix.push(k-M-2,k-M-1,k,k-M-2,k,k-1)
    if(!near||Y<.03||sin(a)<-.38)continue
    // Tree masses overhang the rock along gullies and at the tide line.
    const fringe=.68+.09*sin(5*a+z)+.067*sin(13*a+x)
    if(rnd()<(u>fringe?.51:u<.22?.42:.021)){
     const size=(.089+.195*rnd())*Math.min(1,h*.18)
     tufts.push([X,Y,Z,size,.68+.61*rnd()])
    }
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));geometry.setAttribute('elev',new T.Float32BufferAttribute(cover,1))
 geometry.setIndex(ix);geometry.computeVertexNormals()
 const fragmentShader=common+cloudProjection+`varying vec3 p,N;varying float h;
   uniform vec3 sun,rim,midC;uniform float night,dusk,cloud;
   void main(){
    vec2 q=vec2(p.x+.52*p.z,p.y-.17*p.z);
    float leaf=fb(q*7.7)+.16*n(q*31.);
    vec3 normal=normalize(N);
    #ifdef GROVE
     float forest=1.;
     vec3 rock=vec3(0.);
     float canopy=clamp(.73*leaf+.12*h+.16*normal.y,0.,1.);
    #else
     vec2 wall=vec2(q.x+.19*fb(q*1.26)+.06*q.y,q.y);
     float groove=fb(wall*vec2(4.6,.47))+.22*n(wall*vec2(22.,2.4));
     float crack=smoothstep(.31,.48,groove);
     vec3 rock=mix(vec3(.051,.075,.099),vec3(.68,.538,.438),smoothstep(.28,.94,groove));
     rock*=.36+.51*crack+.32*n(q*vec2(8.,27.));
     float forest=smoothstep(.53,.77,h+.52*(leaf-.53)+.29*(groove-.57)+.16*normal.y);
     forest=max(forest,1.-smoothstep(.1,.27,h+.31*(leaf-.57)));
     float canopy=.8*leaf+.13*normal.y;
    #endif
    vec3 trees=mix(vec3(.004,.028,.023),vec3(.142,.277,.062),smoothstep(.25,.87,canopy));
    vec3 color=mix(rock,trees,forest);
    vec3 dir=normalize(vec3(.49+sun.x,max(.18,sun.y),.27));
    float light=max(0.,dot(normal,dir));
    color*=.28+.79*light+.19*leaf;
    color*=.28+.72*smoothstep(.0,.68,p.y);
    color*=1.-penumbra(p)*vec3(.91,.81,.67);
    float d=distance(cameraPosition,p);
    vec3 haze=mix(midC,rim,.25);
    float extinction=.00113+.000023*d+.012*cloud;
    color=mix(color,haze,1.-exp(-d*extinction));
    color*=mix(vec3(1.),vec3(.98,.61,.64),.68*dusk);
    color*=1.-night*.91-cloud*.28*(1.-night);
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`
 const mat=new T.ShaderMaterial({uniforms:env,side:T.DoubleSide,fragmentShader,
  vertexShader:`attribute float elev;varying vec3 p,N;varying float h;
   void main(){p=position;N=normal;h=elev;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`})
 parent.add(new T.Mesh(geometry,mat))
 const tops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.ShaderMaterial({
  uniforms:env,fragmentShader,defines:{GROVE:1},
  vertexShader:`varying vec3 p,N;varying float h;
   void main(){p=(instanceMatrix*vec4(position,1.)).xyz;N=position;
    h=.5+.5*sin(float(gl_InstanceID)*7.469);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`}),tufts.length)
 const matrix=new T.Matrix4()
 tufts.forEach(([x,y,z,r,f],i)=>tops.setMatrixAt(i,matrix.makeScale(r,r*f,r).setPosition(x,y,z)))
 parent.add(tops)
}
