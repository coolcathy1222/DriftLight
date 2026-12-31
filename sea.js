import {coastWeather,cloudProjection,surfProfile} from './surf.js'
import {greenTurtle} from './turtle.js'
import {makeBay,bayProfile} from './bay.js'
import {gardens} from './gardens.js'
import {shoal} from './shoal.js'
import {medusae} from './medusae.js'
import {scattering,waterColumn,sandBed,refractLight} from './dive.js'
import {lightMap,caustics,sunMask,oceanMirror,illumination} from './ocean.js'
import {timber, bouquet, random, lathe} from './detail.js'
import * as T from 'three'

// The shore, boat and two dive sites share the global sky and weather clock.
export function createSea({renderer,env,common,sky,group,batch,paint,shineMap,V,C,lights}){
 const scene=new T.Scene(),surface=group(scene),deep=group(scene)
 const lamps=lights.map(l=>l.clone());scene.add(...lamps)
 const state={bay:true,sway:!matchMedia('(prefers-reduced-motion: reduce)').matches,fish:true}
 const {PI:pi,sin,cos,max,abs}=Math,ta=pi*2
 let seed=2191
 const rnd=()=> (seed=seed*16807%2147483647)/2147483647
 function mesh(parent,geo,mat,x=0,y=0,z=0){
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
 }
 const foam={value:-100},splash={value:new T.Vector2()},storm={value:0},mode={value:0}
 const weather=coastWeather(env,!state.sway)
 const uniforms={...env,...weather.uniforms,bay:{value:1},foam,splash,storm,mode,lattice:{value:lightMap()},
  lightDepth:{value:null},depthTransform:{value:null},depthStep:{value:0}}
 const header=common+bayProfile+`
 uniform float bay;
 uniform float time,night,dusk,cloud,foam,storm,mode;
 uniform vec3 rim,sun,midC,topC;
 uniform vec2 splash;
 varying vec3 p;
 float beach(float x){float a=max(0.,abs(x)-3.);return 1.48*sin(x*.20)+.44*sin(.89*x)-.037*min(9.,x*x)+.094*a*a;}
 float shoreDist(vec2 q){return bay>.5?shoreline(q):beach(q.x)-q.y;}
 float waves(vec2 q){

  return (.051*sin(q.y*2.5-time*1.67+sin(q.x*.94))+.026*sin(q.x*2.13+q.y*3.1+time*1.32)+.052*sin(q.y*.82-time*1.24))*(1.+storm*.7);
 }
 `+caustics
 function shader(body,vertex='p=position;',opt={}){
  return new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:header+`
  void main(){`+vertex+`gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:header+sunMask+scattering+`void main(){`+body+`
  #include <colorspace_fragment>
  }`,...opt})
 }
 const dome=mesh(surface,sky.geometry,sky.material);dome.renderOrder=-100
 const tropical=sky.material.clone()
 tropical.uniforms={...env,...weather.uniforms,park:{value:1}}
 tropical.fragmentShader=tropical.fragmentShader.replace('vec3 col=mix(rim,midC,smoothstep(-.02,.22,y));',`
  vec3 col=mix(rim,midC,smoothstep(-.02,.22,y));
  vec3 azure=mix(vec3(.69,.86,.94),vec3(.094,.402,.807),smoothstep(-.06,.44,y));
  col=mix(col,azure,(1.-night)*(1.-dusk)*(1.-cloud)*.91);
 `).replace('col=mix(col,topC,smoothstep(.12,.41,y));','col=mix(col,topC,smoothstep(.18,.67,y));')
 // The broken upper cloud deck is also sampled along the sun ray below.
 tropical.fragmentShader=cloudProjection+tropical.fragmentShader.replace('float lunar=length(d-moon);',`
  float wisps=bankAt(cameraPosition.xz+d.xz*(21.-cameraPosition.y)/max(.17,d.y));
  float highCloud=smoothstep(.55,.8,wisps)*smoothstep(.18,.54,y);
  col=mix(col,mix(vec3(.98,.99,1.),vec3(1.,.71,.55),dusk),highCloud*.39*(1.-night));
  float lunar=length(d-moon);`)
 const classic=group(surface),resort=group(surface)
 const updateBay=makeBay({parent:resort,batch,paint,env,C,common,weather:weather.uniforms})
 // A continuous sand and water surface. Shore distance governs crest foam, tint and wet sand.
 const grid=new T.PlaneGeometry(2,2,236,236)
 const pos=grid.attributes.position
 const extend=u=>u*21+Math.sign(u)*318*abs(u)**5
 for(let i=0;i<pos.count;i++)pos.setXYZ(i,extend(pos.getX(i)),extend(pos.getY(i)),0)
 const water=oceanMirror(grid,header+cloudProjection+surfProfile,`
  vec2 q=p.xz;
  vec3 v=normalize(cameraPosition-p);
  float t=time,d=length(cameraPosition-p);
  float shore=shoreDist(q);
  vec4 wave=bay>.5?breaker(q,shore,t,storm):vec4(0.);
  float swell=bay>.5?wave.x:waves(q);
  float shadeCloud=bay>.5?penumbra(p):0.;
  float backwash=1.-smoothstep(-.72,.26,cos(wave.w));
  float edge=shore+.41*sin(t*1.19+q.x*.45)+swell*3.4;
  if(bay>.5)edge=shore+wave.y+.105*(n(q*2.13+vec2(t*.26,0.))-.5);
  float film=backwash*smoothstep(-.86,-.12,edge)*(1.-smoothstep(.0,.29,edge));
  float depth=smoothstep(-.35,16.,shore);
  float ripples=fb(q*vec2(1.43,3.2)+vec2(.21*t,-.47*t));
  float chop=fb(q*vec2(4.7,9.1)+vec2(3.*ripples,.58*t));
  float grain=hash(floor(q*512.));
  vec3 sand=mix(vec3(.97,.61,.33),vec3(1.,.91,.78),.2+.31*grain+.38*ripples);
  float sandRipples=sin(37.*q.y+7.*sin(q.x*2.1)+ripples*4.);
  sand*=.977+.034*sandRipples+.047*(n(q*96.)-.5);
  if(bay>.5 && shore<1.3){
   // Stationary wind ripples and fine shell grit. Keep the wrack line above
   // the moving foam so the damp strip is still visible as the wave recedes.
   float dune=fb(q*vec2(2.6,1.84));
   float grit=n(q*87.)+.45*grain;
   float bank=shore+.27*(dune-.5)+.11*(grit-.6);
   float wet=max(.82*film,1.-smoothstep(.27,1.03,-bank));
   float ridge=sin(45.*shore+8.*dune+2.1*q.y);
   float wrack=1.-smoothstep(.014,.095,abs(bank+.84));
   sand=mix(vec3(.87,.711,.488),vec3(1.,.95,.84),smoothstep(.1,1.,dune+.21*grit));
   sand*=.945+.119*grit+.027*ridge*(1.-wet)-.09*wrack;
   sand*=mix(vec3(1.),vec3(.722,.645,.56),wet);
   sand*=1.-.26*smoothstep(.93,1.32,grit)*(.37+wrack);
   // Ambient contact beneath the timber walkway, porch and treeline.
   float k=(q.y+3.03)/9.32;
   float path=abs(q.x+5.64-2.74*k+.32*sin(6.28318*k));
   float deck=(1.-smoothstep(.51,1.06,path))*smoothstep(-.06,.03,k)*(1.-smoothstep(1.2,1.28,k));
   vec2 porch=max(abs(q-vec2(-5.64,-6.9))-vec2(1.86,1.84),0.);
   float house=1.-smoothstep(.0,1.33,length(porch));
   float plants=1.-smoothstep(-7.9,-5.48,q.x-dune*.83);
   sand*=1.-max(.54*deck,max(.68*house,.63*plants));
  }else sand*=.68+.32*smoothstep(.26,1.49,-shore);
  // The bottom is seen through the moving wave normal. Longer paths absorb
  // red first, then green, leaving the lagoon's blue offshore.
  vec2 normal=vec2(.17*(ripples-.5)+.046*cos(q.x*2.13+q.y*3.1+t*1.32),
                   .24*(chop-.5)+.093*cos(q.y*2.5-t*1.67+sin(q.x*.94))+.04*cos(q.y*.82-t*1.24));
  normal*=1.+.62*storm;
  if(bay>.5){
   // Shore-normal derivative of the travelling crest, attenuated at distance.
   float a=wave.w+shore*1.52;
   float lip=.5+.5*sin(a);
   float slope=(.036+.186*lip*lip*lip*lip*lip)*1.52*cos(a);
   slope+=.0629*cos(3.7*shore+.3*q.y+1.73*t);
   vec2 gradient=vec2(1.,.022*(q.y+10.)-.1005*cos(.67*q.y));
   gradient.y=clamp(gradient.y,-.57,.57);
   normal=normal*.46-gradient*slope*(.59+.18*storm)*smoothstep(.16,1.42,shore);
   normal*=smoothstep(-.13,.73,edge)*(1.-.64*smoothstep(9.,53.,d));
  }
  vec3 N=normalize(vec3(normal.x,1.,normal.y));
  float column=max(.0,shore*.174+.076*(ripples-.5)+swell);
  if(bay>.5)column=max(0.,shore*.123+swell);
  vec3 bend=refract(-v,N,.751);
  float path=min(12.,column/max(.32,-bend.y));
  vec2 floorUV=q+bend.xz*path;
  if(bay>.5){
   // Intersect the refracted ray with the sloped bed instead of a flat plane.
   // Correct the first hit for the curved coast, dune ridges and reef shelf.
   float shelf=smoothstep(1.2,4.,shore);
   float relief=(fb(floorUV*.91)-.5)*.32*shelf;
   float depthAtHit=shoreline(floorUV)*.123+.004*pow(max(0.,shore-1.),2.)-relief;
   path=clamp((depthAtHit+swell)/max(.34,-bend.y),0.,12.);
   floorUV=q+bend.xz*path;
  }
  float pools=fb(floorUV*.56);
  float bed=sin(15.*floorUV.y+3.*sin(floorUV.x*1.8)+6.*pools);
  float light=caustic(bay>.5?(floorUV+sun.xz*min(2.,column)*.46)*1.6:floorUV*1.35);
  float incoming=(1.-.89*cloud)*(1.-.89*night)*(1.-shadeCloud);
  float shade=shadowAt(vec3(floorUV.x,shore<0.?p.y:-min(1.3,column),floorUV.y));
  vec3 trans=exp(-vec3(1.66,.34,.22)*path);
  vec3 bottom=mix(vec3(.71,.827,.547),vec3(.098,.49,.41),smoothstep(.34,.8,pools)*smoothstep(1.,5.,shore));
  if(bay>.5){
   float patches=fb(floorUV*.76+fb(floorUV*1.63)*.59);
   float reef=smoothstep(.51,.602,patches)*smoothstep(1.9,3.5,shore);
   bed=.55*sin(29.*floorUV.x+8.*sin(floorUV.y*.85)+9.*pools+7.*patches);
   vec3 rock=mix(vec3(.018,.116,.096),vec3(.14,.46,.226),n(floorUV*7.));
   rock*=.26+.79*fb(floorUV*12.);
   bottom=mix(vec3(.883,.88,.716),rock,reef);
   light*=.91*(1.-reef*.56)*smoothstep(.01,.27,column);
   trans=exp(-vec3(1.51,.38,.28)*path);
  }
  bottom*=.835+.16*grain+.054*bed+.053*sin(2.1*bed);
  bottom+=vec3(.69,1.,.83)*light*incoming*(.41+.49*pools);
  vec3 scatter=mix(vec3(.009,.74,.722),vec3(.002,.154,.399),smoothstep(.8,6.,column));
  if(bay>.5)scatter=mix(vec3(.014,.565,.646),vec3(.018,.161,.338),smoothstep(.82,4.36,column));
  vec3 sea=bottom*trans+scatter*(1.-trans);
  sea*=.89+.21*ripples;
  sea=mix(sea,vec3(.072,.207,.264),cloud*.69);
  sea*=mix(vec3(1.),vec3(.81,.48,.58),.75*dusk);
  sea*=mix(vec3(1.),vec3(.019,.054,.112),night);
  sand*=mix(vec3(1.),vec3(1.,.55,.43),.73*dusk);
  sand*=mix(vec3(1.),vec3(.042,.071,.176),night)*(1.-.47*cloud);
  float shadow=max(shade,.27*(1.-smoothstep(.2,2.8,abs(q.x+4.-.36*q.y)))*step(shore,0.));
  if(bay>.5)shadow=shade;
  vec3 shadowColor=mix(vec3(1.),bay>.5?vec3(.276,.376,.479):vec3(.33,.55,.66),shadow*(1.-cloud*.71));
  sand*=shadowColor*(1.-shadeCloud*vec3(1.,.87,.73));
  sea*=shadowColor*(1.-shadeCloud*vec3(1.04,.92,.78));
  if(bay>.5){
   float contact=0.;
   for(int i=0;i<3;i++){
    vec2 center=i==0?vec2(-2.02,-2.08):i==1?vec2(-1.39,-7.07):vec2(-1.52,-12.25);
    vec2 local=mat2(.55,.835,-.835,.55)*(q-center);
    contact+=exp(-dot(local*vec2(.65,.94),local*vec2(.65,.94)));
   }
   sand*=1.-.31*contact;
  }
  // Contact under the raised centre of each starfish.
  float contact=min(length(q-vec2(-1.47,1.63))/.34,min(length(q-vec2(.95,2.15))/.216,length(q-vec2(1.72,1.46))/.211));
  if(bay<.5)sand*=1.-.37*exp(-contact*contact*3.9);
  vec2 uv=reflection.xy/reflection.w;
  float face=clamp(dot(v,N),0.,1.);
  float fresnel=.028+.84*pow(1.-face,4.);
  float amount=mix(.06,.31,smoothstep(.0,.42,v.y))*(.84+.33*storm);
  vec2 offset=(normal+vec2(.21,.34)*(chop-.5))*vec2(.76,1.)*amount;
  vec2 sampleUV=clamp(uv+offset,.001,.999);
  vec3 reflected=texture2D(tDiffuse,sampleUV).rgb;
  vec3 adj=texture2D(tDiffuse,clamp(sampleUV-offset*.31,.001,.999)).rgb;
  reflected=mix(reflected,adj,.37);
  float inside=smoothstep(.0,.05,min(uv.x,1.-uv.x))*smoothstep(.0,.063,min(uv.y,1.-uv.y));
  reflected=mix(rim*(1.-night*.74),reflected,inside);
  float sheen=smoothstep(-.28,.47,edge);
  float weight=clamp(fresnel*(.72+.25*ripples)+.061,.02,.91);
  weight*=1.-.25*smoothstep(24.,118.,d);
  if(bay>.5)weight*=.29+.27*smoothstep(5.,30.,d);
  sea=mix(sea,reflected,weight);
  sea=mix(sea,rim*(1.-night*.56),.31*smoothstep(32.,158.,d));
  if(bay>.5){
   float sheenBand=.21*exp(-abs(edge)*2.6)+film*(.3+.18*chop);
   sand=mix(sand,reflected,sheenBand*(1.-.32*shadeCloud));
  }else sand=mix(sand,reflected,exp(-abs(edge)*2.2)*.34);
  vec3 c=mix(sand,sea,bay>.5?smoothstep(-.038,.72,edge):smoothstep(-.067,1.0,edge));
  vec3 r=reflect(-v,N);
  vec3 source=normalize(mix(sun,vec3(-.82,.191,-.84),night));
  float sunlit=max(0.,dot(source,r));
  float glints=pow(sunlit,218.)*.64+pow(sunlit,2120.)*2.16;
  float glitter=smoothstep(.73,.94,chop)*smoothstep(.37,.7,ripples);
  if(bay>.5)sheen*=1.-shadeCloud;
  c+=(glints*mix(vec3(1.,.76,.41),vec3(.38,.73,1.),night)+glitter*.91)*(1.-cloud)*(1.-.52*night)*sheen;

  float wash=edge+.18*(ripples-.5)+.16*(chop-.5);
  float lace=(1.-smoothstep(.032,.24,abs(wash)))*(.48+.52*chop);
  lace+=.58*smoothstep(.57,.82,light+.21*grain)*(1.-smoothstep(.08,.61,abs(wash-.08)));
  float curl=abs(fract(shore*.29+t*.19+.13*ripples)-.5);
  lace+=smoothstep(.56,.82,chop+light*.2)*(1.-smoothstep(.0,.135,curl))*smoothstep(.0,.42,edge)*(1.-depth);
  if(bay>.5){
   // A thin leading lip, perforated froth behind it and broken streaks
   // left on the sand when the sheet of water drains back down the slope.
   float lip=wash+.13*(n(q*8.)-.5);
   vec2 drift=vec2(wave.y+.08*chop+.05*ripples,.027*sin(2.*t+q.y));
   vec3 cells=texture2D(lattice,(q+drift)*vec2(.38,.59)).rgb;
   float bubbles=texture2D(lattice,(q-drift*.31)*.85).g;
   float holes=smoothstep(.26,.79,cells.b+.43*chop);
   float rimFoam=1.-smoothstep(.018,.083+.023*storm,abs(lip));
   float sheet=smoothstep(-.026,.073,lip)*(1.-smoothstep(.11,.55+.23*storm,lip));
   lace=rimFoam*(.58+.39*grain);
   lace+=sheet*(.17+.68*cells.g+.46*bubbles+.53*holes)*(.51+.49*chop);
   lace+=film*(.08+.51*cells.g+.25*bubbles)*smoothstep(.36,.7,ripples);
   float crest=wave.z*smoothstep(.31,.87,shore)*(1.-smoothstep(1.4,3.42,shore));
   lace+=crest*(.07+.57*smoothstep(.39,.77,chop+.23*cells.g)+.19*bubbles)*(.72+.6*storm);
   lace*=.91+.15*storm;
  }
  float age=t-foam;
  float pulse=0.;
  for(int i=0;i<3;i++){
   float a=age-float(i)*.32;
   pulse+=step(0.,a)*exp(-abs(length(q-splash)-a*2.4)*8.)*max(0.,1.-a*.27);
  }
  pulse*=smoothstep(-.21,.17,edge);
  float bio=(.042+1.18*light+glitter*6.)*exp(-abs(edge)*.36)+.52*exp(-abs(edge)*1.8);
  vec3 froth=vec3(1.);
  if(bay>.5)froth=mix(vec3(.93,1.,1.),vec3(1.,.77,.61),dusk)*(1.-.39*cloud-.61*shadeCloud)*(1.-.46*shade);
  c=mix(c,froth,clamp(lace+pulse,0.,1.)*(1.-night*.85));
  c+=vec3(.005,.68,1.)*(.94*lace+bio+.23*glitter+2.*pulse)*night*smoothstep(-.38,.24,edge);
  if(bay<.5){
  vec2 hull=mat2(.645,.764,-.764,.645)*(q-vec2(1.45,-6.25));
  float keel=length(hull*vec2(.92,.38));
  c*=1.-.55*(1.-smoothstep(.56,1.5,keel+.15*ripples));
  float wake=abs(keel-.96+.23*(chop-.62));
  c+=mix(vec3(.48,.74,.84),vec3(.04,.68,1.),night)*smoothstep(.6,.82,ripples+.2*chop)*(1.-smoothstep(.0,.19,wake));
  }
  c=mix(c,rim*(1.-night*.59),.46*smoothstep(84.,265.,d));
  gl_FragColor=vec4(c,1.);
 `,uniforms)
 surface.add(water)
 const b=batch(classic),{line,orb,add}=b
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
 mesh(classic,fronds,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 for(let i=0;i<83;i++){
  const x=5.92*rnd()-2.96,z=.68+3*rnd(),y=(z-1.48*sin(x*.2)-.44*sin(.89*x)+.037*x*x)*.123
  if(y>.033)orb([0xffe1ba,0xda9771,0xb88679][i%3],x,y,z,.022+.037*rnd(),.026,.04)
 }
 for(let [x,z,r] of [[-1.47,1.63,.34],[.95,2.15,.216],[1.72,1.46,.211]]){
  const bed=(a,b)=>(b-1.48*sin(a*.2)-.44*sin(.89*a)+.037*a*a)*.123
  const y=bed(x,z)+.029
  for(let i=0;i<5;i++){
   const a=i*ta/5+x
   const rise=bed(x+r*cos(a),z+r*sin(a))-bed(x,z)
   add(cone,0xff7949,x+cos(a)*r*.48,y+rise*.48-.012,z+sin(a)*r*.48,r*.32,r,r*.16,
    new T.Quaternion().setFromUnitVectors(up,V(cos(a),rise/r-.04,sin(a)).normalize()))
   for(let k=0;k<6;k++){
    const l=.18+.12*k,X=x+cos(a)*r*l,Z=z+sin(a)*r*l
    orb(0xffdaa1,X,bed(X,Z)+(.029+.16*r)*(1-l),Z,.012)
   }
  }
  orb(0xf56e34,x,y,z,.33*r,.061,.33*r)
 }
 b.done()
 // A clinker-built skiff. The camera rides just forward of the mast.
 const boat=group(classic,1.45,0,-6.25),wood=0xa46037,navy=0x164f6c,linen=0xfff2ce,red=0xe4584e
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
 // Brass cleats and a shaded riding light, attached to the moving mast.
 for(const s of [-1,1]){
  const p=rimPoint(.177,s,1)
  hull.line(brass,p,[p[0],p[1]+.064,p[2]],.027,fittings)
  hull.line(brass,[p[0],p[1]+.064,p[2]-.078],[p[0],p[1]+.064,p[2]+.078],.019,fittings)
 }
 for(let j=0;j<3;j++)hull.line(brass,[0,.927+j*.051,0],[0,.951+j*.051,0],.073,fittings)
 hull.line(wood,[0,1.62,0],[0,1.62,.463],.019)
 hull.line(wood,[0,1.62,.407],[0,1.46,.407],.013)
 hull.line(brass,[0,1.395,.407],[0,1.47,.407],.117,fittings)
 hull.line(brass,[0,1.135,.407],[0,1.178,.407],.121,fittings)
 hull.line(0xffe4a0,[0,1.176,.407],[0,1.395,.407],.094,basic)
 const ridingLight=new T.PointLight(0xffa052,0,3.81,1.48)
 ridingLight.position.set(0,1.28,.407);boat.add(ridingLight)
 hull.done()
 // Merge static sail and hull strips into a single draw.
 const boatGeo=new T.BufferGeometry()
 boatGeo.setAttribute('position',new T.Float32BufferAttribute(bp,3));boatGeo.setAttribute('color',new T.Float32BufferAttribute(bc,3));boatGeo.computeVertexNormals()
 mesh(boat,boatGeo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}))


 // The two dive sites use a separate seafloor and a scattering sky viewed from below.
 const abyss=mesh(deep,sky.geometry,shader(waterColumn))
 abyss.renderOrder=-100
 const floor=new T.PlaneGeometry(110,110,105,105);floor.rotateX(-pi/2)
 const floorY=(x,z)=>-3.08+.42*sin(x*1.28+z*.28)+.19*cos(z*1.42)
 for(let i=0;i<floor.attributes.position.count;i++){
  let p=floor.attributes.position
  p.setY(i,floorY(p.getX(i),p.getZ(i)))
 }
 const seabed=mesh(deep,floor,shader(sandBed))
 seabed.material.transparent=true;seabed.renderOrder=-10
 const reef=group(deep),coral=batch(reef)
 const reefStone=new T.IcosahedronGeometry(1,2),rp=reefStone.attributes.position
 for(let i=0;i<rp.count;i++){
  const v=V().fromBufferAttribute(rp,i)
  v.multiplyScalar(1+.118*sin(v.x*6+v.y*9+v.z*13))
  rp.setXYZ(i,v.x,v.y,v.z)
 }
 reefStone.computeVertexNormals()
 const limestone=new T.MeshPhongMaterial({shininess:7,specular:0x204058})
 limestone.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 stone;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   stone=(instanceMatrix*vec4(position,1.)).xyz;`)
  shader.fragmentShader=common+'varying vec3 stone;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 p=stone.xz+stone.y*vec2(.64,1.03);
   float moss=fb(3.*p)+.26*n(26.*p);
   diffuseColor.rgb*=.38+.75*moss;
   diffuseColor.rgb+=vec3(.025,.19,.119)*smoothstep(.61,.85,moss);`)
 }
 gardens({coral,uniforms,floorY,rot,rock:reefStone,limestone})
 const reefRand=random(532),pebble=new T.IcosahedronGeometry(1)
 for(let i=0;i<173;i++){
  const x=(i%2?1:-1)*(.81+2.03*reefRand()),z=3.26-reefRand()*13
  const r=.021+.132*reefRand()**2
  coral.add(pebble,[0x8992ab,0x306689,0x4a9e8c,0x98cac5][i%4],x,floorY(x,z),z,r,r*.5,r*.72,rot(0,i,.34),limestone)
 }
 // Tapered blades of kelp sway as the current changes.
 const kelpSeed=seed,kelp=[],kc=[]
 for(let i=0;i<132;i++){
  let x=(i%2?1:-1)*(1.73+5.3*rnd()),z=4.2-17*rnd(),y=floorY(x,z)-.12
  for(let j=-2;j<=2;j++){
   let l=.58+1.31*rnd(),hue=C([0x18bf97,0x58cc98,0x0a849a][i%3])
   function point(u,s){
    return [x+j*u*.18+.12*sin(6*u+j)+s*.045*(1.-u*u),y+u*l,z+.13*cos(j+u)]
   }
   for(let k=0;k<13;k++){
    const u=k/13,v=(k+1)/13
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
 const turtle=group(deep),glide=greenTurtle({parent:turtle,group,mesh,paint,uniforms})
 const school=group(deep),swim=shoal(school,uniforms)
 const jelly=group(deep)
 const pods=medusae({jelly,group,mesh,uniforms,C,rnd,paint})
 const gleam=new T.PointLight(0xc969ff,0,5.9,1.45)
 jelly.add(gleam)
 const motes=new T.BufferGeometry(),points=new T.Float32BufferAttribute(new Float32Array(760*3),3)
 motes.setAttribute('position',points)
 const glowTex=paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,63)
  for(let [u,a] of [[0,1],[.079,.94],[.16,.46],[.35,.18],[1,0]])g.addColorStop(u,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const plankton=new T.Points(motes,new T.PointsMaterial({map:glowTex,size:.094,color:0xc0ffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 plankton.frustumCulled=false;deep.add(plankton)
 const bubbles=group(deep),bubbleTex=paint(64,64,c=>{
  const iris=c.createRadialGradient(32,32,3,32,32,29)
  iris.addColorStop(0,'#bfd5ff00');iris.addColorStop(.66,'#e6f6ff08');iris.addColorStop(1,'#8befff76')
  c.fillStyle=iris;c.fillRect(0,0,64,64)
  c.strokeStyle='#ffbbefa3';c.lineWidth=3;c.beginPath();c.arc(32,32,25,.53,1.67);c.stroke()
  c.strokeStyle='#93f1ffb0';c.lineWidth=2.2;c.beginPath();c.arc(32,32,29,0,ta);c.stroke()
  c.strokeStyle='#ffffff';c.lineWidth=5;c.beginPath();c.arc(32,32,23,3.78,4.62);c.stroke()
 })
 const bubbleMat=new T.SpriteMaterial({map:bubbleTex,blending:T.AdditiveBlending,depthWrite:false,transparent:true})
 for(let i=0;i<26;i++)bubbles.add(new T.Sprite(bubbleMat))
 const current=new T.BufferGeometry(),stream=new T.Float32BufferAttribute(new Float32Array(90),3)
 current.setAttribute('position',stream)
 const currents=new T.Points(current,new T.PointsMaterial({map:bubbleTex,size:.076,color:0xacefff,opacity:.71,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 currents.frustumCulled=false;deep.add(currents)
 const origin=V(),lateral=V()
 let bubbleStart=-100,portrait=false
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
  portrait=narrow
  boat.position.y=.073*sin(t*1.17)*sway
  boat.rotation.set(.019*sin(t)*sway,.87+.027*cos(.37*t)*sway,.041*sin(1.54*t)*sway,'YXZ')
  if(i===11&&state.bay){
   camera.position.set(narrow?-.52:.51,2.64,narrow?11.78:10.24)
   target.set(narrow?-3.32:1.52,narrow?1.22:3.06,-11.4)
   camera.fov=narrow?74:54
  }else if(i===11){
   camera.position.set(narrow?.62:0,2.02,narrow?6.48:5.76)
   target.set(narrow?.88:0,.17,-7.5);camera.fov=narrow?72:58
  }else if(i===12){
   camera.position.copy(boat.localToWorld(V(0,1.23,-.56)))
   target.copy(boat.localToWorld(V(0,.306,-5.03)));camera.fov=narrow?84:67
  }else if(i===13){
   camera.position.set(0,-.51,5.6);target.set(0,.37,-4);camera.fov=narrow?82:62
  }else{
   camera.position.set(-.1,.18,narrow?6.51:6.92);target.set(narrow?-.17:-.34,narrow?.98:1.32,-4.8);camera.fov=narrow?73:54
  }
 }
 ;[limestone,km].forEach((m,i)=>refractLight(m,uniforms,i))
 const lighting=illumination({scene,lamps,surface,reef,water,seabed,uniforms})
 const fog=new T.FogExp2(0x167199,.071)
 function update(t,i,wet,quality){
  const under=i>=13
  surface.visible=!under;deep.visible=under
  const bay=i===11&&state.bay
  uniforms.bay.value=Number(bay)
  classic.visible=!bay;resort.visible=bay
  dome.material=bay?tropical:sky.material
  if(bay){weather.update(t,wet);updateBay()}
  mode.value=+(i===14);storm.value=wet
  for(let j=0;j<lamps.length;j++){
   const l=lamps[j],src=lights[j]
   if(j!==1)l.position.copy(src.position)
   l.intensity=src.intensity
   l.color.copy(src.color);if(l.groundColor)l.groundColor.copy(src.groundColor)
   if(under){
    l.color.lerp(C(0x94f1ff),.44);l.intensity*=(1.17-env.night.value*.39)*(1.-.052*mode.value)
   }
  }
  lighting.update(renderer,i,quality)
  scene.fog=under?fog:null
  if(!under){
   ridingLight.intensity=.046+.44*env.dusk.value+1.41*env.night.value
   basic.color.setScalar(.86+.76*env.night.value)
   return
  }
  lamps[1].intensity*=1.13
  km.color.setScalar((1.-mode.value*.23)*(1.-env.night.value*.58))
  fog.color.copy(C(0x005477).lerp(C(0x053e61),mode.value)).multiplyScalar((1.-.64*env.night.value)*(1.-.46*env.cloud.value))
  fog.density=.088+mode.value*.014
  reef.position.y=i===14?.36:0
  glide(t,mode.value,portrait)
  school.visible=state.fish
  if(state.fish)swim(t)
  jelly.visible=i===14
  if(jelly.visible)pods.forEach(({g,x,y,z},k)=>{
   const side=k===0?1:portrait?.607:1
   g.position.set(x*side+.213*sin(t*.32+k*6.14),y+.21*sin(t*.74+k*2.29)+.064*sin(t*1.74+x*.7),z+.24*sin(.28*t+k))
   g.rotation.z=.156*cos(k+t*.42)+(k===0?-.21:k%2?-.17:.18)
  })
  if(jelly.visible){
   gleam.position.copy(pods[0].g.position)
   gleam.intensity=(2.67+env.night.value*1.73)*(1+.22*sin(t*1.62))
  }
  for(let k=0;k<760;k++)points.setXYZ(k,13*sin(k*7.28)+.26*sin(t*.43+k),((k*39.37+t*.133)%13)-4,12*cos(17.32*k)-4)
  points.needsUpdate=true
  for(let k=0;k<stream.count;k++){
   const f=(k*.614+t*(.158+.026*sin(k)))%1
   stream.setXYZ(k,(k%2?1:-1)*(1.13+1.28*Math.abs(cos(k*2.1)))+.176*sin(k+7.*f),-2.3+f*7.,-3.1+2.66*cos(k*17.))
  }
  stream.needsUpdate=true
  const age=t-bubbleStart
  bubbles.visible=age<4.2
  if(bubbles.visible)bubbles.children.forEach((o,k)=>{
   const f=age-k*.049
   o.visible=f>=0&&f<3
   o.position.copy(origin).addScaledVector(lateral,.43*sin(4*k)+.15*sin(f*3+k));o.position.y+=1.48*f-1.08
   o.scale.setScalar(.08+.065*sin(17*k))
  })
 }
 return {scene,state,trigger,frame,update,release:lighting.release}
}

