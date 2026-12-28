import * as T from 'three'

// Only the camp is close enough for a shadow map. Distant scenery shades itself.
export function alpineLighting({renderer,scene,lamps,light,env,camp,tent,ground,meadow,pine}){
 const [sky,key,fill]=lamps
 const direct=key.shadow,fire=light.shadow
 const maxSize=renderer.capabilities.maxTextureSize
 scene.add(key.target)
 key.target.position.set(-.45,.76,.22)
 key.castShadow=true
 for(const root of [camp,tent])root.traverse(o=>{
  if(!o.isMesh||o.material.transparent||o.material.isMeshBasicMaterial&&o.material!==pine)return
  // Exclude individual petals. Crossed spruce cards use their alpha mask.
  o.castShadow=!o.geometry.getAttribute('color')
  o.receiveShadow=true
 })
 ground.receiveShadow=meadow.receiveShadow=true
 const cam=direct.camera
 Object.assign(cam,{left:-8.6,right:8.6,top:8.6,bottom:-8.6,near:1,far:55})
 cam.updateProjectionMatrix()
 direct.autoUpdate=fire.autoUpdate=false
 direct.bias=-.00013
 fire.camera.near=.085
 fire.camera.far=light.distance
 fire.camera.updateProjectionMatrix()
 fire.bias=-.0017
 fire.normalBias=.009
 // The fire flickers in intensity. Its position and the surrounding rocks
 // are stationary, so all six faces of the point shadow can stay cached.
 function free(map){
  if(map.map){map.map.dispose();map.map=null}
 }
 function resize(map,size){
  if(map.mapSize.x!==size){
   free(map)
   map.mapSize.set(size,size)
  }
  if(!map.map)map.needsUpdate=true
 }
 function release(){free(direct);free(fire)}
 const moon=new T.Vector3(-.295,.39,-.9).normalize()
 const direction=new T.Vector3(),last=new T.Vector3()
 const tint=new T.Color()
 const mix=(c,a,b,k)=>c.setHex(a).lerp(tint.setHex(b),k)
 scene.fog=new T.FogExp2()
 function update(quality,burning){
  const night=env.night.value,cloud=env.cloud.value,dusk=env.dusk.value
  const golden=dusk*(1-cloud)
  renderer.shadowMap.enabled=true
  resize(direct,Math.min(maxSize,[768,1536,2048][quality]))
  light.castShadow=burning&&quality>0
  if(light.castShadow){
   resize(fire,Math.min(Math.floor(maxSize/4),quality===1?384:512))
   fire.radius=quality===1?3.7:4.9
   fire.intensity=.57
  }else free(fire)
  direction.copy(env.sun.value).lerp(moon,night)
  direction.y=Math.max(.105,direction.y)
  direction.normalize()
  if(!direct.map||direction.distanceToSquared(last)>.00000033){
   key.position.copy(direction).multiplyScalar(24).add(key.target.position)
   last.copy(direction)
   direct.needsUpdate=true
  }
  direct.normalBias=quality===0?.024:.010
  direct.radius=[1.1,1.56,2.12][quality]
  direct.intensity=(.91-.18*night)*(1-.62*cloud)
  mix(key.color,0xfff8e9,0xffac68,golden).lerp(tint.setHex(0xaacbff),night)
  key.intensity=(3.67+.53*golden-2.51*night)*(1-.92*cloud)
  mix(sky.color,0xc4e3ff,0xf1d9ff,golden).lerp(tint.setHex(0x7a94e0),night)
  mix(sky.groundColor,0xcc9e91,0x514474,night)
  sky.intensity=1.04+.46*cloud-.51*night
  mix(fill.color,0xffede0,0xffb486,golden).lerp(tint.setHex(0xa5b5ff),night)
  fill.intensity=(.65+.19*golden-.43*night)*(1-.47*cloud)
  scene.fog.color.copy(env.midC.value).lerp(env.rim.value,.4).lerp(tint.setHex(0x384274),night*.79)
  scene.fog.density=.009+.004*golden+.028*cloud
 }
 return {update,release}
}

// Angular coordinates keep the strata and snow line consistent across scales.
// Higher, distant ridges scatter more skylight than the nearer forested feet.
export const rockFace=`
 vec2 h=normalize(pos.xz);
 float alt=pos.y/length(pos.xz);
 float distanceToEye=length(pos-cameraPosition);
 float depth=smoothstep(22.,301.,distanceToEye);
 float a=atan(h.x,-h.y);
 float k=alt*45.;
 vec2 p=vec2(61.*a,k);
 float grain=fb(p*.7);
 p.x+=2.4*grain+.72*k+sin(a*44.+k*.67)+.39*fb(4.*p);
 float fold=fb(p*vec2(.69,.36));
 float crags=fb(p*vec2(3.5,1.3)+fold);
 float ribs=1.-abs(2.*fold-1.);
 vec3 N=normalize(cross(dFdx(pos),dFdy(pos)));
 vec3 L=normalize(mix(sun,vec3(-.295,.39,-.9),night));
 float side=dot(h,vec2(L.z,-L.x));
 float slope=smoothstep(-.48,.84,dot(N,L)*.46+side*.26+1.48*(fold-.47)+.52*(crags-.46)+.25*sin(a*125.+k));
 float direct=(1.-cloud*.82)*slope;
 float golden=dusk*(1.-night);
 float az=max(0.,dot(L,normalize(pos-cameraPosition)));
 float scatter=pow(az,8.)*(1.-cloud);
 float drift=fb(vec2(a*66.+time*.008,alt*12.));
 float treeLine=smoothstep(-.036,.069,alt+.08*(grain-.48));
 vec3 pine=mix(vec3(.016,.046,.064),vec3(.065,.14,.172),direct);
 vec3 stone=mix(vec3(.055,.084,.184),vec3(.253,.316,.48),direct);
 stone=mix(stone,vec3(.105,.071,.199)+vec3(.48,.246,.13)*direct,golden);
 vec3 rock=mix(pine,stone,treeLine)*(.61+.32*ribs+.29*crags);
 float snowLine=alt+.094*(ribs-.54)+.084*(crags-.51)+.05*(grain-.49)+.079*frost;
 float snow=smoothstep(.092,.137,snowLine+.022*(abs(N.y)-.5));
 vec3 snowSun=mix(vec3(1.13,1.13,1.19),vec3(1.42,.74,.38),golden);
 vec3 snowShade=mix(vec3(.32,.48,.76),vec3(.32,.24,.53),golden);
 vec3 cap=mix(snowShade,snowSun,direct)*(.7+.41*crags);
 vec3 c=mix(rock,cap,snow);
 c=mix(c,c*vec3(.056,.097,.24),night);
 vec3 air=mix(midC,rim,.37);
 air=mix(air,vec3(.926,.45,.36),golden*(.27+.64*scatter));
 air=mix(air,vec3(.083,.093,.221),night*.63);
 float haze=1.-exp(-distanceToEye*(.0021+.0056*cloud+.0012*golden));
 float vapor=exp(-max(0.,pos.y+6.+(drift-.5)*4.)*(.183-.121*depth));
 vec3 low=mix(vec3(.57,.73,.98),vec3(1.04,.622,.47),golden);
 low=mix(low,vec3(.056,.074,.176),night);
 vec3 tint=mix(air,low,.76*vapor);
 c=mix(c,tint,min(.94,.018+.78*haze+vapor*(.39+.17*drift)+.105*cloud));
 c+=vec3(.56,.22,.104)*golden*scatter*(.13+.14*vapor);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
`

// Model the cloud deck as a rolling surface; shading comes from both its
// geometry and smaller moving lobes lit from the side nearest the sun.
export const cloudDeck=`
 float billow(vec2 p){
  float f=fb(p*.91);
  float m=fb(vec2(p.x,p.y*1.4)*2.08+1.48*f);
  return .67*f+.33*m;
 }
 void main(){
  vec2 p=(pos.xz+vec2(.49,.28)*time)*.073;
  float body=billow(p);
  float cap=fb(p*8.+body*3.);
  float fleck=fb(p*19.+cap);
  vec3 L=normalize(mix(sun,vec3(-.295,.39,-.9),night));
  float shoulder=billow(p+L.xz*.13);
  float crest=body+.106*cap+.045*fleck;
  float shade=smoothstep(.34,.86,crest);
  vec3 normal=normalize(cross(dFdx(pos),dFdy(pos)));
  float facing=clamp(.47+2.67*(body-shoulder)+.14*dot(L,normal)+.42*(cap-.5),0.,1.);
  float beam=pow(max(0.,dot(normalize(pos-cameraPosition),L)),6.);
  vec3 base=mix(vec3(.23,.4,.77),vec3(.26,.154,.426),dusk);
  vec3 middle=mix(vec3(.72,.84,1.),vec3(.91,.463,.502),dusk);
  vec3 pearl=mix(vec3(1.08,1.07,1.04),vec3(1.21,.82,.578),dusk);
  vec3 c=mix(base,middle,.19+.67*shade+.12*cap);
  c=mix(c,pearl,smoothstep(.28,.91,.65*shade+.65*facing-.094));
  c+=vec3(.55,.33,.12)*dusk*beam*(.46+.72*facing);
  c*=.78+.22*facing+.093*fleck;
  c=mix(c,c*vec3(.051,.091,.224),night);
  float haze=smoothstep(24.,190.,length(pos-cameraPosition));
  c=mix(c,mix(midC,rim,.56),.032+.48*cloud+.49*haze);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }
`
