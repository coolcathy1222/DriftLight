import * as T from 'three'

// Aim one shadow atlas at the area visible from each viewpoint. The other destinations reuse the
// original unshadowed key light, even when a new world is created mid-ride.
export function wheelLighting(renderer,scene,key,water,casters,receivers){
 const sun=new T.DirectionalLight()
 const shadow=sun.shadow,cam=shadow.camera
 shadow.autoUpdate=false
 sun.target.position.set(0,6,6)
 sun.castShadow=true
 sun.visible=false
 scene.add(sun,sun.target)
 renderer.shadowMap.type=T.PCFShadowMap
 for(const group of [...casters,...receivers])group.traverse(m=>{
  if(!m.isMesh||m.material.transparent||m.material.isMeshBasicMaterial)return
  m.receiveShadow=true
  m.castShadow=casters.includes(group)
 })
 const u=water.material.uniforms
 Object.assign(u,{castMap:{value:null},castMatrix:{value:shadow.matrix},castOrigin:{value:0},castPower:{value:0},castSpread:{value:0}})
 const reflect=water.onBeforeRender
 water.onBeforeRender=function(...args){
  u.castMap.value=sun.visible?shadow.map?.texture:null
  reflect.apply(this,args)
 }
 let lastPane=-10,last=-10,lastHour=-1,lastAngle=-1,lastQuality=-1,lastSpin=-1
 return (angle,quality,t,hour,dusk,night,cloud,spin,pane)=>{
  const active=angle<7,home=angle>=3&&active
  key.visible=!active
  sun.visible=renderer.shadowMap.enabled=active
  if(!active){
   if(shadow.map){
    shadow.map.dispose();shadow.map=null;u.castMap.value=null
   }
   lastAngle=-1;u.castPower.value=0
   return
  }
  const size=Math.min([768,1536,2048][quality],renderer.capabilities.maxTextureSize)
  if(shadow.mapSize.x!==size){
   shadow.map?.dispose()
   shadow.map=null
   shadow.mapSize.set(size,size)
  }
  const interval=[.2,.066,.032][quality]
  const update=(home&&Math.abs(lastPane-pane)>.003)||angle!==lastAngle||quality!==lastQuality||Math.abs(hour-lastHour)>.024||t<last||(((!home&&spin!==lastSpin)||hour!==lastHour)&&t-last>=interval)
  if(update){
   const pier=angle===1
   const inside=angle===3||angle===4
   if(home)sun.target.position.set(0,3.1,inside?43:37)
   else if(angle===2)sun.target.position.set(0,6,55)
   else sun.target.position.set(0,6,pier?9:1)
   const w=home?(inside?6.7:15.2):angle===2?34:pier?18:14.8
   Object.assign(cam,{left:-w,right:w,top:w,bottom:-w,near:10,far:98})
   cam.updateProjectionMatrix()
   // Keep the light just above the horizon through civil twilight.
   sun.position.copy(key.position).normalize()
   sun.position.y=Math.max(.104,sun.position.y)
   sun.position.normalize().multiplyScalar(54).add(sun.target.position)
   shadow.bias=inside?-.000069:-.00018
   shadow.normalBias=(quality===0?.036:.019)*(inside?.42:1.)
   shadow.radius=[1.06,1.44,2.03][quality]
   shadow.needsUpdate=true
   lastPane=pane;last=t;lastSpin=spin;lastAngle=angle;lastHour=hour;lastQuality=quality
  }
  sun.color.copy(key.color)
  sun.intensity=(3.38+.73*dusk-2.36*night)*(1-.91*cloud)
  shadow.intensity=(.92-.39*night)*(1-.63*cloud)
  u.castOrigin.value=sun.target.position.z
  u.castPower.value=(.45+.09*dusk-.26*night)*(1-cloud)
  u.castSpread.value=1.55/size
 }
}

// The reflector already supplies moving mirror images. Filter the same sunlight
// depth atlas as the deck to modulate the diffuse light under the platform.
export const lakeShadow=`
#include <packing>
uniform sampler2D castMap;
uniform mat4 castMatrix;
uniform float castPower,castSpread,castOrigin;
float pierShade(vec3 wp,float ripple){
 if(castPower<.001)return 0.;
 vec3 p=(castMatrix*vec4(wp,1.)).xyz;
 vec2 d=abs(p.xy-.5);
 float edge=1.-smoothstep(.424,.498,max(d.x,d.y));
 p.xy+=castSpread*vec2(ripple*.89,ripple*1.68);
 if(edge<=.0||p.z>1.||p.z<=.0)return 0.;
 float penumbra=smoothstep(5.,18.,length(wp.xz-vec2(0.,castOrigin)));
 p.xy+=castSpread*penumbra*ripple*vec2(2.,6.);
 float total=0.;
 for(int i=0;i<5;i++){
  float a=2.4*float(i);
  vec2 offset=vec2(cos(a),sin(a))*castSpread*(.56+float(i)*.46)*(1.+2.*penumbra);
  total+=step(unpackRGBAToDepth(texture2D(castMap,p.xy+offset)),p.z-.00045);
 }
 return castPower*(1.-.78*penumbra)*edge*.2*total;
}
`

// Height-dependent extinction: low-lying haze catches more light than the ridges.
export function aerialLayer(material,index,env,common){
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,env)
  s.vertexShader='varying vec3 ridge;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    ridge=position;`)
  s.fragmentShader=common+`
   varying vec3 ridge;
   uniform float cloud,night,dusk,time,park;
   uniform vec3 rim,midC,sun;
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
   if(park>.5){
    vec3 dir=normalize(ridge-cameraPosition);
    float depth=`+((3-index)/3).toFixed(4)+`;
    float az=dir.x+dir.z*.39;
    float z=max(0.,ridge.y);
    float x=az*11.+depth*37.;
    float v=z*(.103-.072*depth);
    float ridged=fb(vec2(x-.5*v,v*.3)+.6*fb(vec2(3.*x,v)));
    float crag=fb(vec2(5.*x+v*1.7+ridged,v*.45));
    float light=pow(max(0.,dot(sun,dir)),6.)*(1.-night)*(1.-cloud);
    float vapor=fb(vec2(x+time*.014,v*3.4));
    float fog=exp(-max(0.,z-.6)*(1.-.74*depth)*.32)*(.43+.27*vapor);
    vec3 haze=mix(rim,midC,.29*(1.-dusk)+.14);
    haze=mix(haze,vec3(.98,.61,.47),light*dusk*.6);
    float spur=smoothstep(.27,.72,fb(vec2(x+1.38*v,1.1*v)+.54*ridged));
    vec3 slope=outgoingLight*(.46+.31*ridged+.22*crag+.47*spur);
    slope+=vec3(.54,.26,.18)*light*dusk*(.16+ridged*.44+.18*crag);
    slope+=vec3(.07,.078,.15)*(1.-depth)*(.56+.44*ridged)*(1.-night);
    outgoingLight=mix(slope,haze,clamp(.031+.08*depth+fog*(.65+.41*dusk)+cloud*.31,0.,.89));
   }
   #include <opaque_fragment>`)
 }
 material.customProgramCacheKey=()=> 'haze-'+index
}


// Work on the resolved canvas so lines keep the native MSAA coverage. The
// highlights are gathered and blurred at quarter resolution, entirely on GPU.
export function lens(renderer,env){
 const scene=new T.Scene(),camera=new T.Camera()
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),null)
 quad.frustumCulled=false;scene.add(quad)
 const rt=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const a=rt(),b=rt()
 const uniforms={image:{value:null},size:{value:new T.Vector2()},source:{value:null},axis:{value:new T.Vector2()},...env}
 const pass=body=>new T.ShaderMaterial({
  uniforms,depthWrite:false,depthTest:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 v;
  uniform sampler2D image,source;
  uniform vec2 size,axis;
  uniform float night,dusk,cloud;
  void main(){`+body+`}`
 })
 const extract=pass(`
  vec3 sum=vec3(0.);
  for(int i=0;i<4;i++)for(int j=0;j<4;j++){
   vec3 c=texture2D(image,v+vec2(float(i)-1.5,float(j)-1.5)*size).rgb;
   float l=dot(c,vec3(.41,.49,.1));
   sum+=c*c*smoothstep(.73-.16*night,.985,l);
  }
  gl_FragColor=vec4(sum*.0625,1.);
 `)
 const spread=pass(`
  vec3 sum=texture2D(source,v).rgb*.227027;
  for(int j=0;j<2;j++){
   vec2 u=axis*(float(j)*2.-1.);
   sum+=texture2D(source,v+u*1.384615).rgb*.316216;
   sum+=texture2D(source,v+u*3.230769).rgb*.070270;
  }
  gl_FragColor=vec4(sum,1.);
 `)
 const print=pass(`
  vec3 color=texture2D(image,v).rgb;
  vec3 blur=texture2D(source,v).rgb;
  vec3 bright=pow(blur,vec3(.76));
  vec3 warmth=mix(vec3(.97,.98,1.),vec3(1.,.73,.54),.56*dusk+.85*night);
  vec3 bloom=bright*warmth*(.16+.21*dusk+1.08*night)*(1.-.7*cloud);
  vec3 c=color+(1.-color)*bloom;
  vec2 r=v-.5;
  float light=dot(c,vec3(.27,.61,.12));
  c=mix(vec3(light),c,1.055);
  c+=vec3(.016,.007,.036)*(1.-light)*(1.-light);
  c*=1.-.196*pow(2.*dot(r,r),1.75);
  gl_FragColor=vec4(c,1.);
 `)
 function draw(mat,target){
  renderer.setRenderTarget(target);quad.material=mat;renderer.render(scene,camera)
 }
 let frame
 return (active)=>{
  if(!active){
   if(frame){
    frame.dispose();a.dispose();b.dispose();frame=null
    uniforms.image.value=uniforms.source.value=null
   }
   return
  }
  const {width:w,height:h}=renderer.domElement
  if(!frame||frame.image.width!==w||frame.image.height!==h){
   frame?.dispose()
   frame=new T.FramebufferTexture(w,h)
   uniforms.image.value=frame
   uniforms.size.value.set(1/w,1/h)
   a.setSize(Math.ceil(w/4),Math.ceil(h/4));b.setSize(a.width,a.height)
  }
  renderer.copyFramebufferToTexture(frame)
  draw(extract,a)
  const gap=Math.max(1,h/590)
  uniforms.source.value=a.texture;uniforms.axis.value.set(gap/a.width,0)
  draw(spread,b)
  uniforms.source.value=b.texture;uniforms.axis.value.set(0,gap/a.height)
  draw(spread,a)
  uniforms.source.value=a.texture
  draw(print,null)
 }
}
