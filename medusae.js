import * as T from 'three'

// The four nearest bells use a denser margin. All instances of the same
// colour share their shaders, deriving swimming phase from world position.
export function medusae({jelly,group,mesh,uniforms,C,rnd,paint}){
 const pods=[],materials=[]
 const close=new T.PlaneGeometry(1,1,144,38),far=new T.PlaneGeometry(1,1,64,21)
 const haloMap=paint(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [r,a] of [[0,1],[.2,.69],[.38,.33],[.62,.086],[1,0]])g.addColorStop(r,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 // Five undulating oral arms surrounded by 24 threadlike tentacles.
 function strands(segments,count){
  const strip=new T.PlaneGeometry(1,1,2,segments)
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
 const silky=strands(68,29),fine=strands(26,15)
 const hues=[0xe846ff,0x38eaff,0xff77aa,0x926bff]
 for(const hue of hues){
  const mat=(vertex,fragment)=>{
   const m=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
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
   float flute=.034*cos(16.*a+phase*.47)+.012*sin(32.*a);
   float r=sin(phi)*(.92+.089*beat)*(1.+flute*flounce+.018*cos(8.*a));
   float h=.226+cos(phi)*(.79-.077*beat)+flounce*(flute+.049*beat);
   v=vec3(r*cos(a),h,r*sin(a));
   norm=normalMatrix*vec3(sin(phi)*cos(a),cos(phi)*1.22,sin(phi)*sin(a));
  `,`
   float a=tex.x*6.2831853,u=tex.y;
   float nd=dot(normalize(eye),normalize(norm));
   float rim=pow(1.-abs(nd),2.6);
   float curl=a+.029*sin(9.*u+phase*.35);
   float canal=pow(.5+.5*cos(8.*curl),32.);
   float vein=pow(.5+.5*cos(24.*curl+2.8*sin(7.*u)),23.);
   float petal=exp(-70.*abs(u-.44-.103*cos(4.*a+phase*.21)));
   float hem=smoothstep(.845,1.,u);
   float edge=exp(-97.*(1.-u));
   vec2 grid=vec2(tex.x*64.+1.28*sin(14.*u),u*16.+.42*sin(a*8.));
   vec2 cell=fract(grid)-.5;
   float seed=fract(sin(dot(floor(grid),vec2(3.33,37.21)))*531.73);
   float speck=1.-smoothstep(.036,.21+.068*seed,length(cell));
   speck*=smoothstep(.3,.79,u)*smoothstep(.27,.72,seed);
   float pulse=.5+.5*cos(phase-4.2*u);
   float light=.129+.103*pulse+.39*rim+.21*hem+.35*edge;
   light+=.14*canal+.054*vein+.127*petal+.64*speck;
   light*=mix(.59,1.,smoothstep(-.45,.12,nd));
   vec3 tone=mix(hue,vec3(.29,.62,1.),.24*(1.-u));
   tone=mix(tone,vec3(.91,.98,1.),min(.93,.17*rim+.28*canal+.37*hem+.44*edge+.5*speck));
   gl_FragColor=vec4(tone,light);
  `)
  const tails=mat(`
   float k=position.x,u=1.-uv.y,s=uv.x-.5;
   float thin=step(4.5,k);
   float a=mix(k*1.256637,(k-5.)*2.39996,thin);
   float lag=phase-3.9*u;
   float r=mix(.186,.772,thin)*(.92+.087*beat)*(1.-.45*u);
   float len=mix(1.69,2.24,thin)*(.92+.237*sin(k*41.52));
   float frill=sin(u*57.+k*3.+phase);
   float w=mix(.212+.082*frill,.019+.006*sin(k*5.),thin)*pow(max(.0,1.-u),.46);
   float twist=mix(14.*u+a-.55*phase,a+u*4.+phase*.36,thin);
   vec2 flow=vec2(.26*sin(lag*.66+1.68*u)+.62*sin(phase*.36+2.1*u),.3*sin(phase*.65-u*3.));
   vec2 offset=r*vec2(cos(a),sin(a))+u*flow+.113*u*vec2(sin(lag+a+8.*u),cos(a+6.*u));
   offset+=vec2(cos(twist),sin(twist))*s*w;
   float ripple=(1.-thin)*(.075*cos(44.*u+a)*abs(s)+.062*sin(lag+a));
   v=vec3(offset.x,.113+.046*beat-len*u+ripple,offset.y);
   norm=vec3(thin,frill,k);
  `,`
   float edge=smoothstep(.28,.5,abs(tex.x-.5));
   float lace=.47+.31*norm.y+.19*cos(61.*tex.y+phase+norm.z);
   float alpha=mix(.185+.26*lace+.28*edge,.57+.19*lace,norm.x);
   alpha*=smoothstep(.0,.47,tex.y)*(.68+.24*tex.y);
   vec3 glow=mix(hue,vec3(.51,.82,1.),.22+.24*edge+.22*(1.-tex.y));
   gl_FragColor=vec4(glow,alpha);
  `)
  const glow=new T.SpriteMaterial({map:haloMap,color:hue,depthWrite:false,opacity:.41,blending:T.AdditiveBlending})
  materials.push([cap,tails,glow])
 }
 const lead=[[-.59,1.04,-.84,1.26],[2.76,.36,-2.32,.83],[-3.72,-.17,-2,.71],[4.87,2.82,-5,.66]]
 for(let i=0;i<20;i++){
  const g=group(jelly),[cap,tails,glow]=materials[i%4]
  mesh(g,i<4?close:far,cap).frustumCulled=false
  mesh(g,i<4?silky:fine,tails).frustumCulled=false
  const halo=new T.Sprite(glow);halo.scale.setScalar(4.46);halo.position.y=.34;g.add(halo)
  const [x,y,z,s]=lead[i]||[(i%2?1:-1)*(4.08+rnd()*10),rnd()*5.79-.61,-6-rnd()*13,.32+rnd()*.64]
  g.scale.setScalar(s)
  pods.push({g,x,y,z})
 }
 return pods
}
