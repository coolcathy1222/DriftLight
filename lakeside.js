import * as T from 'three'
import {random} from './detail.js'

// A tethered, clinker-built dinghy. Sweep the same section down the keel for
// both sides, so the gunwales and overlapping planks meet at the bow.
function dinghy(root,group,batch,V){
 const boat=group(root,.08,-1.46,-8.25),b=batch(boat)
 const hull=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:24})
 const pos=[],colors=[],oak=0xa3653d,trim=0xffdf94
 const width=u=>.76*Math.max(0,Math.sin(Math.PI*u))**.61
 const point=(s,u,h)=>[s*width(u)*(.46+.54*h),-.28+h*(.72+.22*(2*u-1)**2),4.52*(u-.5)]
 const palette=[0x43353c,0x1f5455,0x2e7773,0xffdfa3,0x235354]
 for(let i=0;i<24;i++){
  const u=i/24,v=(i+1)/24
  for(let s of [-1,1]){
   for(let j=0;j<5;j++){
    let p=point(s,u,j/5),q=point(s,v,j/5),r=point(s,v,(j+1)/5),a=point(s,u,(j+1)/5)
    pos.push(...p,...q,...r,...r,...a,...p)
    const color=new T.Color(palette[j]).toArray()
    for(let k=0;k<6;k++)colors.push(...color)
   }
   b.line(oak,point(s,u,1),point(s,v,1),.04)
   b.line(trim,point(s,u,.8),point(s,v,.8),.012)
  }
  b.box(0xb27b50,0,.073,4.52*((v+u)/2-.5),width((u+v)/2)*1.38,.054,.181)
 }
 for(const z of [-1.09,0,1.09])b.box(oak,0,.33,z,width(z/4.52+.5)*1.88,.07,.294)
 for(const s of [-1,1]){
  b.line(trim,[s*.38,.412,-1.41],[s*.24,.39,1.32],.023)
  b.orb(0xba7a49,s*.262,.398,1.12,.121,.022,.308)
 }
 b.line(0xe5bb86,[.6,.47,-.9],[1.36,1.56,-2.66],.016)
 b.line(0xe5bb86,[.58,.47,1.15],[1.35,1.63,.36],.016)
 b.done()
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.computeVertexNormals();boat.add(new T.Mesh(g,hull))
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 return t=>{
  const sway=reduced.matches?0:.035
  boat.rotation.z=sway*Math.cos(t*1.26)
  boat.position.y=-1.46+sway*Math.sin(t*1.54)
 }
}

export function lakeside({root,b,group,batch,V,env,shineMap,brass,oak,walnut,honey,box,line,orb,tilt,bloom,sprig}){
 const {sin,cos,PI:pi}=Math,rnd=random(7721)
 const boat=dinghy(root,group,batch,V)
 // Turned attic trim, braces and exposed rafters under the eaves.
 const rim=new T.TorusGeometry(1,.04,7,56)
 for(const r of [.84,.98,1.08])b.add(rim,r===.98?walnut:honey,0,5.38,-.302,r,r,1)
 for(let i=0;i<8;i++){
  const x=sin(i*pi/4),y=cos(i*pi/4)
  line(walnut,[.26*x,5.38+.26*y,-.348],[.832*x,5.38+.832*y,-.348],.021)
 }
 b.add(rim,brass,0,5.38,-.406,.27,.27,.6)
 for(let s of [-1,1]){
  line(walnut,[s*4.33,3.01,-2.78],[s*3.37,4.03,-2.78],.103)
  for(let y of [1.09,3.19,3.87])box(honey,s*4.36,y,-2.73,.29,.079,.308)
  for(let i=0;i<10;i++){
   const x=s*(.26+i*.493),y=7.32-Math.abs(x)*.696
   tilt(walnut,x,y,-3.19,.144,.197,.76,0,0,-s*.608)
   orb(brass,x,y,-3.591,.046)
  }
  tilt(0xd58c54,2.49*s,5.584,-3.55,6.08,.061,.095,0,0,-s*.608)
  for(let i=0;i<6;i++)tilt(i%2?0xa36146:0xbd7753,s*(1.48+i*.359),4.66,-.156,.066,1.33-i*.21,.061,0,0,0)
  // Hanging flower baskets at either end of the veranda.
  const x=s*3.77
  for(let k of [-1,1])line(0x463846,[x,4,-2.55],[x+k*.278,2.67,-2.55],.013)
  orb(0xa65836,x,2.61,-2.55,.35,.192,.34)
  for(let j=0;j<20;j++){
   const a=j*2.4,h=2.67+.26*sin(j*8)
   sprig([0x6c9b44,0x386246,0x5e823c][j%3],x,2.69,-2.55,.21,.53,a,1.18+rnd()*1.12)
   bloom(j%3?0xf7aaca:0xffde86,x+.34*cos(a),h,-2.55+.32*sin(a),.115,a,.98,5)
  }
 }
 for(let x of [-3.19,-.45]){
  box(walnut,x,.59,-2.93,1.89,.325,.383)
  for(let h of [.493,.738])box(honey,x,h,-2.93,1.99,.046,.42)
  for(let j=0;j<26;j++){
   let X=x+.066*(j-12.5),a=j*2.3999,z=-3.04+.13*cos(a)
   sprig(j%2?0x3e754b:0x799b4e,X,.753,z,.167,.34,a,1.3)
   bloom([0xff838d,0xffe9aa,0xfbaea0][j%3],X,.84+.19*rnd(),z,.118,a,1.03,6)
  }
 }
 // Pier edge rails, beam ends, iron straps and plank fastenings.
 for(let x of [1.43,3.57]){
  for(let i=0;i<55;i++){
   const z=-3.08-i*.267
   for(let d of [-.062,.062])orb(0x523434,x,-.112,z+d,.013,.005,.013)
  }
  for(let i=0;i<5;i++){
   const z=-4.8-i*3.08
   line(0x493139,[x,-.087,z],[x,-.019,z],.119)
   if(i%2)orb(brass,x,.564,z,.094,.027,.094)
   if(i<4)for(let k of [0,1])line(0x644332,[x,-.36-k*1.1,z],[x,-1.46+k*1.1,z-3.08],.06)
  }
 }
 for(let j=0;j<3;j++)box(oak,2.5,-.093+j*.038,-3.51+j*.23,2.35,.073,.217)
 for(let i=0;i<12;i++){
  const x=i*.76-4.18
  box(0x573330,x,-.242,-2.996,.19,.21,.187)
 }
 // An extra course of light and dark fieldstone breaks up the even shoreline.
 const stone=new T.DodecahedronGeometry(1)
 for(let i=0;i<156;i++){
  const x=rnd()*25-12.5
  if(Math.abs(x)<4.55)continue
  const z=6.77-9.72*Math.sqrt(1-(x/16.33)**2)-rnd()*.77,w=.15+rnd()**2*.65
  const y=-1.32+.18*rnd()
  b.add(stone,[0x574357,0x6c6472,0x85706b,0x404050][i%4],x,y,z,w,w*.7,w*.78,new T.Quaternion().setFromEuler(new T.Euler(.24,i,.19)))
  if(i%2)for(let k=0;k<5;k++)sprig(0x6a9249,x,y+.19,z+.4,.083,.44+rnd()*.31,i+k*1.26,.3+.66*rnd())
 }
 // Extra flue courses remain visible above the near slope of the roof.
 for(let j=0;j<6;j++){
  box(j%2?0x875047:0xa46554,-3.95,6.33+j*.209,2.5,.87,.195,1.18)
 }
 box(0x483a40,-3.95,7.57,2.5,1.07,.15,1.36)
 const smoke=new T.Group();root.add(smoke)
 for(let j=0;j<11;j++){
  const mat=new T.SpriteMaterial({map:shineMap,transparent:true,depthWrite:false,color:0xaac5df})
  smoke.add(new T.Sprite(mat))
 }
 // Warm pools follow the lamps switch. A floor decal keeps the six dock
 // lanterns inexpensive on mobile while their posts cast directional shadows.
 const amber=new T.MeshBasicMaterial({map:shineMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0xff9d4d})
 for(let i=0;i<5;i+=2)for(let s of [-1,1]){
  const pool=new T.Mesh(new T.PlaneGeometry(1.89,2.73),amber)
  pool.rotation.x=-pi/2;pool.position.set(2.5+.506*s,-.102,-4.8-i*3.08);root.add(pool)
 }
 return (t,state)=>{
  amber.opacity=state.lamps?.16+.29*env.night.value:0
  boat(t)
  smoke.visible=state.fire
  if(state.fire)smoke.children.forEach((p,i)=>{
   const f=(i/11+t*.126)%1
   p.position.set(-3.95+1.97*f+.21*sin(11*f+t),7.67+f*4.9,2.5+f*.57)
   p.scale.setScalar(.79+2.25*f);p.material.opacity=.19*sin(pi*f)**.61
  })
 }
}
