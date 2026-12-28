import {timber, bouquet, random} from './detail.js'
import * as T from 'three'

// The alpine world shares the lake's clock, sky palette and weather uniforms.
export function createSummit({env,common,sky,skyHeader,skyWeather,group,batch,paint,shineMap,forestMat,pinePlane,V,C,lights,solid,frost}){
 const scene=new T.Scene(),state={fire:true,aurora:true}
 const lamps=lights.map(l=>l.clone());scene.add(...lamps)
 let seed=918273
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 const {sin,cos,PI:pi,abs,max,min,exp}=Math,ta=pi*2
 const aurora={value:1}
 const uniforms={...env,aurora,frost}
 const shader=(fragmentShader,vertexShader=`varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`)=>new T.ShaderMaterial({
  side:T.DoubleSide,uniforms,vertexShader,fragmentShader:common+`
  varying vec3 pos;
  uniform vec3 topC,midC,rim,sun;
  uniform float night,cloud,dusk,time,aurora,frost;
  `+fragmentShader
 })
 function mesh(geo,material,x=0,y=0,z=0,parent=scene){
  const o=new T.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);return o
 }
 // A great circle inclined to the horizon. Patchy emission and dark dust lanes.
 const dome=sky.material.clone()
 dome.uniforms=uniforms
 dome.defines={SUMMIT:1}
 dome.fragmentShader=skyHeader+`
 uniform float aurora;
 void main(){
 vec3 d=normalize(pos-cameraPosition);
 float y=max(0.,d.y),dist=length(d-sun);
 vec3 moon=normalize(vec3(-.295,.39,-.9));
 vec3 col=mix(rim,midC,smoothstep(-.06,.24,y));
 col=mix(col,topC,smoothstep(.11,.64,y));
 if(night>0.001){
  vec2 u=d.xy+vec2(.18,.35)*d.z;
  float dust=fb(u*14.+.6*fb(u*32.));
  float knots=fb(u*65.+dust*1.9);
  float ridge=dot(d,normalize(vec3(-.49,1.,.337)))+.122*(dust-.51)+.048*(knots-.5);
  float core=exp(-abs(ridge)*11.5);
  float lane=smoothstep(.012,.089,abs(ridge-.018+.036*(knots-.5)));
  float lum=core*(.4+lane)*pow(.06+.62*dust+.55*knots,3.);
  vec3 galaxy=mix(vec3(.23,.29,.82),vec3(1.,.51,.43),smoothstep(.27,.74,knots+.24*dust));
  col+=night*(galaxy*lum*.59+vec3(.025,.06,.17)*core);
  vec2 q=d.xz/(1.+y)*720.;
  float r=hash(floor(q));
  float faint=step(.985-.22*core*knots,r)*(1.-smoothstep(0.,.25,length(fract(q)-.5)));
  col+=night*vec3(.18,.21,.32)*faint*(1.+2.*core);
  // Multiple rippling curtains, rendered in angular space.
  if(aurora>.001){
   float a=atan(d.x,-d.z),t=time*.074;
   for(int i=0;i<2;i++){
    float b=float(i);
    float u=a+sin(3.*a+t+1.53*b)*.09;
    float fold=.183+.071*b+.072*sin(4.*u+t+2.*b)+.038*sin(9.*u-1.2*t+b)+.014*sin(18.*u+t);
    float h=y-fold;
    float veil=smoothstep(-.046,.025,h)*exp(-max(h,0.)*10.);
    float threads=.52+.35*n(vec2(u*73.,t))+.13*n(vec2(342.*u,t));
    float patches=.52+.42*sin(6.*u-t+b);
    vec3 color=mix(vec3(.024,.53,.37),vec3(.28,.064,.56),smoothstep(.01,.24,h));
    col+=color*veil*threads*patches*night*aurora*(1.-b*.42);
   }
  }
 }
 vec2 uv=d.xz/(y+.085)*vec2(1.4,2.1)+vec2(.01*time,2.);
 `+skyWeather
 const skyMesh=mesh(sky.geometry,dome);skyMesh.renderOrder=-100

 // Point stars stay legible across pixel densities, including on the zenith view.
 const stars=[],radii=[]
 for(let i=0;i<8200;i++){
  const y=rnd(),a=rnd()*ta,r=Math.sqrt(1-y*y)
  stars.push(410*r*sin(a),410*y,410*r*cos(a));radii.push(rnd()**7)
 }
 const buf=new T.BufferGeometry()
 buf.setAttribute('position',new T.Float32BufferAttribute(stars,3))
 buf.setAttribute('mag',new T.Float32BufferAttribute(radii,1))
 const starMat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float mag;uniform float time;varying float glow,m;
   void main(){m=mag;glow=.69+.3*sin(time*1.5+position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=2.2+m*5.;}`,
  fragmentShader:`uniform float night,cloud;varying float glow,m;
   void main(){vec2 p=abs(gl_PointCoord-.5);float h=length(p);
    float f=exp(-h*9.)+m*.45*exp(-min(p.x,p.y)*32.)*(1.-smoothstep(.1,.5,h));
    gl_FragColor=vec4(mix(vec3(.58,.76,1.),vec3(1.,.91,.8),m),night*(1.-cloud)*glow*f*1.74);}`})
 scene.add(new T.Points(buf,starMat))
 // Continuous rings of ridges, with several strips down each face for spurs and snow.
 for(let j=0;j<4;j++){
  const R=[307,188,99,56][j],N=710,rows=12,points=[],idx=[]
  const noise=Array.from({length:1024},rnd)
  function sample(u,k){
   let p=u*k,i=Math.floor(p),f=p-i
   return noise[i%k]*(1-f)+noise[(i+1)%k]*f
  }
  for(let i=0;i<=N;i++){
   const u=i/N,a=u*ta
   let h=.172*sample(u,14+j)+.092*sample(u,33)+.032*sample(u,110)+.013*sample(u,354)
   h+=.107*exp(-((a-.48)**2)*102)+.095*exp(-((a-5.98)**2)*108)
   h-=.066+j*.063
   for(let k=0;k<rows;k++){
    let v=k/(rows-1),r=R*(1-.42*v+.04*cos(a*12+v*4)+.018*sin(a*33-v*4))
    const bend=a+.14*v*sin(a*8+v*3)+.025*sin(v*4)*cos(a*15)
    const spur=sin(pi*v)*(.13*sample((u+.033*v)%1,50)+.05*sample(u,182)-.096)
    const y=(1-v)*h*R-v*34+R*spur
    points.push(r*sin(bend),y,-r*cos(bend))
    let p=i*rows+k
    if(i&&k)idx.push(p,p-1,p-rows,p-1,p-rows-1,p-rows)
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(idx)
  mesh(g,shader(`void main(){
    float layer=`+j.toFixed(1)+`;
    float angle=atan(pos.x,-pos.z);
    float altitude=pos.y/length(pos.xz);
    vec2 p=vec2(angle*34.,altitude*27.);
    p.x+=1.31*sin(10.*angle+4.*altitude)+1.21*altitude+fb(p)*.68;
    float vein=fb(p*vec2(1.28,.42));
    float light=smoothstep(.22,.72,vein+.22*sin(angle*28.+altitude*24.));
    float slope=altitude+(vein-.52)*.18+.046*(fb(p*7.)-.5);
    float snow=smoothstep(.109,.134,slope+.032*frost);
    vec3 rock=mix(vec3(.036,.062,.145),vec3(.18,.23,.39),light);
    vec3 ice=mix(vec3(.36,.46,.75),vec3(1.,.96,.94),light);
    ice=mix(ice,vec3(.42,.29,.57)+vec3(.82,.41,.21)*light,dusk);
    vec3 c=mix(rock*(.75-.17*layer),ice,snow);
    c=mix(c,c*vec3(.07,.114,.24),night);
    float haze=clamp(.43-.118*layer+.54*cloud+.34*(1.-smoothstep(-13.,12.,pos.y)),0.,.98);
    vec3 foggy=mix(c,rim,haze*haze);
    float mist=(1.-smoothstep(-8.,-.4,pos.y+vein*3.))*.73;
    vec3 hazeTint=mix(vec3(.72,.78,.96),vec3(1.,.68,.52),dusk);
    gl_FragColor=vec4(mix(foggy,mix(hazeTint,vec3(.067,.084,.22),night),mist),1.);
    #include <colorspace_fragment>
   }`))
 }
 const clouds=new T.PlaneGeometry(602,602,115,115)
 const puff=clouds.attributes.position
 for(let i=0;i<puff.count;i++){
  const x=puff.getX(i),y=puff.getY(i)
  puff.setZ(i,1.86*sin(x*.076+sin(y*.093))+1.17*cos(y*.158+sin(x*.205))+.75*rnd())
 }
 const sea=mesh(clouds,shader(`
 void main(){
  vec2 p=(pos.xz+vec2(1.,.26)*time*.81)*.046;
  float value=1.-abs(fb(p+fb(p*1.7))-.59)*1.78;
  float vapour=fb(p*2.2+value);
  float edge=smoothstep(.39,.80,value*.55+.38*vapour+.18*fb(p*6.8));
  vec3 shade=mix(vec3(.31,.51,.78),vec3(.41,.24,.54),dusk);
  vec3 light=mix(vec3(1.,.97,.93),vec3(1.14,.73,.51),dusk);
  vec3 sea=mix(shade,light,edge)*(.83+.31*vapour);
  sea=mix(sea,sea*vec3(.08,.135,.31),night);
  sea=mix(sea,rim,.048+.52*cloud+.24*smoothstep(40.,185.,length(pos.xz)));
  gl_FragColor=vec4(sea,1.);
  #include <colorspace_fragment>
 }`,`varying vec3 pos;void main(){vec4 p=modelMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`),0,-8,0)
 sea.rotation.x=-pi/2
 // Head and tapered tail of each shooting star lie along a direction in world space.
 const trail=paint(256,32,(c,w,h)=>{
  for(let i=0;i<w;i++){
   const f=i/w
   c.fillStyle='rgba(187,216,255,'+(f*f)+')';c.fillRect(i,16-f*2,1,1+4*f)
   c.fillStyle='rgba(126,180,255,'+(.19*f)+')';c.fillRect(i,16-f*5,1,1+10*f)
  }
  const g=c.createRadialGradient(244,16,0,244,16,14)
  g.addColorStop(0,'white');g.addColorStop(1,'#c7fcff00');c.fillStyle=g;c.fillRect(230,0,26,32)
 })
 const meteors=Array.from({length:7},()=>{
  let mat=new T.SpriteMaterial({map:trail,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  let m=new T.Sprite(mat);scene.add(m);m.visible=false
  return {m,start:-5}
 })
 let next=1.5
 function shoot(t,camera,all){
  const side=V(1,0,0).applyQuaternion(camera.quaternion),up=V(0,1,0).applyQuaternion(camera.quaternion)
  const width=Math.tan(camera.fov*pi/360)/camera.zoom
  for(let i=0;i<(all?7:1);i++){
   const o=meteors[i],a=.32+rnd()*.42
   o.start=t+i*.27;o.m.material.rotation=pi+a
   o.origin=camera.getWorldDirection(V()).addScaledVector(side,(rnd()-.36)*width*camera.aspect).addScaledVector(up,(.25+rnd()*.51)*width)
   o.motion=side.clone().multiplyScalar(-cos(a)).addScaledVector(up,-sin(a)).multiplyScalar(.68*width)
   o.m.scale.set(53*width,6*width,1)
  }
  next=t+7+rnd()*12
 }


 const camp=group(scene),b=batch(camp),{box,line,add,orb}=b
 const wood=0x875135,dark=0x40283a,cream=0xffdda0,iron=0x46343e
 const black=new T.MeshBasicMaterial({color:0xffcc68})
 const rock=new T.IcosahedronGeometry(1,1),blade=new T.ConeGeometry(1,1,4),up=V(0,1,0)
 const stonePos=rock.attributes.position
 for(let i=0;i<stonePos.count;i++){
  const v=V().fromBufferAttribute(stonePos,i)
  v.multiplyScalar(.94+.134*sin(v.x*8+v.y*12+v.z*16))
  stonePos.setXYZ(i,v.x,v.y,v.z)
 }
 rock.computeVertexNormals()
 const haloMat=new T.SpriteMaterial({map:shineMap,depthWrite:false,blending:T.AdditiveBlending,color:0xffad54})
 function halo(parent,x,y,z,r,mat=haloMat){
  const o=new T.Sprite(mat);o.position.set(x,y,z);o.scale.setScalar(r);parent.add(o);return o
 }
 const ring=new T.TorusGeometry(1,.056,6,24),flat=new T.Quaternion().setFromAxisAngle(V(1,0,0),pi/2)
 function lamp(x,y,z){
  for(let side of [-1,1]){
   line(iron,[x,y+side*.14,z],[x,y+side*.18,z],.144)
   for(let s of [-1,1])line(iron,[x+s*.087,y-.16,z+side*.085],[x+s*.087,y+.16,z+side*.085],.014)
  }
  line(cream,[x,y-.145,z],[x,y+.145,z],.111,black)
  add(blade,wood,x,y+.213,z,.226,.136,.226)
  for(let h of [-.14,.14])add(ring,0xeaa451,x,y+h,z,.145,.145,.145,flat)
  add(ring,iron,x,y+.337,z,.07,.079,.158)
  orb(cream,x,y+.296,z,.036)
  halo(scene,x,y,z,1.36)
 }
 const ground=(x,z)=>-.022*max(0,Math.hypot(x,z)-3.9)**2+.052*sin(x*2.1+z*.56)*sin(z*2)*min(1,abs(x)/3)
 const hill=new T.PlaneGeometry(42,42,121,121);hill.rotateX(-pi/2)
 const v=hill.attributes.position,colors=[]
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),z=v.getZ(i),r=Math.hypot(x,z)
  v.setY(i,ground(x,z)+min(1,max(0,r-4))*(rnd()-.5)*.19)
  const c=C(0x476146).lerp(C(0x799b51),rnd()*.54).lerp(C(0xb28156),max(0,min(1,2-r*.55+.24*sin(x*3))))
  const occlusion=(dx,dz,w,d)=>exp(-((dx/w)**2+(dz/d)**2))
  const shadow=max(occlusion(x+2.49,z+.68,1.87,1.5),occlusion(x-.06,z-1.24,.9,.84),
    occlusion(x-2.06,z-1.37,.51,.46),occlusion(x+1.35,z-1.91,.52,.58),
    occlusion((x-2.1)*.82-(z-.12)*.57,(x-2.1)*.57+(z-.12)*.82,1.03,.42))
  c.multiplyScalar(max(.13,1-1.25*shadow))
  colors.push(...c.toArray())
 }
 hill.setAttribute('color',new T.Float32BufferAttribute(colors,3));hill.computeVertexNormals()
 const turf=solid.clone();turf.vertexColors=true;turf.onBeforeCompile=solid.onBeforeCompile
 const scatter=random(842)
 turf.map=paint(512,512,(c,w,h)=>{
  c.fillStyle='#dddbc5';c.fillRect(0,0,w,h)
  for(let i=0;i<18000;i++){
   c.fillStyle=i%2?'#564b323d':'#fffedf60'
   c.fillRect(scatter()*w,scatter()*h,scatter()*5,scatter()*3)
  }
 })
 turf.map.wrapS=turf.map.wrapT=T.RepeatWrapping;turf.map.repeat.set(17,17)
 mesh(hill,turf)
 const pine=new T.MeshBasicMaterial({map:forestMat.map,alphaTest:.44,side:T.DoubleSide})
 for(let i=0;i<180;i++){
  const a=rnd()*ta,r=7+rnd()*10,x=r*sin(a),z=r*cos(a),h=1.6+rnd()**2*7.8
  if(z<0&&abs(x)<r*.84||z>0&&(abs(x)<r*.5||x>0&&abs(x)<r*.93))continue
  for(let k of [-.52,.82])add(pinePlane,[0x496f68,0x6e9590,0x83a094][i%3],x,ground(x,z)-.46,z,h*.52,h,1,new T.Quaternion().setFromAxisAngle(up,k),pine)
 }
 for(let i=0;i<325;i++){
  const a=ta*rnd(),r=4.4+rnd()*8,x=r*sin(a),z=r*cos(a),w=.09+rnd()**3*1.12
  if(abs(x)<2.9)continue
  add(rock,[0x715960,0x7c7376,0x505265][i%3],x,ground(x,z)-.17*w,z,w,w*.69,w*.82,new T.Quaternion().setFromAxisAngle(up,rnd()*6))
 }
 // Tapered blades with darker roots. Animate only the tips, in one draw call.
 const grass=new T.BufferGeometry(),xyzGrass=[],rgb=[],weights=[],indices=[]
 const {bloom}=bouquet(b)
 for(let i=0;i<4800;i++){
  let x=scatter()*16-8,z=scatter()*13-6
  if(Math.hypot(x,z)<2.53+scatter()*.71||x<-1&&x>-4.7&&abs(z)<2.24)continue
  let y=ground(x,z)-.036,h=.114+scatter()**2*.27
  const tint=C([0x719542,0xa7b851,0x628746,0x87b968][i%4])
  for(let j=0;j<7;j++){
   let a=j*2.4+i,r=scatter()*.12,l=h*(.47+.68*scatter()),w=.009+.014*scatter(),start=weights.length
   for(let [u,s] of [[0,-1],[0,1],[.51,-.61],[.51,.61],[1,0]]){
    const d=r+u*u*l*.5
    xyzGrass.push(x+cos(a)*d-s*w*sin(a),y+u*l,z+sin(a)*d+s*w*cos(a))
    rgb.push(...tint.clone().multiplyScalar(.19+u*1.2).toArray())
    weights.push(u*u)
   }
   for(let k of [0,1,2,2,1,3,2,3,4])indices.push(start+k)
  }
  if(i%12===0&&abs(x)<5.8&&abs(z)<5.2){
   let c=[0xffc040,0xffefe4,0xf69cbd,0xe69168][Math.floor(scatter()*4)]
   line(0x5e8b44,[x,y,z],[x,y+h+.11,z],.007)
   bloom(c,x,y+h+.11,z,.055+scatter()*.045,i*2.4,.66,6)
  }
 }
 grass.setAttribute('position',new T.Float32BufferAttribute(xyzGrass,3))
 grass.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 grass.setAttribute('tip',new T.Float32BufferAttribute(weights,1))
 grass.setIndex(indices);grass.computeVertexNormals()
 const meadow=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 meadow.onBeforeCompile=shader=>{
  solid.onBeforeCompile(shader)
  shader.uniforms.windTime=env.time
  shader.vertexShader='uniform float windTime;attribute float tip;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   transformed.x+=tip*(.044*sin(position.x*1.6+position.z*3.+windTime*1.91)+.024*sin(windTime*3.+position.z));`)
 }
 mesh(grass,meadow)
 // Canvas shelter with a sagging ridge, front flaps, bunting and guy ropes.
 const tent=group(scene,-2.49,.018,-.68)
 tent.rotation.y=.72
 const tb=batch(tent),fabric=new T.MeshPhongMaterial({side:T.DoubleSide,color:0xfca454,emissive:0x9e3a0c,shininess:3})
 const canvas=paint(768,768,(c,w,h)=>{
  const g=c.createRadialGradient(398,346,42,390,342,515)
  g.addColorStop(0,'#fffff1');g.addColorStop(.68,'#f0bc88');g.addColorStop(1,'#823c36')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  for(let i=0;i<w;i++){
   c.fillStyle=i%2?'#ffefbd1a':'#60231713';c.fillRect(i,0,1,h);c.fillRect(0,i,w,1)
  }
  for(let x of [14,369,395,754]){
   c.fillStyle='#993b2566';c.fillRect(x-3,0,7,h)
   c.fillStyle='#ffeacb99';for(let i=0;i<h;i+=11)c.fillRect(x+3,i,2,6)
  }
  for(let x=0;x<w;x+=42){
   c.fillStyle='#963e2e';c.beginPath();c.moveTo(x,681);c.lineTo(x+21,651);c.lineTo(x+42,681);c.fill()
   c.fillStyle='#ffe7ac';c.beginPath();c.arc(x+21,672,4,0,ta);c.fill()
   c.fillRect(x,687,42,4)
  }
  c.fillStyle='#883629';c.fillRect(0,721,w,47)
  c.fillStyle='#ffc477';c.fillRect(0,730,w,6)
 })
 fabric.map=fabric.emissiveMap=canvas;fabric.emissive.set(0xd66521)
 const inner=new T.MeshPhongMaterial({side:T.DoubleSide,color:0xe6a453,emissive:0x7f310f})
 
 function sheet(points,idx,mat){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));geometry.setIndex(idx);geometry.computeVertexNormals()
  if(mat===fabric){
   const uv=[]
   for(let i=0;i<=18;i++)for(let j=0;j<=12;j++)uv.push(j/12,1-i/18)
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  return mesh(geometry,mat,0,0,0,tent)
 }
 const cloth=(s,u,z)=>[s*(1.68*u-(.143+.028*sin(9*z)+.017*sin(z*17+u*7))*sin(pi*u)),.06+(2.46-.19*(1-(z/1.55)**2))*(1-u),z]
 for(let s of [-1,1]){
  const points=[],idx=[]
  for(let i=0;i<=18;i++)for(let j=0;j<=12;j++){
   let k=i*13+j
   points.push(...cloth(s,i/18,j/12*3.1-1.55))
   if(i&&j)idx.push(k,k-1,k-13,k-13,k-1,k-14)
  }
  sheet(points,idx,fabric)
  for(let z of [-1.55,0,1.55]){
   for(let i=0;i<12;i++)tb.line(wood,cloth(s,i/12,z),cloth(s,(i+1)/12,z),.024)
   const end=[s*2.01,.03,z*1.19]
   tb.line(cream,cloth(s,.59,z),end,.011)
   tb.line(iron,end,[end[0],.16,end[2]],.033)
  }
  tb.line(dark,[s*1.68,.063,-1.55],[s*1.68,.063,1.55],.062)
  sheet([0,2.52,1.547,s*1.68,.05,1.547,s*1.27,.05,1.547,s*.465,1.39,1.55,0,2.16,1.55],[0,1,3,1,2,3,0,3,4],inner)
  tb.line(0xfba44a,[0,2.16,1.57],[s*1.27,.056,1.57],.067)
  tb.line(wood,[s*.642,1.09,1.57],[s*.723,.96,1.57],.078)
  tb.line(wood,[0,2.53,s*1.54],[0,2.67,s*1.54],.041)
  if(s<0)tb.line(cream,[0,2.55,s*1.54],[0,.03,s*2.52],.009)
 }
 sheet([0,2.52,-1.55,1.68,.06,-1.55,-1.68,.06,-1.55],[0,1,2],inner)
 tb.box(dark,0,.046,0,3.29,.11,3.18)
 tb.box(0x96453e,0,.113,.54,2.51,.039,2.29)
 for(let i=0;i<10;i++)tb.box(i%2?cream:0x4b696b,0,.14,.42+i*.131,2.46,.012,.032)
 tb.orb(0x517680,0,.19,-.52,1.24,.17,.62)
 tb.orb(cream,.46,.34,-.82,.47,.19,.32)
 tb.orb(0xfdb55d,-.41,.37,-.83,.38,.22,.27)
 for(let i=0;i<=8;i++){
  const x=(i-4)*.091,y=1.78+.29*x*x
  if(i)tb.line(dark,[x-.091,1.78+.29*(x-.091)**2,1.61],[x,y,1.61],.009)
  tb.orb(cream,x,y-.042,1.61,.032,.044,.032,black)
 }
 tb.done()
 const lampLight=new T.PointLight(0xffa447,2.9,4,1.6);lampLight.position.set(0,1.11,.04);tent.add(lampLight)
 halo(tent,0,1,-.69,1.6)
 // A stump lantern, split timber bench, stacked firewood and a plaid blanket.
 const bark=new T.MeshPhongMaterial({map:timber(paint,true)})
 const grain=paint(256,256,(c,w,h)=>{
  c.fillStyle='#f4bb7b';c.fillRect(0,0,w,h)
  for(let i=1;i<18;i++){
   c.beginPath()
   for(let k=0;k<=80;k++){
    let a=ta*k/80,r=i*7+2*sin(3*a+i*.3)+sin(a*8)
    c.lineTo(128+r*cos(a),126+r*sin(a))
   }
   c.lineWidth=i%3?2:4;c.strokeStyle='#8c462778';c.stroke()
  }
 })
 const cut=new T.MeshPhongMaterial({map:grain}),disc=new T.CircleGeometry(1,26)
 function log(a,e,r){
  line(0x925132,a,e,r,bark)
  for(let [p,q] of [[a,e],[e,a]]){
   const v=V(...p),ext=v.clone().sub(V(...q)).normalize()
   add(disc,0xffdcaf,...v.addScaledVector(ext,.004).toArray(),r*.89,r*.89,1,new T.Quaternion().setFromUnitVectors(V(0,0,1),ext),cut)
  }
 }
 log([1.38,.41,.63],[2.93,.41,-.46],.236)
 for(let u of [.18,.83]){
  const x=1.38+1.55*u,z=.63-1.09*u
  line(wood,[x,-.07,z],[x,.35,z],.196)
 }
 const q=new T.Quaternion().setFromAxisAngle(up,.61)
 add(new T.BoxGeometry(),0x9b3632,2.43,.65,-.12,.62,.057,.56,q)
 for(let i of [-2,-1,1,2])add(new T.BoxGeometry(),cream,2.43+i*.091,.683,-.12-i*.064,.038,.015,.56,q)
 log([2.06,-.04,1.37],[2.06,.6,1.37],.295)
 lamp(2.06,.798,1.37)
 const stoolLight=new T.PointLight(0xffac45,1.9,2.7,1.8);stoolLight.position.set(2.06,.81,1.37);scene.add(stoolLight)
 for(let row=0;row<3;row++)for(let i=0;i<4-row;i++){
  const x=-1.69+i*.207+row*.104,y=.098+row*.172
  log([x,y,1.49+.076*cos(i*5+row)],[x+.05,y,2.18+.092*sin(i+row*3)],.098)
 }
 // Firelight, flame turbulence, and rising embers.
 const fire=group(scene,.06,0,1.24),flames=group(fire)
 for(let i=0;i<16;i++){
  let a=i*ta/16
  add(rock,i%2?0x766361:0x574650,.06+cos(a)*.63,.107,1.24+sin(a)*.63,.147,.12+rnd()*.079,.164,new T.Quaternion().setFromAxisAngle(up,a))
  if(i%2===0)log([.06+.46*cos(a),.104,1.24+.46*sin(a)],[.06+.14*cos(a),.48+.108*sin(a*3),1.24+.14*sin(a)],.088)
 }
 b.done()
 const light=new T.PointLight(0xff872b,12,6.7,1.68);light.position.y=.83;flames.add(light)
 const warm=haloMat.clone();halo(flames,0,.64,0,3.5,warm)
 for(let i=0;i<3;i++){
  const mat=shader(`uniform float offset;
  void main(){
   vec2 u=vec2(pos.x*.82+.5,pos.y*.72+.5);
   float t=time*2.71+offset;
   vec2 p=u*vec2(6.,3.)-vec2(0.,t);
   p.x+=1.5*u.y*sin(t*1.3)+fb(p)*1.4;
   float l=fb(p)+.41-abs(u.x-.5)*1.91-u.y*.91;
   float opacity=smoothstep(.025,.135,l)*smoothstep(0.,.18,u.y)*(1.-smoothstep(.87,1.,u.y));
   vec3 c=mix(vec3(1.,.15,.012),vec3(1.,.88,.32),smoothstep(.11,.48,l));
   gl_FragColor=vec4(c,opacity);
  }`)
  mat.uniforms={...uniforms,offset:{value:i*7.19}};mat.transparent=true;mat.depthWrite=false
  mesh(new T.PlaneGeometry(1.23,1.39),mat,0,.78,0,flames).rotation.y=i*pi/3
 }
 const debris=new T.BufferGeometry(),xyz=new T.Float32BufferAttribute(new Float32Array(120),3)
 debris.setAttribute('position',xyz)
 const sparks=new T.Points(debris,new T.PointsMaterial({color:0xffb33c,map:shineMap,size:.068,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 sparks.frustumCulled=false;flames.add(sparks)
 function frame(camera,target,angle){
  const a=camera.aspect,phone=a<.87
  if(angle===7){
   camera.position.set(phone?-.34:.13,phone?1.94:1.79,phone?9.15:8.46)
   target.set(phone?-.54:0,phone?2.98:2.43,0);camera.fov=phone?76:57
  }else if(angle===8){
   camera.position.copy(tent.localToWorld(V(0,.87,.35)))
   target.copy(tent.localToWorld(V(0,1.11,4)));camera.fov=phone?87:76
  }else if(angle===9){
   camera.position.set(-3,6.65,-9.47);target.set(-9.6,5.78,-17);camera.fov=phone?72:53
  }else{
   camera.position.set(0,2.27,-5);target.set(.5,10,-15);camera.fov=phone?86:76
  }
 }
 tent.updateMatrixWorld()
 const local=V(),inv=tent.matrixWorld.clone().invert()
 function sheltered(x,y,z){
  const p=local.set(x,y,z).applyMatrix4(inv)
  return abs(p.z)<1.6&&p.y<2.58-abs(p.x)*1.43
 }
 function update(t,dt,camera,quality){
  // Each randomly positioned blade uses nine indices. Draw a stable subset on battery saver.
  grass.setDrawRange(0,quality===0?9*Math.floor(grass.index.count/18):grass.index.count)
  lamps.forEach((l,i)=>{
   const source=lights[i];l.color.copy(source.color);l.intensity=source.intensity;l.position.copy(source.position)
   if(l.groundColor)l.groundColor.copy(source.groundColor)
  })
  const night=env.night.value,cloud=env.cloud.value
  pine.color.copy(forestMat.color).multiplyScalar(1.3+.74*night)
  aurora.value+=(+state.aurora-aurora.value)*(1-exp(-dt*2.4))
  if(t>=next&&night>.44&&cloud<.3)shoot(t,camera,false)
  for(const {m,start,origin,motion} of meteors){
   let f=(t-start)/1.15
   m.visible=f>=0&&f<1
   if(!m.visible)continue
   m.position.copy(origin).addScaledVector(motion,f).multiplyScalar(172).add(camera.position)
   m.material.opacity=sin(f*pi)*night*(1-cloud)
  }
  flames.visible=state.fire
  const pulse=1+.09*sin(t*15)+.074*cos(t*11)+.04*cos(t*23)
  light.intensity=(5.1+night*4.6)*pulse;warm.opacity=(.31+night*.3)*pulse
  for(let i=0;i<40;i++){
   const d=(t*(.38+.13*sin(i))+i*.318)%1
   xyz.setXYZ(i,.21*sin(i*23+3*d)+d*d*.46,.4+1.52*d,.22*cos(i*27+d*5))
  }
  xyz.needsUpdate=true
 }
 return {scene,state,frame,update,sheltered,shoot}
}
