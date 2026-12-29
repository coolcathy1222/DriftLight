import * as T from 'three'
import {random} from './detail.js'

const {sin,cos,PI,min,max,exp}=Math, tau=2*PI
const sat=t=>max(0,min(1,t))
const colors=[0xffb250,0xff4776,0x52caff,0xbc76ff,0x54ffd1,0xffeabb].map(c=>new T.Color(c))
export const forms=['花火','金柳','爱心','星环','棕榈','双重菊']
const span=60
// Time is the moment of ignition in the sky. Negative ages trace the lift charge.
function score(){
 const list=[]
 function fire(t,x,y,r,type,color){
  list.push(shell(t,x,y,r,type,color,list.length+5))
 }
 fire(0,1,30,15,5,0)
 fire(.27,-23,22,10,0,2)
 fire(.49,23,19,11,0,1)
 fire(2.8,-7,23,11,4,3)
 fire(3.35,10,26,12,4,0)
 fire(5.4,0,29,16,1,0)
 for(let i=0;i<5;i++)fire(8.2+i*.28,13*(i-2),14+4*sin(i*.78),6.5,0,[1,3,5,3,1][i])
 fire(10.8,0,28,14,2,1)
 for(let s of [-1,1]){
  fire(13.1+s*.22,s*16,21,12,3,s<0?2:3)
  fire(15.6,s*27,17,8,4,4)
 }
 fire(16,0,31,15,5,1)
 for(let i=0;i<6;i++)fire(19+i*.52,19*cos(i*2.63),17+i*3,8+i,0,[2,4,3,1,0,5][i])
 fire(23.25,0,26,14,3,2)
 for(let i=0;i<3;i++)fire(25.8+i*.48,(i-1)*20,25+5*(i%2),12,1,0)
 fire(29.3,-12,23,10,2,1)
 fire(30,12,25,11,2,3)
 fire(32.1,0,32,16,5,4)
 for(let i=0;i<4;i++)for(let s of [-1,1])fire(35+i*.62,(26-i*7)*s,16+i*4,7+i,4,i%2?0:1)
 fire(39,0,29,15,0,5)
 fire(39.6,-23,17,8,3,4)
 fire(39.9,23,17,8,3,1)
 fire(42.6,0,27,15,2,1)
 for(let i=0;i<7;i++)fire(45.3+i*.39,24*sin(i*2.17),19+10*(i%2),9+i*.6,i%2?5:0,[1,3,4,2,1,5,0][i])
 for(let s of [-1,1]){
  fire(49.6,s*17,26,13,1,0)
  fire(52,s*25,18,9,4,1)
  fire(52.32,s*12,24,10,4,2)
 }
 fire(52.74,0,32,15,3,3)
 for(let i=0;i<5;i++)fire(55+i*.32,(i-2)*14,22+11*sin(i*PI/4),11+4*sin(i*PI/4),i%2?1:5,0)
 return list
}
function shell(t,x,y,r,type,color,seed){
 const rand=random(seed*1247),stars=[],z=-45-11*rand()
 const count=[142,129,104,130,96,184][type]
 for(let i=0;i<count;i++){
  const u=i/count,az=i*2.39996,dy=u*2-1,ring=Math.sqrt(1-dy*dy)
  let dx=ring*cos(az),dz=ring*sin(az),v=dy,s=.84+.22*rand(),tint=colors[color]
  if(type===1){s=.69+.42*rand();v=.3+.77*v;tint=colors[i%5?0:5]}
  if(type===2){
   const a=u*tau
   dx=sin(a)**3;v=(13*cos(a)-5*cos(a*2)-2*cos(a*3)-cos(a*4)+2)/16
   dz=.07*rand();s=.97+.06*rand()
  }
  if(type===3){
   if(i<72){
    const a=i*tau/72
    dx=cos(a)*1.16;v=.36*sin(a)+dx*.35;dz=.76*sin(a);s=1;tint=colors[5]
   }else{
    const b=(i-72)/29-1,q=Math.sqrt(1-b*b)
    dx=q*cos(az);v=b;dz=q*sin(az);s=.55
   }
  }
  if(type===4){
   const a=Math.floor(i/12)*PI/4+.24+rand()*.064
   dx=cos(a);v=.31+sin(a)*.84;dz=sin(a*3)*.47;s=.83+.19*rand()
  }
  if(type===5&&i%3===0){s=.44+.04*rand();tint=colors[color===0?1:0]}
  const life=(type===1?3.35:type===4?2.55:2.14)*(.78+.38*rand())
  stars.push({x:s*dx*r,y:s*v*r,z:s*dz*r,tint,life,seed:rand()*19})
 }
 return {t,x,y,z,r,type,col:colors[color],stars,rise:1.06+y*.012}
}

// A strip of light follows each ember. Width is independent of trail length.
function stream(scene,dots,capacity){
 const geometry=new T.BufferGeometry(),attrs={}
 for(const [name,itemSize] of [['position',3],['tint',4],['size',1]]){
  const a=new T.BufferAttribute(new Float32Array(capacity*itemSize),itemSize)
  geometry.setAttribute(name,a.setUsage(T.DynamicDrawUsage));attrs[name]=a
 }
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec4 tint; attribute float size; varying vec4 light;
   void main(){light=tint;vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*66./max(1.,-p.z),1.35,190.);}`,
  fragmentShader:`varying vec4 light;
   void main(){float a=light.a;
    ${dots?'float r=length(gl_PointCoord-.5)*2.;a*=max(0.,exp(-r*r*43.)+.33*exp(-r*4.)-.006);':''}
    gl_FragColor=vec4(light.rgb,a);
    #include <colorspace_fragment>
   }`
 })
 let mesh
 if(dots)mesh=new T.Points(geometry,material)
 else{
  const ix=[]
  for(let i=2;i<capacity;i+=2)ix.push(i-2,i-1,i,i,i-1,i+1)
  geometry.setIndex(ix);material.side=T.DoubleSide;material.forceSinglePass=true
  mesh=new T.Mesh(geometry,material)
 }
 mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh)
 let count=0
 function put(x,y,z,c,a,size=0){
  if(count>=capacity)return
  attrs.position.setXYZ(count,x,y,z)
  attrs.tint.setXYZW(count,c.r,c.g,c.b,a)
  if(dots)attrs.size.setX(count,size)
  count++
 }
 function finish(){
  geometry.setDrawRange(0,dots?count:max(0,count-2)*3)
  for(const attr of Object.values(attrs)){
   attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=count>0
  }
  count=0
 }
 return {put,finish}
}

export function choreography(scene,common,cue){
 const show=score(),custom=[],lines=stream(scene,false,65536),dots=stream(scene,true,14500)
 const state={clock:1.54,running:!matchMedia('(prefers-reduced-motion: reduce)').matches,form:0}
 const smoke=Array.from({length:14},()=>{
  const m=new T.Mesh(new T.PlaneGeometry(),new T.ShaderMaterial({
   uniforms:{tint:{value:new T.Color()},age:{value:0},power:{value:0}},
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:common+`varying vec2 v;uniform vec3 tint;uniform float age,power;
    void main(){
     vec2 q=v-.5;float r=length(q);
     float cloud=fb(q*9.+vec2(age*.23,0.)+2.*fb(q*7.-age*.14));
     float w=pow(max(0.,1.-r*2.),1.6)*(.24+cloud*cloud*2.);
     gl_FragColor=vec4(tint,w*power);
     #include <colorspace_fragment>
    }`
  }))
  scene.add(m);return m
 })
 let serial=0
 function launch(){
  if(custom.length>=4)custom.shift()
  state.running=true
  const f=state.form,idx=++serial
  const e=shell(0,[0,-14,12,0][idx%4],24+idx%3*3,13,f,f===2?1:f===1?0:idx%6,idx+300)
  e.t=state.clock+e.rise+.025
  custom.push(e)
 }
 function restart(){state.clock=-1.55;state.running=true;custom.length=0}
 const shades=Array.from({length:7},()=>new T.Color())
 const reflections=Array.from({length:7},()=>new T.Vector4())
 const wash=new T.Color(),white=new T.Color(0xfff6cc)
 function render(dt,aspect,quality,night){
  const step=state.running?dt:0
  state.clock+=step
  const narrow=sat((1.23-aspect)/.83),spread=1-narrow*.55,scale=1-narrow*.33
  let clouds=0,columns=0
  for(const v of reflections)v.set(0,0,0,0)
  wash.setRGB(0,0,0)
  function draw(e,a){
   const {z,r,type,col,stars,rise}=e,x=e.x*spread,y=e.y*.935
   if(a< -rise||a>5)return
   if(a+rise<step)cue('rise',x,z,r,type)
   if(a<0){
    const u=1+a/rise
    for(let j=0;j<32;j++){
     const k=max(0,u-j*.008),p=k*(1.67-.67*k),h=y*p+.42
     dots.put(x*(.72+.28*k)+.084*sin(h*2+j),h,z,white,(1-j/32)**2,j?5:17)
    }
    return
   }
   if(a<step)cue('burst',x,z,r,type)
   const flash=exp(-a*6.7),light=flash*1.4+exp(-a*1.33)*.63
   if(columns<reflections.length){
    const power=(.21*flash+.054*sat((2.42-a)*.85))*r/13*night
    reflections[columns++].set(x,z,r,power)
    shades[columns-1].copy(col)
   }
   wash.r+=light*col.r;wash.g+=light*col.g;wash.b+=light*col.b
   if(clouds<smoke.length){
    const m=smoke[clouds++],u=m.material.uniforms
    m.visible=true;m.position.set(x+a*1.5,y+.54*a,z-5)
    m.scale.setScalar(r*scale*(1.7+a*.64))
    u.age.value=a;u.power.value=(.49*flash+.18*exp(-a*.61))*sat(5-a)
    u.tint.value.copy(col).lerp(white,.35*flash)
   }
   if(a>3.94)return
   dots.put(x,y,z,col,light*.48,140);dots.put(x,y,z,white,light,42)
   const drop=type===1?1.67:type===4?1.57:1.03
   const range=type===1?1.82:type===2||type===3?.52:1.39
   const steps=quality===0?9:15
   for(let i=0;i<stars.length;i++){
    const s=stars[i],life=s.life
    if(a>life||quality===0&&i%4===3)continue
    const fade=sat((life-a)*1.88),speed=scale*(type===1?1.14:1.21)
    const length=min(a,range*(.77+.25*cos(s.seed)))
    let px,py,pz,nx=0,ny=0
    for(let j=0;j<=steps;j++){
     const k=j/steps,t=a-k*length,d=speed*(1-exp(-t*1.43))
     const xx=x+d*s.x+.22*t*t+.067*sin(s.seed+t*6)*t
     const yy=y+d*s.y-drop*t*t,zz=z+d*s.z
     if(!j){
      const glitter=.65+.35*sin(a*18+s.seed)
      dots.put(xx,yy,zz,s.tint,fade,10+glitter*4)
      dots.put(xx,yy,zz,white,fade*glitter,type===2?7:5)
      if(i%5===0)dots.put(xx,yy,zz,s.tint,.31*fade,33)
      lines.put(xx,yy,zz,s.tint,0);lines.put(xx,yy,zz,s.tint,0)
     }else{
      const vx=xx-px,vy=yy-py,w=(.032+.053*(1-k))*(1+.25*sin(s.seed))/Math.sqrt(vx*vx+vy*vy+.00001)
      nx=vy*w;ny=-vx*w
     }
     const ember=.5+.5*sin(s.seed*21+t*33)
     const strength=Math.sqrt(1-k)*fade*(type===1?.43+.57*ember:.93)
     lines.put(xx+nx,yy+ny,zz,s.tint,strength);lines.put(xx-nx,yy-ny,zz,s.tint,strength)
     if(j&&ember>.81)dots.put(xx,yy,zz,white,fade*(1-k*.58),3.8)
     px=xx;py=yy;pz=zz
    }
    lines.put(px,py,pz,s.tint,0);lines.put(px,py,pz,s.tint,0)
   }
  }
  for(const e of show){
   const delta=state.clock-e.t
   if(delta>=-2)draw(e,(delta+2)%span-2)
  }
  for(let i=custom.length-1;i>=0;i--){
   const age=state.clock-custom[i].t
   if(age>5)custom.splice(i,1);else draw(custom[i],age)
  }
  for(let i=clouds;i<smoke.length;i++)smoke[i].visible=false
  lines.finish();dots.finish()
  return wash.multiplyScalar(.25+.75*night)
 }
 return {state,launch,restart,render,reflections,shades}
}
