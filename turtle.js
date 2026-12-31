import * as T from 'three'
import {random} from './detail.js'
import {refractLight} from './dive.js'

const {sin,cos,PI}=Math
// The animal faces local -X. Staggered scutes follow the arc of the shell.
export function greenTurtle({parent,group,mesh,paint,uniforms}){
 const root=group(parent),rnd=random(2012),paddles=[]
 function mosaic(shell){
  return paint(512,256,(c,w,h)=>{
   c.fillStyle=shell?'#f4d49c':'#d6deb4';c.fillRect(0,0,w,h)
   const nx=shell?8:18,ny=shell?5:10
   const sx=w/nx,sy=h/ny
   for(let j=-1;j<=ny;j++)for(let i=-1;i<=nx;i++){
    const x=(i+.5*(j&1))*sx,y=j*sy
    const shade=rnd()
    const gradient=c.createRadialGradient(x,y,.03*sy,x,y,.61*sy)
    gradient.addColorStop(0,shell?(shade>.4?'#d69c45':'#9b7430'):'#6a8861')
    gradient.addColorStop(.59,shell?(shade>.5?'#965629':'#704528'):'#415e4e')
    gradient.addColorStop(1,shell?'#4a3024':'#193d40')
    c.fillStyle=gradient;c.beginPath()
    for(let k=0;k<6;k++){
     const a=PI*(k/3+.5)
     c.lineTo(x+sx*cos(a)*(shell?.54:.49),y+sy*sin(a)*(shell?.626:.577))
    }
    c.closePath();c.fill()
    if(shell)for(let k=0;k<20;k++){
     const a=6.28*rnd()
     c.strokeStyle=k%2?'#ffca681f':'#360c1233';c.lineWidth=.5+2*rnd()
     c.beginPath();c.moveTo(x,y);c.lineTo(x+sx*cos(a)*.43,y+sy*sin(a)*.48);c.stroke()
    }
   }
  })
 }
 const shellSkin=new T.MeshPhongMaterial({map:mosaic(true),shininess:32,specular:0x97bca2})
 const skin=new T.MeshPhongMaterial({map:mosaic(false),shininess:14,specular:0x487b66,side:T.DoubleSide})
 const ivory=new T.MeshPhongMaterial({color:0xf8d698})
 shellSkin.emissiveMap=shellSkin.map;skin.emissiveMap=skin.map
 shellSkin.emissive.setHex(0xffcea4);skin.emissive.setHex(0xffe9ca)
 const dark=new T.MeshPhongMaterial({color:0x132125})
 const eyeLight=new T.MeshBasicMaterial({color:0xfafefa})
 for(const [i,m] of [shellSkin,skin,ivory].entries())refractLight(m,uniforms,41+i)
 const egg=new T.SphereGeometry(1,26,17)
 function oval(m,x,y,z,a,b,d){
  const shape=mesh(root,egg,m,x,y,z)
  shape.scale.set(a,b,d)
  return shape
 }
 const shell=new T.SphereGeometry(1,56,19,0,2*PI,0,PI/2)
 const pos=shell.attributes.position,uv=shell.attributes.uv
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const ridge=1+.016*Math.cos(Math.atan2(z,x)*24)*(1-y)**3
  pos.setXYZ(i,x*.673*ridge,y*.327-.052*x,z*.509*(1-.17*x)*ridge)
  uv.setXY(i,.5+.49*x,.5+.48*z)
 }
 shell.computeVertexNormals()
 mesh(root,shell,shellSkin)
 oval(ivory,0,-.031,0,.68,.107,.511).rotation.z=-.071
 oval(skin,-.58,.004,0,.29,.132,.146).rotation.z=-.24
 oval(skin,-.832,.099,0,.239,.171,.176).rotation.z=-.22
 oval(ivory,-.86,.049,0,.203,.108,.171).rotation.z=-.13
 oval(dark,-1.009,.094,0,.066,.012,.117)
 for(const s of [-1,1]){
  oval(ivory,-.924,.148,.149*s,.047,.049,.025)
  oval(dark,-.93,.149,.166*s,.035,.036,.021)
  oval(eyeLight,-.943,.164,.185*s,.009,.009,.006)
  oval(dark,-1.043,.173,.05*s,.011,.008,.008)
  for(const rear of [false,true]){
   const pivot=group(root,rear?.405:-.336,-.056,(rear?.26:.325)*s)
   // Foils bend at the tip. Front strokes lead the smaller hind paddles.
   const foil=new T.SphereGeometry(1,24,20)
   const p=foil.attributes.position
   for(let i=0;i<p.count;i++){
    const u=.5-.5*p.getY(i)
    const w=p.getX(i)*(.23-.124*u)
    p.setXYZ(i,w+(rear?.39*u:.42*u*u-.17*u),p.getZ(i)*.049-.146*u*u,s*(rear?.373:.809)*u)
   }
   foil.computeVertexNormals()
   mesh(pivot,foil,skin)
   paddles.push({pivot,rear,s})
  }
 }
 return function swim(t,deep,portrait){
  const a=t*.092+.47,phase=t*1.47
  const rx=portrait?2.18:3.11
  shellSkin.emissiveIntensity=.55-.38*uniforms.night.value
  skin.emissiveIntensity=.37-.26*uniforms.night.value
  root.position.set(rx*cos(a)-.066,-.52+.155*sin(phase*.57)+.37*(1-deep),-1.29+1.01*sin(a))
  const yaw=Math.atan2(1.01*cos(a),rx*sin(a))
  root.rotation.set(.46*cos(yaw)+.091*sin(phase),yaw,-.17+.065*sin(phase+.7),'YXZ')
  root.scale.setScalar(portrait?.86:1.07)
  for(const {pivot,rear,s} of paddles){
   pivot.rotation.x=s*(rear?.08+.18*sin(phase-.9):.17+.61*sin(phase))
   pivot.rotation.y=s*(rear?.046:.19*cos(phase))
  }
 }
}
