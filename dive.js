import {caustics} from './ocean.js'

// The overhead window, scattering in open water and the illuminated reef use
// the same optical axis. The sun moves along the surface as the clock runs.
export const scattering=`
 vec3 lightAxis(){
  return normalize(vec3(-.33+.51*sun.x,.94+.26*sun.y,-1.16));
 }
 vec3 deepColor(){
  return mix(vec3(.001,.079,.159),vec3(.002,.052,.092),mode)*(1.-.74*night)*(1.-.5*cloud);
 }
 vec3 beams(vec3 dir,float dist){
  vec3 light=lightAxis();
  vec3 axis=normalize(vec3(-light.z,0.,light.x));
  float u=dot(dir,axis);
  float v=dot(dir,light);
  float theta=atan(u,dot(dir,cross(light,axis)));
  float t=time*.13;
  float phase=theta*7.3+.14*sin(t+theta*3.);
  float curtain=n(vec2(phase,t))*.56+n(vec2(phase*3.71,t*.57))*.3+n(vec2(phase*15.4,t*1.17))*.14;
  float shafts=pow(max(0.,curtain-.16),2.4)*1.35;
  float focus=smoothstep(-.43,.71,dir.y);
  float path=1.-exp(-max(0.,dist-.94)*.102);
  vec3 hue=mix(vec3(.23,.81,.98),vec3(.82,.6,.84),dusk*.54);
  return hue*(shafts+.038)*(.18+.82*smoothstep(.1,.93,v))*focus*path*(1.-.88*night)*(1.-.94*cloud);
 }
`

export const waterColumn=`
 vec3 d=normalize(p-cameraPosition);
 vec3 axis=lightAxis();
 float dim=(1.-.78*night)*(1.-.54*cloud);
 float altitude=smoothstep(-.23,.94,d.y);
 vec3 haze=deepColor();
 vec3 low=mix(vec3(.0,.213,.306),vec3(.002,.085,.174),mode);
 vec3 high=mix(vec3(.018,.647,.769),vec3(.0,.315,.446),mode);
 vec3 c=mix(haze,mix(low,high,altitude),smoothstep(-.26,.34,d.y))*dim;
 float spot=length(d-axis);
 float glow=exp(-2.92*spot);
 // The apparent underside of the waves, with moving glints near the light.
 vec2 uv=d.xz/(.21+max(.025,d.y));
 float t=time*.19;
 float rip=fb(uv*vec2(4.,13.)+vec2(t,-.44*t));
 float swell=fb(uv*vec2(1.6,5.)+rip*.59-t*.2);
 float lid=smoothstep(.27,.64,d.y+.183*(swell-.5));
 float filaments=caustic(uv*vec2(2.9,6.4)+rip*.48);
 float scatter=(.17+.55*glow)*(.74+.6*filaments)*(.56+.62*rip);
 vec3 milk=mix(vec3(.27,.91,1.),vec3(.88,.62,.71),.54*dusk);
 vec3 pool=high*(.43+.67*swell)+milk*scatter;
 float streak=fb(uv*vec2(6.,19.)+vec2(.43*t,.87*t)+.5*swell);
 float edge=smoothstep(.45,.68,streak+.17*rip+.093*filaments);
 vec3 rippled=mix(high*.47,milk*(.94+.43*glow),pow(edge,3.5));
 pool=mix(pool,rippled,.79*smoothstep(.33,.68,d.y));
 c=mix(c,pool*dim,lid);
 c+=milk*(.39*glow+.87*exp(-spot*9.))*(.32+.6*rip)*dim*(1.-cloud*.78);
 c+=beams(d,36.)*(1.-.14*mode);
 c=mix(c,haze,1.-smoothstep(-.35,-.07,d.y));
 gl_FragColor=vec4(c,1.);
`

export const sandBed=`
 float dist=length(p-cameraPosition);
 float focused=caustic(projected(p));
 float bank=fb(p.xz*.84);
 float ridge=sin(11.*p.x+6.*bank+2.8*sin(1.3*p.z)+p.z*1.76);
 float grit=hash(floor(p.xz*369.));
 float dune=.93+.1*ridge+.04*sin(ridge*2.76)+.11*(grit-.5);
 vec3 sand=mix(vec3(.104,.469,.427),vec3(.632,.917,.788),bank)*dune;
 float lit=(1.-.84*cloud)*(1.-.91*night)*(1.-.35*mode);
 float shade=shadowAt(p+vec3(0.,.015,0.));
 float hollow=smoothstep(.75,3.2,abs(p.x)+.4*bank);
 vec3 c=sand*(.74-.35*hollow)+vec3(.59,.978,.89)*focused*(.61+.38*bank)*(1.-cloud*.74);
 c*=mix(vec3(1.),vec3(.61,.82,1.),mode);
 c*=mix(vec3(1.),vec3(.29,.58,.68),shade);
 c*=lit*(.63+.41*bank)+vec3(.002,.027,.071);
 c*=mix(vec3(1.),vec3(.51,.81,.96),mode);
 c=mix(c,deepColor(),1.-exp(-.0053*dist*dist));
 gl_FragColor=vec4(c,1.-smoothstep(17.,31.,dist));
`

// Apply the moving pattern in world space, even on instanced or swaying meshes.
// Keep each material's own colour and animation hooks.
export function refractLight(material,uniforms,id){
 const original=material.onBeforeCompile
 material.onBeforeCompile=function(s,r){
  original.call(this,s,r)
  for(const key of ['time','sun','lattice','night','mode','cloud'])s.uniforms[key]=uniforms[key]
  s.vertexShader='varying vec3 reefPoint;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   reefPoint=cameraPosition+mvPosition.xyz*mat3(viewMatrix);`)
  s.fragmentShader=`varying vec3 reefPoint;
   uniform float time,night,mode,cloud;
   uniform vec3 sun;
  `+caustics+s.fragmentShader.replace('#include <opaque_fragment>',`
   float distanceInWater=length(cameraPosition-reefPoint);
   float causticLight=caustic(projected(reefPoint));
   float shaft=.69+.29*sin(reefPoint.x*1.75-reefPoint.y*.63+time*.25);
   float sunStrength=(1.-.89*cloud)*(1.-.9*night)*(1.-.52*mode);
   float upward=`+(material.isMeshBasicMaterial?'0.48':'max(0.,(normal*mat3(viewMatrix)).y)')+`;
   float highlight=causticLight*(.14+.86*upward)*(.51+.62*shaft);
   outgoingLight*=vec3(.67,.91,1.)+sunStrength*vec3(.28,.23,.19)*shaft;
   outgoingLight+=vec3(.37,.88,1.)*(.28+diffuseColor.rgb)*min(1.35,highlight)*sunStrength;
   outgoingLight.r*=exp(-.044*max(0.,distanceInWater-4.));
   outgoingLight+=vec3(.011,.056,.082)*mode*upward*(1.-night*.72);
   #include <opaque_fragment>`)
 }
 material.customProgramCacheKey=()=> 'submerged-'+id
}
