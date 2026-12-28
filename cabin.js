import {lakeside} from './lakeside.js'
import {timber, bouquet, lathe, random} from './detail.js'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as T from 'three'

// The front of the house faces local -Z, toward the wheel. Heights start at floor level.
export function createCabin({scene,group,batch,paint,V,solid,shineMap,dropsGlass,common,env,forestMat,pinePlane}){
 const root=group(scene,0,1.46,42)
 // The wheel sits at the origin in the XY plane, facing the lodge across the lake.
 root.updateMatrixWorld()
 const world=(x,y,z)=>V(x,y,z).applyMatrix4(root.matrixWorld)
 const inverse=root.matrixWorld.clone().invert(),local=V()
 const {PI:pi,cos,sin}=Math
 let seed=345
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const oak=0xa96340,honey=0xd99857,walnut=0x57312e,beam=0x754033,brass=0xd59950,
  berry=0xac4842,ivory=0xffe3b4,green=0x448077,coal=0x322635
 const plank=timber(paint)
 const wood=new T.MeshPhongMaterial({map:plank,shininess:9,specular:0x160a08})
 const interior=new T.MeshPhongMaterial({shininess:12,specular:0x141017})
 const lamps=new T.MeshBasicMaterial()
 const b=batch(root),block=new T.BoxGeometry(),pot=new T.CylinderGeometry(1,.8,1,24)
 const box=(c,x,y,z,w,h,d,m=wood)=>b.box(c,x,y,z,w,h,d,m)
 const line=(c,a,e,r,m=interior)=>b.line(c,a,e,r,m)
 const orb=(c,x,y,z,r,h=r,d=r,m=interior)=>b.orb(c,x,y,z,r,h,d,m)
 function tilt(c,x,y,z,w,h,d,rx,ry,rz,m=wood){
  b.add(block,c,x,y,z,w,h,d,new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),m)
 }
 function mesh(g,geo,mat,x,y,z){
  const o=new T.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);return o
 }
 function light(x,y,z,color,power,range){
  const l=new T.PointLight(color,power,range,1.65);l.position.set(x,y,z);root.add(l);return l
 }
 // Two local sources. The pendant casts a shadow from the books and ceramics;
 // the brass lantern adds a small, warmer pool near the right edge of the table.
 const pendant=new T.SpotLight(0xffd091,5,7.7,1.075,.62,1.58)
 pendant.position.set(1.54,3.06,1.74);pendant.target.position.set(.04,.59,1.51)
 pendant.shadow.mapSize.set(768,768);pendant.shadow.autoUpdate=false
 pendant.shadow.bias=-.00031;pendant.shadow.normalBias=.006;pendant.shadow.radius=1.34
 pendant.shadow.camera.near=.19
 root.add(pendant,pendant.target)
 const desk=light(1.11,1.02,.88,0xff9d4a,.39,1.54)
 const room=light(-.29,2.77,2.86,0xffb159,6,6.9),fire=light(-2.98,.79,2.51,0xff781f,6,5.4)
 const halo=new T.SpriteMaterial({map:shineMap,blending:T.AdditiveBlending,depthWrite:false,color:0xffab45})
 function glow(x,y,z,w,m=halo){
  const o=new T.Sprite(m);o.position.set(x,y,z);o.scale.set(w,w,1);root.add(o);return o
 }
 const {sprig,bloom}=bouquet(b)
 const gold=new T.MeshPhongMaterial({specular:0xfdd698,shininess:53})
 const enamel=new T.MeshPhongMaterial({specular:0xffe8da,shininess:31})
 const ring=new T.TorusGeometry(1,.051,6,32),flat=new T.Quaternion().setFromAxisAngle(V(1,0,0),pi/2)
 const band=(c,x,y,z,r)=>b.add(ring,c,x,y,z,r,r,r,flat,gold)
 const cap=lathe([[.02,0],[.93,.02],[.98,.13],[.84,.2],[.42,.39],[.32,.6],[.08,.62],[0,.62]],16)
 const globe=lathe([[0,-.81],[.51,-.81],[.685,-.54],[.63,.54],[.46,.82],[0,.82]],16)
 function lantern(x,y,z,r){
  const scaled=(geo,c,dy,s,m)=>b.add(geo,c,x,y+dy*r,z,r,s*r,r,null,m)
  scaled(cap,0x563039,.79,1,interior)
  scaled(cap,walnut,-1.11,.55,interior)
  scaled(globe,0xffefa3,0,1,lamps)
  band(brass,x,y-.99*r,z,.95*r);band(brass,x,y+.91*r,z,.963*r)
  band(brass,x,y-.8*r,z,.71*r)
  for(let j=0;j<6;j++){
   const a=j*pi/3+.22,pt=u=>[x+r*.75*cos(a),y+u*r,z+r*.75*sin(a)]
   line(0x62342c,pt(-.89),pt(.88),.044*r,gold)
  }
  orb(brass,x,y+1.46*r,z,.148*r)
  b.add(ring,brass,x,y+1.71*r,z,.27*r,.27*r,.78*r,null,gold)
  glow(x,y,z,7*r)
 }
 const vase=lathe([[0,0],[.72,0],[.88,.17],[.953,.76],[1.06,.86],[1.04,1.11],[0,1.12]])
 function plant(x,y,z,r,flowers=false){
  b.add(vase,flowers?0xffe2ae:0xbe6a49,x,y,z,r,r,r,null,enamel)
  for(let u of [.26,.88,1.11])band(0xcb7d47,x,y+r*u,z,r*(u<.5?.89:1.02))
  line(0x46272a,[x,y+1.1*r,z],[x,y+1.15*r,z],.96*r)
  for(let i=0;i<21;i++){
   const a=i*2.4,l=(.36+rand())*r,px=x+cos(a)*l,pz=z+sin(a)*l,py=y+r*(2.3+rand()*1.15)-l*.54
   line(0x59783f,[x,y+1.09*r,z],[px,py,pz],r*.026)
   for(let k=0;k<2;k++)sprig([0x477e42,0x92ab54,0x366953][(i+k)%3],x+(px-x)*.77,py-r*(.53+k*.36),z+(pz-z)*.77,.46*r,1.29*r,a+k*2,.71+.56*k)
   if(flowers&&i%2)bloom([0xff99a1,0xffda7f,0xffefe0][i%3],px,py+.16*r,pz,.52*r,a,.73,8)
  }
 }
 line(walnut,[1.54,3.32,1.74],[1.54,7.44,1.74],.025)
 lantern(1.54,3.28,1.74,.177)
 // Raised structure, open front porch, shingled gable and skylight.
 box(walnut,0,-.22,1.62,9.63,.36,9.15)
 for(let i=0;i<34;i++)box([oak,0xbc7351,0xc47b53][i%3],0,-.055,-2.8+i*.27,9.55,.105,.264)
 for(let side of [-1,1]){
  for(let z of [-2.66,0,3,5.9])box(beam,4.46*side,-.78,z,.26,1.7,.29)
  for(let i=0;i<14;i++)tilt(i%2?0xb46d49:0xbf7852,side*4.5,.154+i*.307,3,6.2,.301,.22,0,pi/2,0)
  for(let z of [-2.73,0,3,6])box(beam,side*4.36,2.12,z,.24,4.35,.25)
  tilt(0x433842,side*2.49,5.78,1.68,6.13,.24,9.96,0,0,-side*.608,solid)
  for(let i=0;i<16;i++)tilt(0x514456,side*2.49,5.88,-3.01+i*.622,6.12,.11,.6,0,0,-side*.608,solid)
  for(let z of [-3.35,-.2,3,6.58])tilt(beam,side*2.49,5.72,z,6.26,.33,.3,0,0,-side*.608)
  for(let z of [-3.51,-.32])tilt(honey,side*2.49,5.78,z,6.24,.11,.045,0,0,-side*.608)
 }
 for(let i=0;i<24;i++){
  const y=.154+i*.307,w=Math.min(9,2*(7.44-y)/.7)
  box(oak,0,y,6.05,w,.303,.25)
  if(i<2||i>11)box(0xc87d51,0,y,0,w,.303,.25)
  else for(let side of [-1,1])box(oak,4.07*side,y,0,.86,.303,.25)
 }
 for(let z of [-2.73,0,3,5.89])box(beam,0,4.14,z,9.36,.26,.26)
 for(let x of [-3.66,-1.45,2.25,3.66])box(beam,x,2.03,0,.15,4.07,.34)
 for(let y of [.64,3.66])box(honey,0,y,0,7.42,.126,.46)
 for(let i=0;i<2;i++){
  const disk=new T.CylinderGeometry(i?.85:.98,i?.85:.98,.4,40)
  const o=mesh(root,disk,i?lamps:wood,0,5.38,-.04-i*.05);o.rotation.x=pi/2
 }
 box(beam,0,5.38,-.31,.083,1.8,.12);box(beam,0,5.38,-.31,1.8,.083,.12)
 // Glazed sash moves sideways along its rail.
 const pane=group(root)
 const glass=dropsGlass.material.clone()
 glass.side=T.DoubleSide;glass.fragmentShader=glass.fragmentShader.replace('86.,14.','39.,29.')
 for(let [g,x,w] of [[root,-2.55,2.21],[pane,.4,3.7],[root,2.96,1.41]])
  mesh(g,new T.PlaneGeometry(w,3),glass,x,2.15,g===pane?.126:0)
 const rail=batch(pane)
 for(let x of [-1.39,2.19])rail.box(honey,x,2.15,.16,.07,2.97,.075,wood)
 rail.box(brass,-1.31,1.31,.234,.046,.245,.08,interior);rail.done()
 // Continuous scalloped folds drawn toward a pair of woven ties.
 const drape=new T.MeshPhongMaterial({side:T.DoubleSide,map:paint(256,512,(c,w,h)=>{
  c.fillStyle='#ad494a';c.fillRect(0,0,w,h)
  for(let x=0;x<w;x+=4){
   c.fillStyle=x%16?'#81283242':'#ffb56c41';c.fillRect(x,0,1.6,h)
  }
  for(let y of [11,18,478,488]){c.fillStyle='#fbc373';c.fillRect(0,y,w,3)}
  c.fillStyle='#d69647';c.fillRect(0,321,w,19)
  for(let y of [323,336]){c.fillStyle='#ffe398';c.fillRect(0,y,w,2)}
 })})
 for(let side of [-1,1]){
  const cloth=new T.PlaneGeometry(1,1,72,24),pos=cloth.attributes.position
  for(let i=0;i<pos.count;i++){
   let u=pos.getX(i)+.5,t=.5-pos.getY(i),tie=Math.exp(-((t-.645)**2)*32)
   const fold=cos(u*pi*12)
   pos.setXYZ(i,side*(3.71-u*(1.16-.69*tie)),3.89-t*(3.68+.044*fold),.36+.106*fold*(1-.67*tie)+.12*sin(t*pi*2))
  }
  cloth.computeVertexNormals();mesh(root,cloth,drape,0,0,0)
 }
 // Draped strings, balcony and dock.
 function garland(x1,x2,y,z,count){
  let prev
  for(let i=0;i<=count;i++){
   const u=i/count,x=x1+u*(x2-x1),py=y-.49*sin(pi*u),p=[x,py,z]
   if(prev)line(coal,prev,p,.011)
   line(brass,p,[x,py-.094,z],.019);orb(0xffdb71,x,py-.125,z,.05,.066,.05,lamps)
   if(i%2)glow(x,py-.125,z,.49)
   prev=p
  }
 }
 garland(-4.35,0,4.24,-2.92,10);garland(0,4.35,4.24,-2.92,10)
 garland(-3.6,3.6,3.74,.4,19)
 for(let s of [-1,1]){
  for(let i=0;i<9;i++)box(oak,s*4.4,.44,-.34*i,.072,.87,.08)
  box(beam,s*4.4,.91,-1.38,.18,.14,2.96)
  const a=s<0?-4.35:3.48,e=s<0?1.52:4.35
  box(beam,(a+e)/2,.93,-2.76,e-a,.12,.19)
  for(let x=a;x<e;x+=.33)box(oak,x,.44,-2.76,.077,.89,.075)
  const x=s<0?e:a
  box(beam,x,.53,-2.76,.16,1.1,.16);lantern(x,1.27,-2.76,.16)
 }
 for(let i=0;i<55;i++)box(i%2?oak:0xbc7351,2.5,-.19,-3.08-i*.267,2.36,.15,.26,wood)
 for(let x of [1.43,3.57]){
  box(walnut,x,-.33,-10,.15,.29,14.67,solid)
  let prev
  for(let i=0;i<5;i++){
   const z=-4.8-i*3.08
   line(beam,[x,-1.7,z],[x,.54,z],.108,solid)
   line(honey,[x,.44,z],[x,.55,z],.127,solid)
   for(let k=0;k<4;k++)band(k===0?brass:0xe8b47a,x,.302+k*.029,z,.114)
   if(i%2===0)lantern(x,.728,z,.15)
   if(i)for(let j=1;j<=12;j++){
    const p=[x,.38-.27*sin(j*pi/12),z+3.08*(1-j/12)]
    line(0xd5ab78,prev,p,.025,solid);prev=p
   }
   prev=[x,.38,z]
  }
 }
 // Sofa, woven rug, reading table, stacked books and tea.
 for(let x of [-1.86,1.89])for(let z of [3.91,4.73])box(walnut,x,.18,z,.1,.39,.1)
 box(green,0,.36,4.34,4.1,.42,1.12,interior)
 box(0x35605e,0,.91,4.85,4.16,1.16,.24,interior)
 for(let s of [-1,1]){
  orb(0x5f9489,s*.94,.56,4.26,1.12,.18,.56)
  box(green,s*1.98,.68,4.32,.25,.66,1.16,interior)
  tilt(s<0?berry:honey,s*1.48,1.02,4.46,.78,.79,.22,-.23,0,s*.22,interior)
 }
 const rug=paint(512,512,(c,w,h)=>{
  c.fillStyle='#ac4843';c.fillRect(0,0,w,h)
  for(let i=1;i<8;i++){
   c.strokeStyle=i%3?'#f9cf88':'#283951';c.lineWidth=i%3?2:7;c.strokeRect(i*6,i*6,w-i*12,h-i*12)
  }
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){
   c.fillStyle=(i+j)%2?'#e99861':'#ffda95';c.save();c.translate(76+i*60,76+j*60);c.rotate(.785);c.fillRect(-14,-14,28,28);c.fillStyle='#762e38';c.fillRect(-8,-8,16,16);c.restore()
  }
 })
 mesh(root,new T.PlaneGeometry(3.6,3.6),new T.MeshPhongMaterial({map:rug}),-1,.009,1.98).rotation.x=-pi/2
 box(oak,.25,.674,.99,2.43,.124,.89)
 for(let x of [-.82,1.33])for(let z of [.67,1.29])box(beam,x,.33,z,.11,.67,.11)
 const clothbound=new T.MeshPhongMaterial({map:paint(512,384,(c,w,h)=>{
  c.fillStyle='#fffaee';c.fillRect(0,0,w,h)
  const rnd=random(19)
  for(let y=0;y<h;y+=3){
   c.fillStyle='rgba(87,58,51,'+rnd()*.36+')';c.fillRect(0,y,w,1.5)
  }
  c.strokeStyle='#ffb14d';c.lineWidth=5
  for(let d of [14,28])c.strokeRect(d,d,w-2*d,h-2*d)
  c.beginPath();c.arc(256,192,90,0,2*pi);c.stroke()
  for(let i=0;i<12;i++){
   const a=i*pi/6
   c.beginPath();c.ellipse(256+cos(a)*44,192+sin(a)*44,35,11,a,0,2*pi);c.stroke()
  }
 })})
 const pages=new T.MeshPhongMaterial({map:paint(128,128,(c,w,h)=>{
  for(let j=0;j<h;j++){
   c.fillStyle=j%4?'#fff6df':'#bb937a';c.fillRect(0,j,w,1)
  }
 })})
 let lastBook=0
 function books(x,y,z,n){
  for(let i=0;i<n;i++){
   const a=rand()*.41-.205,col=[green,berry,0x384772,honey][i%4],Y=y+.035+i*.079
   lastBook=a
   const piece=(c,dx,dy,dz,w,h,d,mat)=>tilt(c,x+cos(a)*dx+sin(a)*dz,Y+dy,z+cos(a)*dz-sin(a)*dx,w,h,d,0,a,0,mat)
   for(let j of [-1,1])piece(col,0,j*.031,0,.39,.011,.27,clothbound)
   piece(ivory,0,0,0,.376,.055,.255,pages)
   piece(col,-.188,0,0,.016,.066,.267,interior)
   piece(i%2?green:berry,.102,-.015,.132,.024,.003,.081,interior)
  }
 }
 books(-.29,.74,.92,3);plant(-.73,.74,.72,.136,true)
 lantern(1.18,.906,.86,.15)
 const cupX=.48,cupZ=.827
 const celadon=0x89cfc1
 b.add(lathe([[0,0],[.107,0],[.166,.018],[.17,.025],[.164,.031],[.109,.017],[0,.017]]),ivory,cupX,.738,cupZ,1,1,1,null,enamel)
 band(brass,cupX,.766,cupZ,.162)
 b.add(lathe([[0,0],[.075,0],[.079,.016],[.072,.024],[.094,.056],[.11,.132],[.109,.198],[.117,.214],[.114,.221],[.105,.221],[.099,.202],[.089,.06],[0,.043]],48),celadon,cupX,.755,cupZ,1,1,1,null,enamel)
 band(brass,cupX,.975,cupZ,.113);band(brass,cupX,.772,cupZ,.076)
 const tea=paint(256,256,(c,w,h)=>{
  const g=c.createRadialGradient(128,112,0,128,128,128)
  g.addColorStop(0,'#612a14');g.addColorStop(.83,'#8d4c27');g.addColorStop(1,'#e99951')
  c.fillStyle=g;c.fillRect(0,0,w,h)
  c.strokeStyle='#ffda92';c.lineWidth=4;c.beginPath();c.arc(128,128,107,3.55,4.81);c.stroke()
 })
 mesh(root,new T.CircleGeometry(.1,48),new T.MeshPhongMaterial({map:tea}),cupX,.954,cupZ).rotation.x=-pi/2
 mesh(root,new T.TorusGeometry(.064,.013,10,32),new T.MeshPhongMaterial({color:celadon}),cupX+.113,.878,cupZ)
 const shadow=new T.MeshBasicMaterial({map:shineMap,transparent:true,opacity:1,color:0x2d0b12,depthWrite:false})
 function shade(x,y,z,w,d){
  mesh(root,new T.PlaneGeometry(w,d),shadow,x,y,z).rotation.x=-pi/2
 }
 shade(cupX,.739,cupZ,.87,.68);shade(-.29,.739,.92,.92,.69);shade(-.73,.739,.72,.52,.42);shade(1.18,.739,.86,.96,.86)
 shade(-3.34,.224,2.5,.75,2.69);shade(-3.45,2.004,1.42,.61,.81)
 for(let i=0;i<10;i++){
  const a=i*pi/5
  for(let j=0;j<5;j++){
   const u=a+.14*cos(j*1.257)
   orb(ivory,cupX+.109*cos(u),.903+.016*sin(j*1.257),cupZ+.109*sin(u),.009)
  }
  orb(brass,cupX+.111*cos(a),.903,cupZ+.111*sin(a),.008)
 }
 // Painted trim and silk bookmark on the window ledge.
 const coverArt=paint(384,250,(c,w,h)=>{
  c.fillStyle='#35405e';c.fillRect(0,0,w,h)
  c.strokeStyle=c.fillStyle='#ecbe7b';c.lineWidth=2
  for(let m of [10,16])c.strokeRect(m,m,w-2*m,h-2*m)
  c.translate(w/2,h/2)
  for(let k=0;k<16;k++){
   c.rotate(pi/8)
   c.beginPath();c.moveTo(-7,39);c.lineTo(0,k%2?69:86);c.lineTo(7,39);c.stroke()
  }
  c.beginPath();c.arc(0,0,31,0,pi*2);c.fill()
  c.fillStyle='#35405e';c.beginPath();c.arc(11,-8,26,0,pi*2);c.fill()
 })
 const front=mesh(root,new T.PlaneGeometry(.383,.262),new T.MeshPhongMaterial({map:coverArt}),-.29,.972,.92)
 front.rotation.order='YXZ';front.rotation.set(-pi/2,lastBook,0)
 const steam=[]
 for(let i=0;i<14;i++)steam.push(glow(0,0,0,.1,new T.SpriteMaterial({map:shineMap,transparent:true,depthWrite:false})))
 // Fireplace on the west wall. The hearth has a recessed, dark firebox.
 const brick=new RoundedBoxGeometry(1,1,1,2,.073)
 const masonry=new T.MeshPhongMaterial({shininess:3,map:paint(256,128,(c,w,h)=>{
  const rnd=random(522)
  c.fillStyle='#f1dfd1';c.fillRect(0,0,w,h)
  for(let i=0;i<6800;i++){
   c.fillStyle=i%2?'#5c383029':'#fffef842';c.fillRect(w*rnd(),h*rnd(),rnd()*5,rnd()*3)
  }
  c.strokeStyle='#4b253945';c.lineWidth=9;c.strokeRect(0,0,w,h)
 })})
 const stone=[0x936a57,0xb38a71,0x925e50,0xb47759,0x866257]
 box(0x241723,-4.09,1.28,2.5,.64,2.64,2.41,interior)
 box(0x63423c,-3.8,.11,2.5,1.52,.22,2.88,interior)
 for(let j=0;j<18;j++){
  const cols=j<6?2:j<7?5:3
  for(let i=0;i<cols;i++){
   const z=2.5+(i-(cols-1)/2)*(cols===2?1.98:.499)
   b.add(brick,stone[Math.floor(rand()*5)],j<7?-3.86:-4.03,.35+.236*j,z,(j<7?.95:.65)+rand()*.028,.226,.486,null,masonry)
  }
 }
 box(walnut,-3.79,1.87,2.5,1.22,.206,2.83);box(honey,-3.78,1.977,2.5,1.25,.047,2.9)
 box(beam,-3.95,4.57,2.5,.84,3.4,1.22,solid);box(coal,-3.95,6.23,2.5,1.02,.19,1.47,solid)
 const bark=new T.MeshPhongMaterial({map:timber(paint,true)})
 for(let i=0;i<6;i++){
  let k=i<3?i:i<5?i-2.5:1,x=-3.457+(k-1)*.179,y=i<3?.315:i<5?.467:.618
  let z=3.12+.063*sin(5*i)
  line(0x6b3c31,[x,y,1.91],[x,y,z],.091,bark)
  for(let j=0;j<5;j++)line(j%2?0x97593a:0xd79159,[x,y,z],[x,y,z+.002*(j+1)],.078-.014*j)
 }
 for(let z of [1.78,3.24]){
  line(coal,[-3.26,.221,z],[-3.26,.62,z],.032)
  orb(brass,-3.26,.64,z,.052)
 }
 for(let z=1.84;z<3.25;z+=.137)line(coal,[-3.26,.23,z],[-3.26,.55,z],.022)
 line(coal,[-3.26,.52,1.77],[-3.26,.52,3.25],.029)
 const flames=group(root)
 for(let i=0;i<2;i++){
  const material=new T.ShaderMaterial({
   uniforms:{t:env.time,layer:{value:i}},transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:common+`varying vec2 v;uniform float t,layer;
   void main(){
    vec2 p=v*vec2(6.,3.);p.y-=t*2.45+layer*23.;
    p.x+=v.y*(n(p*.78)-.5)*2.3;
    float heat=fb(p)+.36*(1.-abs(v.x*2.-1.))-.89*v.y-.22;
    float mask=smoothstep(.03,.14,heat)*smoothstep(.0,.12,min(v.x,1.-v.x))*smoothstep(.0,.1,v.y);
    vec3 col=mix(vec3(1.,.22,.018),vec3(1.,.86,.29),smoothstep(.1,.46,heat));
    gl_FragColor=vec4(col,mask*(1.-smoothstep(.87,1.,v.y)));
   }`})
  mesh(flames,new T.PlaneGeometry(1.56,1.22-i*.29),material,-3.55+.23*i,.939-.11*i,2.5).rotation.y=pi/2
 }
 // Coal bed and embers share the fireplace switch.
 const hot=new T.MeshBasicMaterial({color:0xff651b}),coals=batch(flames)
 const grain=random(1807)
 for(let i=0;i<86;i++){
  const x=-3.64+.36*grain(),z=1.82+grain()*1.36
  coals.orb(i%4?0xf05c20:0xffdd64,x,.24+.055*grain(),z,.024+grain()*.045,.018,.042,hot)
 }
 coals.done()
 const ash=new T.BufferGeometry(),flecks=new T.Float32BufferAttribute(new Float32Array(33*3),3)
 ash.setAttribute('position',flecks)
 const sparks=new T.Points(ash,new T.PointsMaterial({map:shineMap,color:0xffd48b,transparent:true,depthWrite:false,blending:T.AdditiveBlending,size:.052}))
 sparks.frustumCulled=false;flames.add(sparks)
 for(let y of [1.775,1.939])box(brass,-3.173,y,2.5,.043,.026,2.78,interior)
 for(let i=-3;i<=3;i++){
  const z=2.5+.35*i
  orb(brass,-3.17,1.86,z,.043,.043,.043,gold)
 }
 // Mantel candles and a wrought-iron poker stand.
 for(let i=0;i<3;i++){
  const z=3.03+.137*i,h=.172+.12*sin(i*4)
  line(ivory,[-3.33,2,z],[-3.33,2+h,z],.053)
  orb(0xffc163,-3.33,2.047+h,z,.022,.054,.022,hot)
 }
 line(coal,[-3.31,.08,1.056],[-3.31,1.17,1.056],.027)
 orb(coal,-3.31,.067,1.056,.21,.062,.21)
 line(brass,[-3.31,1.12,.913],[-3.31,1.12,1.196],.024)
 for(let z of [.942,1.17]){
  line(coal,[-3.24,.17,z],[-3.31,1.17,z],.023)
  orb(brass,-3.31,1.196,z,.042)
 }
 const fireGlow=halo.clone();glow(-3.18,.79,2.5,3,fireGlow)
 lantern(-3.42,2.21,1.42,.19);plant(-3.49,2,3.58,.168)
 // Framed mountain print and bookshelves.
 const art=paint(512,400,(c,w,h)=>{
  const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#353f6d');sky.addColorStop(.68,'#f5ac85');sky.addColorStop(1,'#ffd491');c.fillStyle=sky;c.fillRect(0,0,w,h)
  c.fillStyle='#fff7cc';c.beginPath();c.arc(310,146,46,0,2*pi);c.fill()
  for(let i=0;i<60;i++)c.fillRect(rand()*w,rand()*170,2,2)
  for(let i=0;i<4;i++){
   c.fillStyle=['#c47c80','#954967','#48466a','#20324a'][i];c.beginPath();c.moveTo(0,h)
   for(let x=0;x<w+2;x++)c.lineTo(x,188+48*i+sin(x*.018+i*3)*36+cos(x*.029)*16+rand()*(3+i*i))
   c.lineTo(w,h);c.fill()
  }
  const water=c.createLinearGradient(0,310,0,400)
  water.addColorStop(0,'#dc8c77');water.addColorStop(1,'#434675')
  c.fillStyle=water;c.fillRect(0,310,w,90)
  for(let i=0;i<490;i++){
   const y=310+grain()*90
   c.fillStyle=i%3?'#ffdca76b':'#ffc5bb42'
   c.fillRect(304+(grain()-.5)*(55+(y-310)*1.25),y,grain()*17,grain()*1.7)
  }
  for(let i=0;i<90;i++){
   const x=grain()*w,scale=Math.max(.0,Math.abs(x-267)-64)/203
   if(scale===0)continue
   const h=scale*(46+grain()*101),y=380+21*scale
   c.fillStyle='#152942'
   for(let j=0;j<6;j++){
    const r=h*(.152-j*.019)
    c.beginPath();c.moveTo(x-r,y-j*h*.14);c.lineTo(x,y-(j*.14+.39)*h);c.lineTo(x+r,y-j*h*.14);c.fill()
   }
  }
 })
 for(let s of [-1,1]){
  box(walnut,-3.562,2.79,2.5+s*.91,.17,1.48,.076)
  box(walnut,-3.562,2.79+s*.708,2.5,.17,.076,1.89)
 }
 box(brass,-3.59,2.79,2.5,.11,1.39,1.77,interior)
 mesh(root,new T.PlaneGeometry(1.61,1.23),new T.MeshBasicMaterial({map:art}),-3.52,2.79,2.5).rotation.y=pi/2
 for(let i=0;i<6;i++){
  const y=.26+i*.55
  box(beam,-4.08,y,4.87,.61,.088,1.85)
  for(let j=0;j<17;j++){
   const h=.23+rand()*.22,z=4.13+.093*j
   box([green,berry,0xd69658,0x6c5272,0xe4b878][Math.floor(rand()*5)],-4.02,y+.04+h/2,z,.39,h,.085,interior)
   for(let dy of [.086,.102,h-.016])box(brass,-3.821,y+dy,z,.01,.008,.072,interior)
   if(j%3)box(ivory,-3.821,y+.18,z,.011,.042,.058,interior)
  }
 }
 for(let z of [3.96,5.78])box(beam,-4.08,1.69,z,.59,3.36,.102)
 plant(-3.79,.03,.88,.28);plant(3.86,0,-2.1,.4,true)
 box(brass,.35,2.57,5.78,2.52,1.96,.14)
 mesh(root,new T.PlaneGeometry(2.35,1.82),new T.MeshBasicMaterial({map:art}),.35,2.57,5.69).rotation.y=pi
 for(let x of [1.65,2.45,3.25]){box(oak,x,.89,5.28,.8,1.75,.91);orb(brass,x,.97,4.79,.058)}
 plant(2.93,1.78,5.31,.247);books(1.88,1.78,5.16,4)
 // Forested headland, scattered shoreline rocks and wildflowers.
 orb(0x536f4d,0,-1.33,6.77,17.3,1.22,9.7,solid)
 for(let i=0;i<145;i++){
  const a=rand()*2*pi,x=16.33*cos(a),z=6.77+9.4*sin(a),r=.42+rand()*.76
  orb(i%2?0x695567:0x786c72,x,-1.32,z,r,.62*r,.68*r,solid)
 }
 for(let i=0;i<126;i++){
  const x=(i%2?1:-1)*(7.17+rand()*6),z=1+rand()*9,h=2+rand()*9
  for(let a of [-.36,.62])b.add(pinePlane,0xbad0cd,x,-1.21,z,h*.52,h,1,new T.Quaternion().setFromAxisAngle(V(0,1,0),a),forestMat)
 }
 for(let i=0;i<240;i++){
  const x=(i%2?1:-1)*(4.8+rand()*6),z=.21+rand()*3,y=-.42-x*x*.004+rand()*.37
  orb(i%3?0x759457:0x567f53,x,y-.32,z,.41,.43,.42,solid)
  orb([0xffb159,0xffaca0,0xfff6bc][i%3],x,y+.11,z,.085,.079,.085,solid)
 }
 const exterior=lakeside({root,b,group,batch,V,env,shineMap,brass,oak,walnut,honey,box,line,orb,tilt,bloom,sprig})
 b.done()
 const state={open:false,fire:true,lamps:true}
 function frame(camera,target,angle){
  const narrow=camera.aspect<.94
  const [eye,look,fov]=[
   [[.18,1.42,2.41],[narrow?.18:.32,narrow?1.24:1.49,-3],narrow?79:59],
   [[-.66,1.41,3.32],[-3.6,1.45,narrow?2.45:2.18],narrow?93:68],
   [[-3.31,1.56,-2.18],[narrow?-2.35:.66,3.36,-15],narrow?70:51],
   [[2.12,1.41,-16.25],[.19,2.61,0],narrow?81:55]
  ][angle-3]
  camera.position.copy(world(...eye));target.copy(world(...look));camera.fov=fov
 }
 function sheltered(x,y,z){
  const p=local.set(x,y,z).applyMatrix4(inverse)
  return p.y<4.4&&Math.abs(p.x)<4.91&&p.z>-3.28&&p.z<6.6
 }
 let lastShadow=-20
 function update(t,dt,wet,quality){
  exterior(t,state)
  const night=env.night.value,golden=env.dusk.value
  const cast=state.lamps&&quality>0
  if(cast&&!pendant.castShadow)pendant.shadow.needsUpdate=true
  pendant.castShadow=cast
  if(cast&&Math.abs(pane.position.x-lastShadow)>.025){
   pendant.shadow.needsUpdate=true
   lastShadow=pane.position.x
  }
  pendant.intensity=state.lamps?3.15+night*4.6+golden*1.47:0
  desk.intensity=state.lamps?.135+.176*night+.069*golden:0
  if(state.fire)for(let i=0;i<33;i++){
   const v=(i*.389+t*(.45+.09*sin(i)))%1
   flecks.setXYZ(i,-3.31+.046*cos(i+v*9),.38+1.21*v,2.5+.44*sin(16*i)+v*.11*cos(v*5+i))
  }
  flecks.needsUpdate=state.fire
  hot.color.set(state.fire?0xffa454:0x2d2123)
  glass.uniforms.t.value=t;glass.uniforms.wet.value=wet
  pane.position.x+=((state.open?2.18:0)-pane.position.x)*(1-Math.exp(-dt*5))
  const flicker=1+.083*sin(17*t)+.055*cos(12*t)+.12*sin(t*8)
  flames.visible=state.fire
  fire.intensity=state.fire?4.17*flicker:0;fireGlow.opacity=state.fire?.78*flicker:0
  room.intensity=state.lamps?3.4+env.night.value*6.13:0
  halo.opacity=state.lamps?.88:0
  lamps.color.set(state.lamps?0xffda94:0x534343)
  steam.forEach((s,i)=>{
   const f=(t*.55+i/steam.length)%1
   s.position.set(cupX+sin(t*2+f*4)*.052*f,1+f*.43,cupZ)
   s.scale.setScalar(.082+.122*f);s.material.opacity=.43*sin(f*pi)
  })
 }
 return {root,state,frame,sheltered,update,world,windowX:()=>pane.position.x}
}
