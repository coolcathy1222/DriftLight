import * as T from 'three'

// The four nearest bells use a denser margin. All instances of the same
// colour share their shaders, deriving swimming phase from world position.
export function medusae({jelly,group,mesh,uniforms,C,rnd,paint}){
 const pods=[],materials=[]
 const close=new T.PlaneGeometry(1,1,192,46),far=new T.PlaneGeometry(1,1,80,19)
 const haloMap=paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.2,.69],[.38,.33],[.62,.086],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 // Five undulating oral arms surrounded by 24 threadlike tentacles.
 function strands(segments,count){
  const strip=new T.PlaneGeometry(1,1,segments>50?3:1,segments)
  const uv=strip.attributes.uv,cords=[],uvs=[],indices=[]
  for(let i=0;i<count;i++){
   const start=cords.length/3
   for(let j=0;j<uv.count;j++){
    cords.push(i,0,0);uvs.push(uv.getX(j),uv.getY(j))
   }
   for(const n of strip.index.array)indices.push(n+start)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(cords,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(indices)
  return g
 }
 const silky=strands(72,29),fine=strands(26,15)
 const hues=[0xff4db4,0x38eaff,0xb987ff,0xffaa47]
 for(const hue of hues){
  const mat=(vertex,fragment,shell=false)=>{
   const m=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:shell?T.NormalBlending:T.AdditiveBlending,
    uniforms:{time:uniforms.time,hue:{value:C(hue)},night:uniforms.night},
    vertexShader:`uniform float time;varying vec2 tex;varying vec3 norm,eye;varying float phase,beat;
     void main(){
      tex=uv;
      phase=time*1.62+modelMatrix[3].x*.8+modelMatrix[3].z*.38;
      beat=sin(phase)+.23*sin(2.*phase);
      vec3 v;
      `+vertex+`
      vec4 m=modelViewMatrix*vec4(v,1.);
      eye=-m.xyz;gl_Position=projectionMatrix*m;
     }`,
    fragmentShader:`uniform vec3 hue;uniform float night;
     varying vec2 tex;varying vec3 norm,eye;varying float phase,beat;
     void main(){
      float extinction=exp(-.072*max(0.,length(eye)-7.))*(.94+.15*night);
      `+fragment+`
      gl_FragColor.a*=extinction;
     }`
   })
   m.forceSinglePass=true
   return m
  }
  const cap=mat(`
   float a=uv.x*6.2831853,phi=uv.y*1.91;
   float flounce=pow(uv.y,5.);
   float flute=.037*cos(16.*a+phase*.47)+.012*sin(32.*a)+.038*cos(8.*a+phase*.3);
   phi+=.045*sin(8.*a)*flounce;
   float r=sin(phi)*(.92+.089*beat)*(1.+flute*flounce+.018*cos(8.*a));
   float h=.226+cos(phi)*(.79-.077*beat)+flounce*(.68*flute+.049*beat);
   v=vec3(r*cos(a),h,r*sin(a));
   norm=normalMatrix*vec3(sin(phi)*cos(a),cos(phi)*1.22,sin(phi)*sin(a));
  `,`
   float a=tex.x*6.2831853,u=tex.y;
   float nd=dot(normalize(eye),normalize(norm));
   float rim=pow(clamp(1.-abs(nd),0.,1.),2.6);
   float curl=a+.021*sin(11.*u+phase*.35);
   float rib=.5+.5*cos(8.*curl);
   float canal=pow(rib,56.);
   float fork=abs(fract(8.*curl/6.2831853+.5)-.5);
   float vein=exp(-96.*abs(fork-.327*smoothstep(.45,.92,u)));
   float petal=exp(-48.*abs(u-.38-.136*cos(4.*a+phase*.19)));
   float hem=smoothstep(.79,1.,u);
   float edge=exp(-81.*(1.-u));
   float lace=exp(-124.*abs(u-.912-.028*cos(a*24.+phase*.3)));
   vec2 grid=vec2(tex.x*49.+1.1*sin(9.*u),u*12.+.39*sin(a*8.));
   vec2 id=floor(grid);
   vec2 jitter=fract(sin(vec2(dot(id,vec2(7.3,23.17)),dot(id,vec2(14.9,3.8))))*487.27);
   vec2 cell=fract(grid)-.5+(jitter-.5)*.48;
   float size=.04+.143*jitter.y;
   float speck=(1.-smoothstep(size*.5,size,length(cell)))*smoothstep(.31,.57,u)*smoothstep(.12,.56,jitter.x);
   float pulse=.5+.5*cos(phase-4.2*u);
   float shine=pow(max(0.,dot(normalize(norm),normalize(vec3(-.41,.74,.57)))),38.);
   float veins=(.32*canal+.2*vein+.34*petal)*smoothstep(.05,.28,u);
   vec3 frost=vec3(.67,.96,1.);
   vec3 pigment=mix(hue,vec3(.198,.093,.64),.39-.22*rib+.08*cos(a*16.));
   if(hue.b<.24)pigment=mix(pigment,vec3(1.,.34,.035),.67);
   vec3 tone=mix(pigment,frost,.11+.32*rim+.15*hem+.085*pulse);
   tone+=vec3(.96,.71,.98)*(veins+.9*speck+.4*lace+.83*edge+.52*rim+.48*shine);
   tone+=hue*(.15+.23*pulse)+vec3(.085,.023,.14);
   float alpha=.33+.13*rib+.18*hem+.61*rim+.58*speck+.5*edge+.45*shine+veins;
   gl_FragColor=vec4(tone,min(1.,alpha)*mix(.38,1.,smoothstep(-.26,.08,nd)));
  `,true)
  // A separate inner skirt with a scalloped, pleated lip.
  const skirt=mat(`
   float a=uv.x*6.2831853,u=uv.y;
   float fold=cos(32.*a+phase*.47+.76*sin(u*5.));
   float r=(.28+.54*sqrt(u)+.043*u*fold)*(.92+.089*beat);
   v=vec3(r*cos(a),.57-.64*u+u*(.036*fold+.06*cos(a*8.+phase*.34)),r*sin(a));
   norm=vec3(fold,cos(4.*a),u);
  `,`
   float edge=exp(-33.*(1.-tex.y));
   float flower=exp(-34.*abs(tex.y-.32-.16*norm.y));
   float glow=.084+.077*norm.x+.39*flower+.62*edge;
   gl_FragColor=vec4(mix(hue,vec3(1.,.76,.97),.37+.31*edge),glow);
  `)
  const tails=mat(`
   float k=position.x,u=1.-uv.y,s=uv.x-.5;
   float thin=step(4.5,k);
   float a=mix(k*1.256637,(k-5.)*2.39996,thin);
   float lag=phase-3.9*u;
   float r=mix(.222,.872,thin)*(.92+.087*beat)*(1.-.45*u);
   float len=mix(2.11,2.64,thin)*(.92+.237*sin(k*41.52));
   float frill=sin(u*71.+k*3.+phase+abs(s)*2.6);
   float w=mix(.236+.084*frill,.017+.005*sin(k*5.),thin)*pow(max(.0,1.-u),.46);
   float twist=mix(11.*u+a-.55*phase,a+u*4.+phase*.36,thin);
   vec2 flow=vec2(.26*sin(lag*.66+1.68*u)+.43*sin(phase*.36+2.1*u),.3*sin(phase*.65-u*3.));
   vec2 offset=r*vec2(cos(a),sin(a))+u*flow+u*vec2(.21*sin(lag+a+11.*u),.19*cos(a+10.*u));
   offset+=vec2(cos(twist),sin(twist))*s*w;
   offset+=vec2(-sin(twist),cos(twist))*(1.-thin)*(.099*frill*abs(s)+.09*sin(k+u*13.+phase));
   float ripple=(1.-thin)*(.094*cos(66.*u+a)*abs(s)+.062*sin(lag+a));
   v=vec3(offset.x,.163+.046*beat-len*u+ripple,offset.y);
   norm=vec3(thin,frill,k);
  `,`
   float edge=smoothstep(.28,.5,abs(tex.x-.5));
   float lace=.47+.31*norm.y+.19*cos(61.*tex.y+phase+norm.z);
   float alpha=mix(.167+.201*lace+.29*edge,.72+.24*lace,norm.x);
   alpha*=smoothstep(.0,.47,tex.y)*(.68+.24*tex.y);
   vec3 glow=mix(hue,vec3(.29,.79,1.),.114+.23*edge+.44*(1.-tex.y));
   gl_FragColor=vec4(glow,alpha);
  `)
  const glow=new T.SpriteMaterial({map:haloMap,color:hue,depthWrite:false,opacity:.29,blending:T.AdditiveBlending})
  materials.push([cap,tails,glow,skirt])
 }
 const lead=[[-.28,1.91,-.82,.922],[-3.26,2.94,-2.42,.61],[3.15,1.49,-4.2,.49],[3.12,3.44,-2.8,.606],
  [-3.5,.34,-3,.45],[-2.41,1.23,-5.5,.378],[.14,-.15,-7,.43]]
 for(let i=0;i<12;i++){
  const g=group(jelly),[cap,tails,glow,skirt]=materials[i%4]
  const shell=mesh(g,i<4?close:far,cap)
  shell.frustumCulled=false;shell.renderOrder=3
  if(i<4)mesh(g,far,skirt).frustumCulled=false
  mesh(g,i<4?silky:fine,tails).frustumCulled=false
  const halo=new T.Sprite(glow);halo.scale.setScalar(4.46);halo.position.y=.34;g.add(halo)
  const [x,y,z,s]=lead[i]||[(i%2?1:-1)*(5.5+rnd()*9),rnd()*5.79-.61,-6-rnd()*13,.32+rnd()*.64]
  g.scale.setScalar(s)
  pods.push({g,x,y,z})
 }
 return pods
}
