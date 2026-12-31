import * as T from 'three'
import {random} from './detail.js'
import {refractLight} from './dive.js'

const {PI,sin,cos,pow}=Math
// Each species has its own cross sections, swept fins and tail fork.
// Everything shares one continuous swimming wave, including the paired fins.
function anatomy(kind,far){
 const pos=[],uv=[],part=[],idx=[]
 function patch(tag,n,m,point){
  const base=pos.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m
   pos.push(...point(u,v));uv.push(u,v);part.push(tag)
   if(i<n&&j<m){
    let a=base+j*(n+1)+i,b=a+n+1
    idx.push(a,b,a+1,b,b+1,a+1)
   }
  }
 }
 const h=[.49,.567,.69][kind]
 function profile(x){
  const q=(x+1)*.5
  return .104*(1-q)+h*pow(Math.max(0,1-x*x),.61)*(.88+.39*x)*(.54+.46*T.MathUtils.smoothstep(q,.028,.34))
 }
 patch(0,far?16:38,far?12:24,(u,v)=>{
  const x=-1+u*2,a=v*PI*2,r=profile(x)
  return [x,r*cos(a)-.06*x**5,r*(kind===2?.36:.53)*sin(a)]
 })
 // Fan tail with a gently notched trailing edge.
 patch(1,far?3:10,far?9:22,(u,v)=>{
  const s=v*2-1,span=kind===0?.36:.48
  const fork=kind===0?.69-.12*s*s:.49+.25*s*s
  return [-.925-u*fork,s*(.101+u*span),.048*u*sin(v*PI)]
 })
 for(const side of [-1,1]){
  patch(2,far?10:23,far?2:5,(u,v)=>{
   const x=-.82+1.45*u
   const crest=kind===2&&side>0?1.18*pow(u,4)*pow(1-u,.34)*2:.16
   return [x-v*(.12+.68*crest),side*(profile(x)*.92+v*(.053+crest)*pow(sin(PI*u),.52)),0]
  })
  patch(3,far?6:14,far?2:6,(u,v)=>{
   const r=.38+.16*sin(PI*u)
   return [.3-v*r-.08*u,-.038-.11*v+(u-.48)*(.068+.34*v),side*(h*(kind===2?.26:.4)+.24*v)]
  })
  patch(4,9,3,(u,v)=>[.24-.29*u-.28*v,-h*.86-v*.21*sin(PI*u),side*(.043+.065*v)])
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('part',new T.Float32BufferAttribute(part,1))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}

function skin(kind,uniforms){
 const mat=new T.MeshPhongMaterial({side:T.DoubleSide,shininess:48,specular:0x516886})
 mat.defines={SPECIES:kind}
 mat.onBeforeCompile=s=>{
  s.uniforms.stroke=uniforms.time
  const shared='varying vec3 flank; varying vec3 finUV;\n'
  s.vertexShader=shared+'uniform float stroke;attribute float part;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   flank=position;finUV=vec3(uv,part);
   float wave=stroke*6.1+float(gl_InstanceID)*3.46+position.x*2.55;
   transformed.z+=.143*sin(wave)*pow(max(0.,.41-position.x),1.65);
   if(part==3.)transformed.z+=sign(position.z)*.079*uv.y*sin(wave*1.13);
  `)
  s.fragmentShader=shared+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=flank.xy;
   vec3 ink=vec3(.008,.011,.038),pearl=vec3(1.,.96,.84),gold=vec3(1.,.49,.014);
   float x=p.x,y=p.y;
   float detail=1.-smoothstep(.043,.135,fwidth(x)+fwidth(y));
   float arch=x+.24*y*y-.11*y;
   #if SPECIES == 0
    vec3 skin=vec3(1.,.211,.015);
    float band=min(min(abs(arch-.436),abs(x+.17+.089*cos(y*9.))*.8),abs(x+.814)*1.39);
    skin=mix(ink,skin,smoothstep(.142,.169,band));
    skin=mix(pearl,skin,smoothstep(.10,.116,band));
    vec3 fin=vec3(1.,.27,.018);
   #elif SPECIES == 1
    vec3 skin=mix(vec3(.012,.078,.73),vec3(.03,.61,.99),(1.-smoothstep(-.36,.51,y)));
    float waveBand=abs(y-.237+.28*x*x);
    skin=mix(ink,skin,smoothstep(.081,.103,waveBand-.072*(1.-x)));
    skin=mix(skin,ink,1.-smoothstep(.04,.071,abs(y+.217-.46*(x+.31)*(x+.31))));
    skin=mix(skin,vec3(.076,.56,1.),1.-smoothstep(.16,.19,length((p-vec2(-.22,.09))*vec2(.63,1.3))));
    skin=mix(skin,gold,1.-smoothstep(-.60,-.53,x+abs(y)*1.65));
    vec3 fin=finUV.z==2.?vec3(.044,.24,.91):gold;
   #else
    vec3 skin=mix(pearl,gold,smoothstep(.13,.7,-x));
    skin=mix(ink,skin,smoothstep(.153,.179,min(abs(x-.62+.29*y),abs(x-.023+.52*y))));
    vec3 fin=finUV.z==2.?pearl:gold;
   #endif
   skin=mix(skin,pearl,.37*smoothstep(.17,.55,-y));
   vec2 tiles=p*vec2(22.,26.);
   tiles.x+=.5*mod(floor(tiles.y),2.);
   float scale=length(fract(tiles)-.5);
   skin*=1.-.16*smoothstep(.29,.54,scale)*(1.-smoothstep(.01,.46,x));
   float gill=abs(x-.396-.46*y*y);
   skin*=1.-.36*(1.-smoothstep(.0,.019,gill))*(1.-smoothstep(.14,.24,abs(y)));
   float eye=length(p-vec2(.705,.061));
   skin=mix(skin,ink,1.-smoothstep(.111,.122,eye));
   skin=mix(skin,vec3(1.,.74,.18),1.-smoothstep(.091,.097,eye));
   skin=mix(skin,ink,1.-smoothstep(.067,.076,eye));
   skin+=vec3(1.9)*(1.-smoothstep(.016,.029,length(p-vec2(.728,.09))));
   skin*=1.-.83*smoothstep(.853,.91,x)*(1.-smoothstep(.006,.016,abs(y+.079-.22*(x-.94))));
   vec3 baseTint=skin;
   if(finUV.z>.5){
    vec2 f=finUV.z==1.?finUV.xy:finUV.yx;
    float ray=.5+.5*detail*cos(87.*f.y);
    fin=mix(fin,ink,.92*smoothstep(.72,.79,f.x));
    fin=mix(fin,pearl,.86*smoothstep(.94,.99,f.x));
    if(finUV.z==3.)fin=mix(baseTint,fin,.19+.58*f.x);
    skin=fin*(.67+.37*ray);
   }
   #if SPECIES == 0
    vec3 base=vec3(1.,.31,.04);
   #elif SPECIES == 1
    vec3 base=vec3(.015,.33,.92);
   #else
    vec3 base=vec3(1.,.76,.19);
   #endif
   skin=mix(skin,base,(1.-detail)*.52);
   diffuseColor.rgb=skin;
   totalEmissiveRadiance+=skin*(.13+.29*(1.-night));
  `)
 }
 refractLight(mat,uniforms,10+kind)
 return mat
}

export function shoal(root,uniforms){
 const rng=random(512),dummy=new T.Object3D()
 const groups=Array.from({length:6},(_,j)=>{
  const k=j%3
  const m=new T.InstancedMesh(anatomy(k,j>=3),skin(k,uniforms),13)
  m.frustumCulled=false;root.add(m)
  return m
 })
 const fish=Array.from({length:39},()=>[rng()*6.283,rng(),rng()])
 return t=>groups.forEach((m,j)=>{
  const k=j%3
  const deep=uniforms.mode.value
  m.count=j<3?2:deep?7:11
  for(let index=0;index<m.count;index++){
   const i=j<3?index:index+2
   const [p,b,c]=fish[i*3+k]
   const near=i<2,dir=k===1?-1:1
   const a=near?[2.49,-.68,4.6][k]+t*(.195+.031*k)+i*(PI-.29):p+t*(.135+.041*c)
   // Keep the closest swimmers inside the open channel between the two tall fans.
   const rx=near?(deep?1.61:2.91):5.1+b*4,rz=near?1.58:2.3
   const x=dir*rx*sin(a),z=(near?-.085-.77*k-i*1.3+deep*.32:-4.46-3.1*c)+rz*cos(a)
   const baseY=(near?[[.038,.65,-.37],[1.12,-.73,.32]][i][k]:-.64+2.12*b)+.19*sin(t*1.17+p)+.26*cos(a)-deep*1.13
   const bank=T.MathUtils.smoothstep(Math.abs(x),1.25,2.9)
   const rise=bank*(.09+.54*Math.exp(-.39*(z+1.58)**2))
   const y=baseY+rise+(!near&&deep?bank*1.27+.36:0)
   dummy.position.set(x,y,z)
   dummy.rotation.set(.095*sin(a*3),Math.atan2(rz*sin(a),dir*rx*cos(a)),.115*cos(t*1.17+p),'YXZ')
   dummy.scale.setScalar((near?.376-.122*i:.128+.137*c)*(deep?.61:.86))
   dummy.updateMatrix();m.setMatrixAt(index,dummy.matrix)
  }
  m.instanceMatrix.needsUpdate=true
 })
}
