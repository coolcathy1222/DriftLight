import * as T from 'three'
import {random,lathe} from './detail.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// Camp equipment uses the same instancing batches as the original tent and logs.
export function campsite({b,tb,V,ground,ring,flat,flames,batch,paint}){
 const {PI:pi,sin,cos}=Math
 const rnd=random(821)
 const brass=0xce8e44,bronze=0x93562d,cream=0xffe7aa,navy=0x244257,leather=0x663328
 const metal=new T.MeshPhongMaterial({specular:0xdeb489,shininess:52})
 const padded=new RoundedBoxGeometry(1,1,1,2,.14)
 const q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
 // A brass-edged refractor with an offset finder on a wooden tripod.
 const pivot=V(3.29,1.39,-1.21)
 const axis=V(-.73,.54,-.67).normalize(),side=V(-axis.z,0,axis.x).normalize()
 const top=side.clone().cross(axis).normalize()
 const at=(u,r=0,h=0)=>pivot.clone().addScaledVector(axis,u).addScaledVector(side,r).addScaledVector(top,h).toArray()
 for(let i=0;i<3;i++){
  const a=i*2*pi/3+.34
  const leg=t=>[pivot.x+t*.64*sin(a),1.31-1.35*t,pivot.z+t*.64*cos(a)]
  b.line(leather,leg(.04),leg(.97),.047)
  b.line(brass,leg(.36),leg(.41),.06,metal)
  b.line(bronze,leg(.86),leg(1.03),.049)
  b.line(brass,leg(.65),[pivot.x,.46,pivot.z],.019)
 }
 b.line(brass,[pivot.x,1.22,pivot.z],pivot.toArray(),.11,metal)
 b.line(navy,at(-.55),at(.82),.135,metal)
 for(const [u,v,r] of [[-.7,-.52,.079],[-.78,-.7,.059],[-.52,-.43,.142],[-.16,.055,.152],[.59,.64,.147],[.74,.9,.161]]){
  b.line(brass,at(u),at(v),r,metal)
 }
 b.line(0x325f82,at(.90),at(.909),.135,metal)
 b.line(cream,at(-.53,0,.216),at(-.08,0,.216),.044,metal)
 for(let u of [-.38,-.17])b.line(brass,at(u,0,.1),at(u,0,.24),.023)
 for(let s of [-1,1])b.line(brass,at(-.05,.18*s),at(-.05,.22*s),.062,metal)

 // Enamel mug and bound notebook on the folded throw.
 const rim=new T.TorusGeometry(1,.053,6,24)
 const cup=lathe([[0,0],[.091,0],[.102,.02],[.113,.205],[.099,.205],[.088,.021],[0,.021]])
 const coffee=new T.CircleGeometry(.095,24)
 b.add(padded,0x21565b,2.41,.713,-.12,.38,.063,.296,q(0,.37))
 b.add(padded,cream,2.41,.721,-.12,.37,.029,.302,q(0,.37))
 b.add(cup,0xe6dfb2,2.41,.751,-.12,1,1,1,null,metal)
 b.add(rim,navy,2.41,.957,-.12,.112,.112,.112,flat)
 b.add(coffee,0x451e19,2.41,.937,-.12,1,1,1,q(-pi/2))
 b.add(ring,cream,2.528,.86,-.12,.071,.078,.165,null,metal)
 // Woven alpine motif on the blanket, dark rolled doorway and brass toggles.
 const weave=paint(512,256,(c,w,h)=>{
  c.fillStyle='#8e3d3a';c.fillRect(0,0,w,h)
  for(let y of [12,41,76,94,128,162,180,215,244]){
   c.fillStyle=y%2?'#e99752':'#204956'
   c.fillRect(0,y-7,w,14);c.fillStyle='#ffedb4';c.fillRect(0,y-1,w,3)
   if(y===128||y%2)for(let x=0;x<w;x+=32){
    c.beginPath();c.moveTo(x-13,y);c.lineTo(x,y+15);c.lineTo(x+13,y);c.lineTo(x,y-15);c.fill()
    c.fillStyle='#b66a43';c.fillRect(x-3,y-4,6,8);c.fillStyle='#ffedb4'
   }
  }
  c.fillStyle='#120f3722'
  for(let i=0;i<w;i+=3)c.fillRect(i,0,1,h)
 })
 tb.add(new T.PlaneGeometry(2.43,1.37),0xffffff,0,.148,.965,1,1,1,q(-pi/2),new T.MeshLambertMaterial({map:weave}))
 for(let i=-23;i<24;i++)tb.line(cream,[i*.051,.145,1.643],[i*.051+.01,.108,1.727],.009)
 for(let s of [-1,1]){
  const edge=(u,x=0,z=0)=>[s*(1.27*u+x),2.16-u*2.1,1.574+z]
  tb.line(leather,edge(.02,.042,.024),edge(.995,.042,.024),.043)
  tb.line(cream,edge(.01,-.049,-.051),edge(.98,-.049,-.051),.013)
  for(let j=1;j<=8;j++){
   const u=.098*j+.106
   tb.line(bronze,edge(u,.03,.01),edge(u+.018,.03,.01),.074)
   tb.orb(cream,...edge(u+.01,.034,.092),.021,.022,.018,metal)
  }
  for(let j=0;j<3;j++){
   const u=.43+j*.045
   tb.line(leather,edge(u,.0),edge(u+.018,.0),.079)
  }
  for(let u of [.441,.527]){
   tb.orb(brass,...edge(u,-.018,-.082),.024,.024,.016,metal)
  }
  for(let i=0;i<9;i++){
   const u=.06+i*.103
   tb.line(cream,edge(u,.13,-.02),edge(u+.048,.15,-.02),.009)
  }
 }
 // Tinder, gravel and embers break the grass/dirt boundary.
 const grit=new T.IcosahedronGeometry(1)
 for(let i=0;i<328;i++){
  const a=rnd()*pi*2,r=.83+3.73*rnd(),x=.06+cos(a)*r,z=1.24+sin(a)*r
  if(x<-.47&&z<1.59||Math.abs(x)<.68&&z>1.9&&rnd()>.23)continue
  const w=.015+rnd()**3*.085
  b.add(grit,[0xb78461,0x85675c,0x745356,0xbaa07a][i%4],x,ground(x,z)+.002,z,w,w*.41,w*.71,q(0,a))
 }
 for(let i=0;i<22;i++){
  const x=-1.32+.17*rnd(),z=2.3+.32*rnd(),a=2.1*rnd()-1
  b.line(i%2?leather:bronze,[x-.31,.016+i*.005,z-a*.22],[x+.23,.034+i*.005,z+a*.19],.012+rnd()*.012)
 }
 const bed=batch(flames),coal=new T.MeshBasicMaterial()
 for(let i=0;i<96;i++){
  const a=2.399*i,r=.51*Math.sqrt(i/96),x=r*cos(a),z=r*sin(a),w=.026+rnd()*.068
  bed.add(grit,i%4?0xff601b:0xffb846,x,.075+rnd()*.06,z,w,.044,w*.73,q(0,i),coal)
 }
 bed.done()
 return pulse=>coal.color.setScalar(.89*pulse)
}
