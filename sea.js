import {timber, bouquet, random, lathe} from './detail.js'
import * as T from 'three'

// The shore, boat and two dive sites share the global sky and weather clock.
export function createSea({env,common,sky,group,batch,paint,shineMap,V,C,lights}){
 const scene=new T.Scene(),surface=group(scene),deep=group(scene)
 const lamps=lights.map(l=>l.clone());scene.add(...lamps)
 const state={sway:!matchMedia('(prefers-reduced-motion: reduce)').matches,fish:true}
 const {PI:pi,sin,cos,max,abs}=Math,ta=pi*2
 let seed=2191
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 function mesh(parent,geo,mat,x=0,y=0,z=0){
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
 }
 const foam={value:-100},splash={value:new T.Vector2()},storm={value:0},mode={value:0}
 const uniforms={...env,foam,splash,storm,mode}
 const header=common+`
 uniform float time,night,dusk,cloud,foam,storm,mode;
 uniform vec3 rim,sun,midC,topC;
 uniform vec2 splash;
 varying vec3 p;
 float beach(float x){float a=max(0.,abs(x)-3.);return 1.48*sin(x*.20)+.44*sin(.89*x)-.037*min(9.,x*x)+.094*a*a;}
 float waves(vec2 q){
  return (.051*sin(q.y*2.5-time*1.67+sin(q.x*.94))+.026*sin(q.x*2.13+q.y*3.1+time*1.32)+.052*sin(q.y*.82-time*1.24))*(1.+storm*.7);
 }
 float caustic(vec2 x){
  float t=time*.43;
  vec3 q=vec3(x*.84,t*.42);
  mat3 m=mat3(-2.,-1.,2.,3.,-2.,1.,1.,2.,2.);
  vec3 a=m*q*.53,b=m*a*.47,c=m*b*.43;
  float d=min(length(fract(a)-.5),min(length(fract(b)-.5),length(fract(c)-.5)));
  return smoothstep(.36,.61,d);
 }
 `
 function shader(body,vertex='p=position;',opt={}){
  return new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:header+`
  void main(){`+vertex+`gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:header+`void main(){`+body+`
  #include <colorspace_fragment>
  }`,...opt})
 }
 const dome=mesh(surface,sky.geometry,sky.material);dome.renderOrder=-100
 // A continuous sand and water surface. Shore distance governs crest foam, tint and wet sand.
 const grid=new T.PlaneGeometry(2,2,236,236);grid.rotateX(-pi/2)
 const pos=grid.attributes.position
 const extend=u=>u*21+Math.sign(u)*318*abs(u)**5
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,extend(pos.getX(i)),0,extend(pos.getZ(i)))
 const water=mesh(surface,grid,shader(`
  vec2 q=p.xz;
  vec3 v=normalize(cameraPosition-p);
  float t=time,d=length(cameraPosition-p);
  float swell=waves(q);
  float shore=beach(q.x)-q.y;
  float edge=shore+.41*sin(t*1.19+q.x*.45)+swell*3.4;
  float depth=smoothstep(-.35,16.,shore);
  float ripples=fb(q*vec2(1.43,3.2)+vec2(.21*t,-.47*t));
  float chop=fb(q*vec2(4.7,9.1)+vec2(3.*ripples,.58*t));
  float grain=hash(floor(q*512.));
  vec3 sand=mix(vec3(.97,.61,.33),vec3(1.,.91,.78),.2+.31*grain+.38*ripples);
  sand*=.68+.32*smoothstep(.26,1.49,-shore);
  sand*=1.-.31*exp(-abs(q.x+4.-.36*q.y))*smoothstep(.18,1.,-shore);
  // Project the palm crown onto the upper beach, with a soft moving penumbra.
  if(shore<0.){
   vec2 palm=q-vec2(-3.04+.09*sin(t*.64),3.52);
   float a=atan(palm.y,palm.x)+.09*ripples;
   float f=length(palm);
   float frond=1.-smoothstep(.06,.48,abs(sin(a*5.5+.49*sin(a*4.)+.13*f)));
   frond*=.42+.58*smoothstep(-.62,.2,sin(f*27.+a*13.));
   float shade=(.23+.47*frond)*(1.-smoothstep(1.52,3.07+.45*cos(a*7.),f));
   shade+=.41*smoothstep(1.79,3.34,abs(q.x)+ripples*.52)*smoothstep(.0,1.47,q.y);
   sand*=mix(vec3(1.),vec3(.27,.45,.66),min(1.,shade)*(1.-.55*cloud));
  }
  vec2 uv=q+.32*ripples+.085*chop;
  float light=caustic(uv*1.76);
  vec3 shallow=mix(vec3(.39,.96,.83),vec3(.014,.73,.75),smoothstep(.5,6.,shore));
  vec3 sea=mix(shallow,vec3(.001,.28,.54),depth);
  sea=mix(sea,vec3(.008,.11,.29),smoothstep(16.,54.,shore));
  sea+=vec3(.31,.6,.48)*light*(1.-depth)*(.38+.52*ripples);
  sea*=.79+.44*ripples+.18*(chop-.5);
  sea=mix(sea,rim,.55*smoothstep(60.,205.,d));
  sea=mix(sea,vec3(.12,.21,.27),cloud*.59);
  float fresnel=pow(1.-clamp(v.y,0.,1.),3.4);
  float mirror=clamp(.27+1.33*(ripples-.48)+.68*(chop-.5),0.,1.);
  vec3 tint=mix(rim,midC,smoothstep(.04,.36,v.y));
  sea=mix(sea,tint,fresnel*(.23+mirror*.68));
  vec3 c=mix(sand,sea,smoothstep(-.12,1.65,edge));
  c*=mix(vec3(1.),vec3(1.,.56,.48),dusk*.69);
  c*=mix(vec3(1.),vec3(.038,.062,.147),night);
  vec2 normal=vec2(ripples-.5,chop-.5);
  vec3 r=reflect(-v,normalize(vec3(normal.x*.38,1.,normal.y*.71)));
  float sunlit=max(0.,dot(sun,r));
  float glints=pow(sunlit,156.)+pow(sunlit,1650.)*2.;
  float glitter=smoothstep(.764,.91,chop)*smoothstep(.4,.7,ripples);
  c+=(glints*vec3(1.,.84,.48)+glitter*1.7)*(1.-cloud)*(1.-night)*smoothstep(.0,.3,edge);
  float wash=edge+.18*(ripples-.5)+.16*(chop-.5);
  float lace=(1.-smoothstep(.032,.24,abs(wash)))*(.48+.52*chop);
  lace+=.58*smoothstep(.57,.82,light+.21*grain)*(1.-smoothstep(.08,.61,abs(wash-.08)));
  float curl=abs(fract(shore*.29+t*.19+.13*ripples)-.5);
  lace+=smoothstep(.56,.82,chop+light*.2)*(1.-smoothstep(.0,.135,curl))*smoothstep(.0,.42,edge)*(1.-depth);
  float age=t-foam;
  float pulse=0.;
  for(int i=0;i<3;i++){
   float a=age-float(i)*.32;
   pulse+=step(0.,a)*exp(-abs(length(q-splash)-a*2.4)*8.)*max(0.,1.-a*.27);
  }
  pulse*=smoothstep(-.21,.17,edge);
  float bio=(.042+1.18*light+glitter*6.)*exp(-abs(edge)*.36)+.52*exp(-abs(edge)*1.8);
  c=mix(c,vec3(1.),clamp(lace+pulse,0.,1.)*(1.-night*.85));
  c+=vec3(.005,.68,1.)*(.94*lace+bio+.23*glitter+2.*pulse)*night*smoothstep(-.38,.24,edge);
  vec2 hull=mat2(.645,.764,-.764,.645)*(q-vec2(1.45,-6.25));
  float shade=length(hull*vec2(.92,.38));
  c*=1.-.55*(1.-smoothstep(.56,1.5,shade+.15*ripples));
  float wake=abs(shade-.96+.23*(chop-.62));
  c+=mix(vec3(.48,.74,.84),vec3(.04,.68,1.),night)*smoothstep(.6,.82,ripples+.2*chop)*(1.-smoothstep(.0,.19,wake));
  // Reflection of the sail, projected onto its moving vertical plane.
  vec2 ray=mat2(.645,.764,-.764,.645)*(-v.xz);
  float path=-hull.x/(abs(ray.x)<.01?.01:ray.x);
  float altitude=path*v.y+(ripples-.5)*1.43;
  float along=abs(hull.y+path*ray.y+.75*(chop-.5));
  float sailMask=(1.-smoothstep(1.9,2.18,along+max(altitude-1.24,0.)*.55))*step(0.,path)*smoothstep(.22,1.,edge);
  vec3 reflection=mix(vec3(1.,.91,.73),vec3(.81,.29,.19),1.-smoothstep(.14,.39,abs(altitude-2.22)));
  c=mix(c,reflection*(1.-.91*night),sailMask*mirror*.61*smoothstep(.12,.7,altitude));
  c=mix(c,rim*(1.-night*.52),.55*smoothstep(84.,265.,d));
  gl_FragColor=vec4(c,1.);
 `,`p=position;float s=p.z-beach(p.x);p.y=max(min(s*.123,1.08),waves(p.xz));`))
 water.frustumCulled=false
 const b=batch(surface),{line,orb,add}=b
 const rocky=new T.DodecahedronGeometry(1),cone=new T.ConeGeometry(1,1,6),up=V(0,1,0)
 const rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z))
 // Arched split palm fronds, merged into one vertex-coloured mesh.
 const leaves=[],tints=[]
 const textureRng=random(9634)
 const bark=new T.MeshPhongMaterial({map:timber(paint,true)})
 const {sprig,bloom}=bouquet(b)
 const copse=paint(256,128,(c,w,h)=>{
  c.fillStyle='#93a67d';c.fillRect(0,0,w,h)
  for(let i=0;i<3800;i++){
   let x=textureRng()*w,y=textureRng()*h,r=1+textureRng()*5
   c.fillStyle=i%3?'#f4ffd461':'#062e3a57'
   c.beginPath();c.arc(x,y,r,0,ta);c.fill()
  }
 })
 const crownGeo=new T.SphereGeometry(1,7,5)
 const shrub=new T.MeshLambertMaterial({map:copse})
 function tri(a,b,c,k){
  leaves.push(...a,...b,...c)
  tints.push(...k.toArray(),...k.toArray(),...k.toArray())
 }
 function palm(x,y,z,size,lean,near=false){
  let p=[x,y,z]
  const n=near?22:7
  for(let i=1;i<=n;i++){
   const u=i/n,q=[x+lean*size*(1-(1-u)**1.48),y+size*u,z-.14*size*u*u]
   line(i%2?0x996443:0x825032,p,q,size*(.042-.021*u),near?bark:undefined);p=q
  }
  for(let j=0;j<11;j++){
   const a=j*2.4,h=size*(.08+.13*rnd()),l=size*(.38+rnd()*.24)
   const point=(u,v)=>[p[0]+cos(a)*l*u-sin(a)*v,p[1]+h*sin(pi*u)-u*u*size*(.28-j*.031)-abs(v)*.94,p[2]+sin(a)*l*u+cos(a)*v]
   const tint=C([0x269367,0x4cb058,0x71bc47,0x277149][j%4])
   let count=near?20:5
   for(let i=0;i<count;i++){
    let u=i/count,e=(i+1)/count
    for(let s of [-1,1]){
     let w=s*l*(.034+.12*sin(u*pi))*(.72+.32*rnd()),c=tint.clone().multiplyScalar(.61+.59*rnd())
     let v=point(u+.08,w),f=point(e+.076,w*.86)
     tri(point(u,0),point(e,0),v,c);tri(point(e,0),f,v,c)
    }
   }
  }
  for(let j=0;j<4;j++)orb(0x806227,p[0]+size*.057*sin(2*j),p[1]-.06*size,p[2]+size*.049*cos(2*j),size*.046)
 }
 for(let [x,z,r,h] of [[-57,-28,12,4.6],[32,-48,22,8],[-11,-116,15,3.2],[-94,2,26,8],[68,-4,16,6]]){
  orb(0xffdb9d,x,-.29,z,r,1.22,r*.61)
  for(let i=0;i<36;i++){
   let u=rnd()*2-1,w=(.13+.23*rnd())*r,y=(1-abs(u))**.6*h*(.42+rnd()*.58)
   add(rocky,0x546a77,x+u*r*.69,.01,z-rnd()*3,w,y,w*.69,rot(0,i,.21*sin(i)))
   for(let j=0;j<4;j++){
    const f=.21+.09*cos(i+j)
    add(crownGeo,[0x39875b,0x74b867,0x327060][(i+j)%3],x+u*r*.71+w*.28*cos(j*2.4),y*.87+.15*w*sin(i*j),z+w*.38*sin(j*2.4),w*f,w*f,w*f,null,shrub)
   }
  }
  for(let i=0;i<10;i++)palm(x+(rnd()-.5)*1.51*r,.38,z+r*.39,1.9+rnd()*3.2,rnd()-.5)
 }
 palm(-3.89,.11,.31,4.59,.29,true);palm(5.57,.03,2.08,4.86,-.24,true)
 for(let s of [-1,1])for(let i=0;i<25;i++){
  let x=s*(2.5+rnd()*4.9),z=1.32+2.5*rnd(),r=.19+.67*rnd()
  add(rocky,[0xa88775,0x777781,0x6c6a6b][i%3],x,.07,z,r,.67*r,r*.85,rot(.1,i,.23))
  for(let j=0;j<9;j++){
   const a=j*2.4+i,u=rnd()
   sprig([0x319462,0x9fcb55,0x146e54][j%3],x,.42,z,.15+.24*u,.62+.48*u,a,.37+.74*u)
  }
  if(i%2){
   line(0x406d3c,[x,.27,z],[x,1.04,z],.014)
   bloom(i%3?0xff6358:0xffba6a,x,1.04,z,.222,.61*sin(i),1.12,8)
  }
 }
 // Vegetated back of the island is visible when turning away from the lagoon.
 const shoreSeed=seed
 for(let i=0;i<34;i++){
  const x=18*rnd()-9,z=10+6*rnd()
  orb(i%2?0x44844f:0x75a955,x,.88,z,1.61,rnd()*1.7+.79,1.63)
  if(i%2===0)palm(x,.9,z,3.8+rnd()*3.4,rnd()-.53)
 }
 seed=shoreSeed
 const fronds=new T.BufferGeometry()
 fronds.setAttribute('position',new T.Float32BufferAttribute(leaves,3));fronds.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 fronds.computeVertexNormals()
 mesh(surface,fronds,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 for(let i=0;i<83;i++){
  const x=5.92*rnd()-2.96,z=.68+3*rnd(),y=(z-1.48*sin(x*.2)-.44*sin(.89*x)+.037*x*x)*.123
  if(y>.033)orb([0xffe1ba,0xda9771,0xb88679][i%3],x,y,z,.022+.037*rnd(),.026,.04)
 }
 for(let [x,z,r] of [[-1.47,1.63,.34],[.95,2.15,.216],[1.72,1.46,.211]]){
  let y=(z-1.48*sin(x*.2)-.44*sin(.89*x)+.037*x*x)*.123+.035
  for(let i=0;i<5;i++){
   const a=i*ta/5+x
   add(cone,0xff7949,x+cos(a)*r*.48,y,z+sin(a)*r*.48,r*.32,r,r*.16,
    new T.Quaternion().setFromUnitVectors(up,V(cos(a),.12*(sin(a)-cos(a)*.3),sin(a)).normalize()))
   for(let k=0;k<6;k++){
    const l=.18+.12*k,X=x+cos(a)*r*l,Z=z+sin(a)*r*l
    orb(0xffdaa1,X,y+.16*r*(1-l)+r*l*.12*(sin(a)-cos(a)*.3),Z,.012)
   }
  }
  orb(0xf56e34,x,y,z,.33*r,.061,.33*r)
 }
 b.done()
 // A clinker-built skiff. The camera rides just forward of the mast.
 const boat=group(surface,1.45,0,-6.25),wood=0xa46037,navy=0x164f6c,linen=0xfff2ce,red=0xe4584e
 boat.rotation.y=.87
 const hull=batch(boat),basic=new T.MeshBasicMaterial()
 const varnish=new T.MeshPhongMaterial({map:timber(paint),specular:0xae6f42,shininess:29})
 const fittings=new T.MeshPhongMaterial({specular:0xffc075,shininess:33})
 const bp=[],bc=[]
 const panel=(p,q,r,s,color)=>{
  const rgb=C(color).toArray()
  bp.push(...p,...q,...r,...r,...s,...p)
  for(let k=0;k<6;k++)bc.push(...rgb)
 }
 const span=u=>.963*Math.pow(max(0,sin(u*pi*.88)),.72)
 const rimPoint=(u,s,h)=>[s*span(u)*(.65+.35*h),-.28+h*(.88+.32*(1-u)**5+.13*u**4),4.86*u-2.43]
 for(let i=0;i<22;i++){
  const u=i/22,v=(i+1)/22
  for(let s of [-1,1]){
   for(let [low,high,col] of [[0,.48,navy],[.48,.66,red],[.66,1,linen]])
    panel(rimPoint(u,s,low),rimPoint(v,s,low),rimPoint(v,s,high),rimPoint(u,s,high),col)
   hull.line(wood,rimPoint(u,s,1),rimPoint(v,s,1),.052,bark)
   hull.line(0xf0b451,rimPoint(u,s,.923),rimPoint(v,s,.923),.009,fittings)
  }
  hull.box(0xc8844e,0,.236,4.86*(u+v)/2-2.43,span(v)*1.54,.088,.218,varnish)
 }
 panel(rimPoint(1,1,0),rimPoint(1,1,1),rimPoint(1,-1,1),rimPoint(1,-1,0),navy)
 for(let z of [-1.4,.65,1.72]){
  let w=span((z+2.43)/4.86)*1.69
  for(let j=-1;j<=1;j++){
   hull.box(j===0?0xbe7643:wood,0,.54,z+j*.128,w,.072,.126,varnish)
   for(let s of [-1,1])hull.orb(0xf5b565,s*(w*.5-.046),.576,z+j*.128,.012,.005,.012,fittings)
  }
 }
 for(let s of [-1,1])for(let u of [.048,.093,.157,.267,.4,.53,.72,.92]){
  hull.line(wood,rimPoint(u,s*.94,.51),rimPoint(u,s*.94,1),.018,bark)
  hull.orb(0xdca456,...rimPoint(u,s,1),.032,.059,.032,fittings)
 }
 hull.line(wood,[0,.23,0],[0,4.98,0],.058)
 hull.line(wood,[0,1.18,0],[0,1.18,2.03],.036)
 for(let s of [-1,1]){
  const point=(u,v)=>[.176*sin(u*pi)*sin(v*pi),1.23+3.46*u+(s<0?.83:0)*(1-u),s*(.097+v*(1-u)*(s<0?1.78:1.91))]
  for(let i=0;i<20;i++)for(let j=0;j<10;j++){
   const u=i/20,v=j/10
   panel(point(u,v),point(u+.05,v),point(u+.05,v+.1),point(u,v+.1),(i>>1)===2||(i>>1)===4?s>0?red:0x38bfc4:linen)
  }
  if(s>0)hull.line(wood,[0,4.77,0],[0,.67,2.33],.012)
  for(let i=1;i<=8;i++)hull.orb(0xffdd83,s*.93,.66,i*.18-.73,.032,.032,.032,basic)
 }
 panel([0,5,0],[0,4.68,0],[.11,4.77,.83],[.07,4.88,.54],red)
 for(let i=0;i<20;i++){
  const a=i*ta/20
  hull.orb(i%5<2?red:linen,.985,.38+.204*sin(a),.204*cos(a),.062,.063,.074)
  hull.orb(i%5<2?red:linen,-.985,.38+.204*sin(a),.204*cos(a),.062,.063,.074)
 }
 // Coiled line on the forward thwart and an enamel compass.
 const shade=new T.MeshBasicMaterial({map:shineMap,transparent:true,depthWrite:false,color:0x351418,opacity:.94})
 for(let x of [-.209,.17])mesh(boat,new T.PlaneGeometry(.57,.48),shade,x,.578,-1.418).rotation.x=-pi/2
 const rope=[]
 for(let i=0;i<=192;i++){
  let a=i*ta/48,r=.166-.115*i/192
  rope.push(V(.17+r*sin(a),.595+.002*cos(6*a),-1.4+r*cos(a)))
 }
 const braid=paint(1024,64,(c,w,h)=>{
  c.fillStyle='#ffda95';c.fillRect(0,0,w,h)
  for(let i=-30;i<w;i+=8){
   c.strokeStyle='#985132';c.lineWidth=2;c.beginPath();c.moveTo(i,0);c.lineTo(i+27,h);c.stroke()
  }
 })
 mesh(boat,new T.TubeGeometry(new T.CatmullRomCurve3(rope),200,.0148,8),new T.MeshPhongMaterial({map:braid}))
 const dial=paint(512,512,(c,w,h)=>{
  c.translate(256,256);c.fillStyle='#223c50';c.fillRect(-256,-256,w,h)
  c.strokeStyle=c.fillStyle='#ffdfa5'
  for(let r of [246,205,134]){c.lineWidth=4;c.beginPath();c.arc(0,0,r,0,ta);c.stroke()}
  for(let i=0;i<64;i++){c.fillRect(-2,215,4,i%4?15:28);c.rotate(pi/32)}
  c.textAlign='center';c.font='bold 50px Georgia'
  for(let l of 'NESW'){c.fillText(l,0,-151);c.rotate(pi/2)}
  c.rotate(.37)
  for(let col of ['#ff674d','#f5ebbd']){
   c.fillStyle=col;c.beginPath();c.moveTo(-25,0);c.lineTo(0,-146);c.lineTo(25,0);c.fill();c.rotate(pi)
  }
  c.fillStyle='#ffc65a';c.beginPath();c.arc(0,0,18,0,ta);c.fill()
 })
 const brass=0xf7b75d
 hull.add(lathe([[0,0],[.129,0],[.139,.019],[.132,.049],[.12,.058],[.114,.053],[0,.04]],48),brass,-.208,.576,-1.39,1,1,1,null,fittings)
 mesh(boat,new T.CircleGeometry(.117,48),new T.MeshPhongMaterial({map:dial}),-.208,.63,-1.39).rotation.x=-pi/2
 hull.done()
 // Merge static sail and hull strips into a single draw.
 const boatGeo=new T.BufferGeometry()
 boatGeo.setAttribute('position',new T.Float32BufferAttribute(bp,3));boatGeo.setAttribute('color',new T.Float32BufferAttribute(bc,3));boatGeo.computeVertexNormals()
 mesh(boat,boatGeo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}))


 // The two dive sites use a separate seafloor and a scattering sky viewed from below.
 const abyss=mesh(deep,sky.geometry,shader(`
  vec3 d=normalize(p-cameraPosition);
  float level=smoothstep(-.65,.85,d.y);
  float dim=(1.-.67*night)*(1.-.53*cloud);
  vec3 tint=mix(vec3(.001,.012,.082),vec3(.006,.46,.59),pow(level,1.55));
  tint=mix(tint,vec3(.012,.043,.18)+vec3(.042,.18,.32)*level,mode*.66);
  vec2 uv=d.xz/(.36+max(.001,d.y));
  float rip=fb(uv*vec2(5.,12.)+time*.09);
  float surf=smoothstep(.48,.89,d.y+.12*rip);
  float line=caustic(uv*4.+.68*rip);
  float light=exp(-length(d-normalize(vec3(-.28,.8,-1.)))*2.2);
  float a=atan(d.x+.29*d.y,-d.z);
  float ray=n(vec2(19.*a,time*.062))*.62+.23*n(vec2(91.*a,time*.077))+.15*n(vec2(203.*a,0.));
  vec3 c=tint+vec3(.08,.52,.72)*light*(.53+.91*surf+line*surf);
  c+=vec3(.29,.65,.8)*surf*(.3*rip+.27*line);
  c+=vec3(.12,.43,.5)*pow(ray,3.)*smoothstep(-.51,.6,d.y)*(.52+light);
  c*=dim*mix(vec3(1.),vec3(.96,.53,.67),dusk*.51);
  c*=mix(vec3(.46,.86,.93),vec3(.31,.26,.52),mode);
  c=mix(c,mix(vec3(.002,.05,.109),vec3(.002,.009,.049),mode)*dim,1.-smoothstep(-.21,.17,d.y));
  gl_FragColor=vec4(c,1.);
 `))
 abyss.renderOrder=-100
 const floor=new T.PlaneGeometry(110,110,105,105);floor.rotateX(-pi/2)
 const floorY=(x,z)=>-3.08+.42*sin(x*1.28+z*.28)+.19*cos(z*1.42)
 for(let i=0;i<floor.attributes.position.count;i++){
  let p=floor.attributes.position
  p.setY(i,floorY(p.getX(i),p.getZ(i)))
 }
 const seabed=mesh(deep,floor,shader(`
  float l=caustic(p.xz*1.17+.28*fb(p.xz+time*.24));
  vec3 c=mix(vec3(.016,.25,.31),vec3(.24,.83,.73),l*.77+.3*fb(p.xz));
  float dist=length(p-cameraPosition);
  vec3 fog=mix(vec3(.002,.05,.109),vec3(.002,.009,.049),mode)*(1.-.67*night)*(1.-.53*cloud);
  c*=(1.-mode*.75)*(1.-night*.74)*(1.-.44*cloud);
  gl_FragColor=vec4(mix(c,fog,smoothstep(4.,23.,dist)),1.-smoothstep(14.,35.,dist));
 `))
 seabed.material.transparent=true;seabed.renderOrder=-10
 const reef=group(deep),coral=batch(reef)
 const reefStone=new T.IcosahedronGeometry(1,1),rp=reefStone.attributes.position
 for(let i=0;i<rp.count;i++){
  const v=V().fromBufferAttribute(rp,i)
  v.multiplyScalar(1+.118*sin(v.x*6+v.y*9+v.z*13))
  rp.setXYZ(i,v.x,v.y,v.z)
 }
 const limestone=new T.MeshPhongMaterial({shininess:7,specular:0x204058})
 limestone.onBeforeCompile=shader=>{
  shader.uniforms.current=env.time
  shader.vertexShader='varying vec3 stone;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   stone=(instanceMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader=common+'varying vec3 stone;uniform float current;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=stone.xz+stone.y*vec2(.64,1.03);
   float moss=fb(3.*p)+.26*n(26.*p);
   diffuseColor.rgb*=.38+.75*moss;
   diffuseColor.rgb+=vec3(.025,.19,.119)*smoothstep(.61,.85,moss);
   float ripples=abs(n(3.*p+.28*current)-.46);
   diffuseColor.rgb+=vec3(.09,.24,.18)*(1.-smoothstep(0.,.092,ripples))*(.19+.44*moss);`)
 }
 const porcelain=new T.MeshPhongMaterial({shininess:26,specular:0x244575,emissive:0x09062a})
 function fork(p,r,h,a,c,n){
  const q=[p[0]+h*sin(a),p[1]+h*cos(a),p[2]+h*(rnd()-.5)]
  coral.line(c,p,q,r,porcelain)
  coral.orb(c,...q,r,r,r,porcelain)
  if(n>0)for(let k of [-1,1])fork(q,r*.69,h*(.65+rnd()*.29),a*.69+k*(.25+rnd()*.68),c,n-1)
 }
 const sponge=new T.MeshPhongMaterial({vertexColors:true,shininess:19,emissive:0x16072b})
 const plate=lathe([[0,-.99],[.26,-.91],[.75,-.37],[1,.19],[.94,.41],[.53,.39],[0,.31]],14)
 const edge=plate.attributes.position,pcap=[]
 for(let i=0;i<edge.count;i++){
  let a=plate.attributes.uv.getX(i)*ta,k=plate.attributes.uv.getY(i)
  edge.setY(i,edge.getY(i)+.31*sin(4*a)*Math.hypot(edge.getX(i),edge.getZ(i)))
  pcap.push(...C(k===.5?0xfff9cc:0xffffff).multiplyScalar(k===.5?2.45:.39+.57*k).toArray())
 }
 plate.setAttribute('color',new T.Float32BufferAttribute(pcap,3));plate.computeVertexNormals()
 const polyp=lathe([[.63,-.5],[.83,-.22],[.74,.09],[.85,.39],[1,.47],[.94,.51],[.68,.49],[.52,.39],[0,.21]],12)
 const pc=[],pv=polyp.attributes.position
 for(let i=0;i<pv.count;i++){
  const y=pv.getY(i),u=polyp.attributes.uv.getX(i),radius=Math.hypot(pv.getX(i),pv.getZ(i))
  pv.setXYZ(i,pv.getX(i)+.46*cos(y*4),y+.019*sin(ta*3*u),pv.getZ(i))
  const col=C(0x552276).lerp(C(0xf49ad5),y+.5).lerp(C(0xffedac),y>.45?.63:0)
  pc.push(...col.multiplyScalar(radius<.62?.12:1).toArray())
 }
 polyp.computeVertexNormals();polyp.setAttribute('color',new T.Float32BufferAttribute(pc,3))
 for(let i=0;i<144;i++){
  let x=(2.3+rnd()*10)*(i%2?1:-1),z=11-rnd()*31,y=floorY(x,z),r=.38+1.15*rnd()
  coral.add(reefStone,0x265465,x,y,z,r,r*.97,r,rot(.31,i,.24),limestone)
  if(i%4===0)fork([x,y+.55*r,z],.094,.48*r,0,i%8?0xf5657f:0xff9c6b,4)
  else if(i%4===1){
   for(let j=0;j<7;j++){
    const h=(.39+.64*rnd())*r
    const px=x+.42*sin(j),py=y+r*.56,pz=z+.42*cos(j)
    coral.add(polyp,0xffffff,px,py+h*.5,pz,.147,h,.147,rot(.27*cos(j),0,-.26*sin(j)),sponge)
   }
  }else for(let j=0;j<9;j++){
   const w=(.12+rnd()*.31)*r
   coral.add(plate,i%4===2?0x3fbeb3:0xeb835e,x+.57*r*sin(j*2.4),y+r*.52+j*.063,z+.5*r*cos(j*2.4),w,.135,w,rot(.18*sin(j),j,.13*cos(j)),sponge)
  }
 }
 // Tapered blades of kelp sway as the current changes.
 const kelpSeed=seed,kelp=[],kc=[]
 for(let i=0;i<132;i++){
  let x=(i%2?1:-1)*(1.73+5.3*rnd()),z=4.2-17*rnd(),y=floorY(x,z)-.12
  for(let j=-2;j<=2;j++){
   let l=.58+1.31*rnd(),hue=C([0x18bf97,0x58cc98,0x0a849a][i%3])
   function point(u,s){
    return [x+j*u*.18+.12*sin(6*u+j)+s*.069*(1.-u*u),y+u*l,z+.13*cos(j+u)]
   }
   for(let k=0;k<6;k++){
    const u=k/6,v=(k+1)/6
    kelp.push(...point(u,-1),...point(u,1),...point(v,1),...point(v,1),...point(v,-1),...point(u,-1))
    for(let m=0;m<6;m++)kc.push(...hue.clone().multiplyScalar(.09+.63*u).toArray())
   }
  }
 }
 seed=kelpSeed
 const blades=new T.BufferGeometry()
 blades.setAttribute('position',new T.Float32BufferAttribute(kelp,3));blades.setAttribute('color',new T.Float32BufferAttribute(kc,3))
 const km=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 km.onBeforeCompile=s=>{
  s.uniforms.tide=env.time
  s.vertexShader='uniform float tide;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed.x+=.17*sin(tide*1.6+position.z+.7*position.x+position.y)*max(0.,position.y+2.8);`)
 }
 mesh(reef,blades,km)
 coral.done()
 // Instanced fish, with striped flanks, pivoting tails and individual speeds.
 const school=group(deep),swimmers=[],dummy=new T.Object3D()
 const bodyGeo=new T.SphereGeometry(1,12,8),tailGeo=new T.ConeGeometry(1,1,4)
 const fishMat=new T.MeshPhongMaterial({shininess:23,emissive:0x080620})
 const flank=fishMat.clone()
 flank.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   localPos=position;
   transformed.yz*=1.+.21*position.x;`)
  shader.fragmentShader='varying vec3 localPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 p=localPos;
   float stripe=abs(abs(p.x+.09*sin(4.*p.y))-.34);
   vec3 band=diffuseColor.g<.45?vec3(1.,.92,.78):vec3(.02,.059,.24);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.017,.032,.09),1.-smoothstep(.127,.15,stripe));
   diffuseColor.rgb=mix(diffuseColor.rgb,band,1.-smoothstep(.091,.12,stripe));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.97,1.),.46*smoothstep(.17,.96,-p.y));
   float eye=length((p.xy-vec2(.633,.133))*vec2(1.,.61));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.75,.25),1.-smoothstep(.104,.126,eye));
   diffuseColor.rgb*=.028+.972*smoothstep(.073,.089,eye);
   diffuseColor.rgb+=vec3(1.)*(1.-smoothstep(.017,.033,length(p.xy-vec2(.658,.18))));`)
 }
 function instances(geo,count,mat=fishMat){
  const m=new T.InstancedMesh(geo,mat,count);m.frustumCulled=false;school.add(m);return m
 }
 const count=42,body=instances(bodyGeo,count,flank),dorsal=instances(tailGeo,count),fin=instances(tailGeo,count)
 for(let i=0;i<count;i++){
  const j=i%3,color=C([0xff9831,0x40cbf9,0xffd956][j])
  body.setColorAt(i,color);fin.setColorAt(i,color);dorsal.setColorAt(i,color)

  swimmers.push([rnd()*6,rnd()*ta,rnd()*.19+.113,1+rnd()*.18])
 }
 function pose(m,i,x,y,z,w,h,d,a=0,tilt=0){
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,a,tilt);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
 }
 function swim(t){
  for(const m of [body,fin,dorsal])m.count=mode.value?12:count

  for(let i=0;i<body.count;i++){
   const [u,phase,r,speed]=swimmers[i],j=i%3,s=j===1?-1:1
   const x=s*((u+9+t*.87+.57*sin(t*speed*.76+phase)+3*j)%26-13),y=.04+1.04*sin(phase)+.25*sin(t*1.4+phase)+.19*j-mode.value*1.39,z=-1.09-2.01*j-1.82*cos(phase)+.6*sin(.5*t+u)+mode.value*.82
   pose(body,i,x,y,z,r,r*.57,r*.35,s<0?pi:0)
   pose(dorsal,i,x-.12*s*r,y+.53*r,z,.51*r,.43*r,.11*r,0,s*.41)
   pose(fin,i,x-s*r*1.14,y,z,r*.56,r*.81,r*.13,sin(t*9+phase)*.48,-s*pi/2)
  }
  for(const m of school.children)m.instanceMatrix.needsUpdate=true
 }
 // Bell mesh, eight radial canals, scalloped margins and trailing ribbons.
 const jelly=group(deep),pods=[]
 const bell=new T.PlaneGeometry(1,1,56,24)
 const tentacles=new T.PlaneGeometry(1,1,1,37)
 const uv=tentacles.attributes.uv,cords=[],uvs=[],indices=[]
 for(let i=0;i<22;i++){
  const start=cords.length/3
  for(let j=0;j<uv.count;j++){
   cords.push(i,0,0);uvs.push(uv.getX(j),uv.getY(j))
  }
  for(const n of tentacles.index.array)indices.push(n+start)
 }
 const ribbons=new T.BufferGeometry();ribbons.setAttribute('position',new T.Float32BufferAttribute(cords,3))
 ribbons.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));ribbons.setIndex(indices)
 const hues=[0xdf53ff,0x38e6fa,0xff7299,0x995aff],jMat=[]
 for(let j=0;j<4;j++){
  const mat=(vertex,fragment)=>new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
   uniforms:{time:env.time,hue:{value:C(hues[j])}},
   vertexShader:`uniform float time; varying vec2 tex;varying vec3 norm,eye;
   void main(){tex=uv;float t=time*1.74+modelMatrix[3].x*.7;
    float beat=sin(t)+.19*sin(2.*t);
    vec3 v;`+vertex+`
    vec4 m=modelViewMatrix*vec4(v,1.);eye=-m.xyz;gl_Position=projectionMatrix*m;}`,
   fragmentShader:`uniform vec3 hue;varying vec2 tex;varying vec3 norm,eye;
    void main(){`+fragment+`}`
  })
  const cap=mat(`
   float a=uv.x*6.2831853,phi=uv.y*1.86;
   float lip=pow(uv.y,6.);
   float r=sin(phi)*(.94+.078*beat)*(1.+.026*cos(16.*a)*lip+.021*sin(8.*a));
   float h=.21+cos(phi)*(.78-.057*beat)+.076*sin(16.*a)*lip;
   v=vec3(r*cos(a),h,r*sin(a));
   norm=normalMatrix*vec3(sin(phi)*cos(a),cos(phi),sin(phi)*sin(a));`,`
   float a=tex.x*6.2831853;
   float fres=pow(1.-abs(dot(normalize(eye),normalize(norm))),2.);
   float rim=smoothstep(.82,1.,tex.y);
   float canals=pow(.5+.5*cos(8.*a+.32*sin(12.*tex.y)),18.);
   float dots=smoothstep(.89,1.,sin(a*48.)*sin(97.*tex.y))*smoothstep(.42,.83,tex.y);
   float l=.111+.34*fres+.148*canals+.36*rim+dots*.64;
   gl_FragColor=vec4(mix(hue,vec3(.86,.95,1.),.038+fres*.26+rim*.21),l);
  `)
  const tails=mat(`
   float k=position.x;
   float a=k*2.39996,u=1.-uv.y;
   float thin=step(5.5,k);
   float r=(.21+.47*thin)*(.95+.082*beat);
   float len=mix(1.54,2.33,thin)*(.86+.31*sin(k*41.52));
   float w=mix(.19+.07*cos(u*42.+a),.016,thin)*(1.-.84*u);
   v=vec3(cos(a)*r+.19*u*sin(3.*u+t*.4+a)+.21*u*u*sin(t*.81+u*4.),.17-len*u+.048*sin(t-6.*u),sin(a)*r+.22*u*sin(u*6.+a+t));
   float twist=mix(u*16.+a,t*.38+a,thin);
   v+=vec3(cos(twist),0.,sin(twist))*(uv.x-.5)*w;
   norm=vec3(thin,0.,0.);`,`
    float lace=.58+.42*sin(52.*tex.y+cos(6.*tex.x));
    float f=mix(.52*lace,.76,norm.x)*smoothstep(0.,.58,tex.y);
    gl_FragColor=vec4(mix(hue,vec3(.65,.83,1.),.31),f);
   `)
  const glow=new T.SpriteMaterial({map:shineMap,color:hues[j],depthWrite:false,opacity:.26,blending:T.AdditiveBlending})
  jMat.push([cap,tails,glow])
 }
 for(let i=0;i<20;i++){
  const g=group(jelly),[cap,tails,glow]=jMat[i%4]
  for(const [geo,m] of [[bell,cap],[ribbons,tails]])mesh(g,geo,m).frustumCulled=false
  const halo=new T.Sprite(glow);halo.scale.setScalar(4.5);halo.position.y=.39;g.add(halo)
  const [x,y,z,s]=[[-.59,1.12,-.84,1.25],[2.55,.41,-2.92,.82],[-3.8,-.11,-2,.69],[4.87,2.82,-5,.72]][i]||[(i%2?1:-1)*(3.12+rnd()*11),rnd()*6-1,-6-rnd()*13,.32+rnd()*.64]
  g.scale.setScalar(s)
  pods.push({g,x,y,z})
 }
 const motes=new T.BufferGeometry(),points=new T.Float32BufferAttribute(new Float32Array(760*3),3)
 motes.setAttribute('position',points)
 const plankton=new T.Points(motes,new T.PointsMaterial({map:shineMap,size:.083,color:0x9cfbff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 plankton.frustumCulled=false;deep.add(plankton)
 const bubbles=group(deep),bubbleTex=paint(64,64,c=>{
  c.strokeStyle='#93f1ffb0';c.lineWidth=2.2;c.beginPath();c.arc(32,32,29,0,ta);c.stroke()
  c.strokeStyle='#ffffff';c.lineWidth=5;c.beginPath();c.arc(32,32,23,3.78,4.62);c.stroke()
 })
 const bubbleMat=new T.SpriteMaterial({map:bubbleTex,blending:T.AdditiveBlending,depthWrite:false,transparent:true})
 for(let i=0;i<26;i++)bubbles.add(new T.Sprite(bubbleMat))
 const origin=V(),lateral=V()
 let bubbleStart=-100
 function trigger(t,camera,under){
  const f=camera.getWorldDirection(V())
  if(under){
   bubbleStart=t
   origin.copy(camera.position).addScaledVector(f,3.1)
   lateral.set(1,0,0).applyQuaternion(camera.quaternion)
  }else{
   foam.value=t
   f.y=0;f.normalize()
   const c=camera.position.clone().addScaledVector(f,7.12)
   splash.value.set(c.x,c.z)
  }
 }
 function frame(camera,target,i,t){
  const narrow=camera.aspect<.88,sway=state.sway?1:0
  boat.position.y=.073*sin(t*1.17)*sway
  boat.rotation.set(.019*sin(t)*sway,.87+.027*cos(.37*t)*sway,.041*sin(1.54*t)*sway,'YXZ')
  if(i===11){
   camera.position.set(narrow?.62:0,2.02,narrow?6.48:5.76)
   target.set(narrow?.88:0,.17,-7.5);camera.fov=narrow?72:58
  }else if(i===12){
   camera.position.copy(boat.localToWorld(V(0,1.23,-.56)))
   target.copy(boat.localToWorld(V(0,.306,-5.03)));camera.fov=narrow?84:67
  }else if(i===13){
   camera.position.set(0,-.42,5.6);target.set(0,.14,-4);camera.fov=narrow?82:62
  }else{
   camera.position.set(-.15,.07,5.72);target.set(-.36,1.12,-4.8);camera.fov=narrow?77:57
  }
 }
 const fog=new T.FogExp2(0x167199,.071)
 function update(t,i,wet){
  const under=i>=13
  surface.visible=!under;deep.visible=under
  mode.value=+(i===14);storm.value=wet
  for(let j=0;j<lamps.length;j++){
   const l=lamps[j],src=lights[j]
   l.position.copy(src.position);l.intensity=src.intensity
   l.color.copy(src.color);if(l.groundColor)l.groundColor.copy(src.groundColor)
   if(under){
    l.color.lerp(C(0x74ecff),.6);l.intensity*=(1.23-env.night.value*.19)*(1.-.62*mode.value)
   }
  }
  scene.fog=under?fog:null
  if(!under)return
  km.color.setScalar((1.-mode.value*.58)*(1.-env.night.value*.58))
  fog.color.copy(C(0x075882).lerp(C(0x10215d),mode.value)).multiplyScalar((1.-.64*env.night.value)*(1.-.46*env.cloud.value))
  fog.density=.062+mode.value*.022
  reef.position.y=i===14?-.18:0
  school.visible=state.fish
  if(state.fish)swim(t)
  jelly.visible=i===14
  if(jelly.visible)pods.forEach(({g,x,y,z},k)=>{
   g.position.set(x+.38*sin(t*.32+k*6.14),y+.29*sin(t*.74+k*2.29)+.07*sin(t*1.74+x*.7),z+.24*sin(.28*t+k))
   g.rotation.z=.17*cos(k+t*.42)
  })
  for(let k=0;k<760;k++)points.setXYZ(k,13*sin(k*7.28)+.26*sin(t*.43+k),((k*39.37+t*.133)%13)-4,12*cos(17.32*k)-4)
  points.needsUpdate=true
  const age=t-bubbleStart
  bubbles.visible=age<4.2
  if(bubbles.visible)bubbles.children.forEach((o,k)=>{
   const f=age-k*.049
   o.visible=f>=0&&f<3
   o.position.copy(origin).addScaledVector(lateral,.43*sin(4*k)+.15*sin(f*3+k));o.position.y+=1.48*f-1.08
   o.scale.setScalar(.08+.065*sin(17*k))
  })
 }
 return {scene,state,trigger,frame,update}
}

