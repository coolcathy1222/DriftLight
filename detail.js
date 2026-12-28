import * as T from 'three'
const {sin,cos,PI}=Math
export function random(seed){
 return ()=> (seed=seed*16807%2147483647)/2147483647
}

// Material studies are painted once. Keep their random streams independent of world layout.
export function timber(paint,bark=false){
 const rnd=random(942)
 const map=paint(1024,256,(c,w,h)=>{
  c.fillStyle='#f7eada';c.fillRect(0,0,w,h)
  const knots=[[157,163],[742,61],[893,217]]
  for(let i=0;i<920;i++){
   const y=rnd()*h,x0=rnd()*w-.37*w,length=64+rnd()*670
   c.beginPath()
   for(let x=x0;x<x0+length;x+=6){
    let v=y+3*sin(.015*x+y*.023)+4*sin(.021*y-.006*x)+rnd()*.75
    for(let [u,k] of knots){
     const dy=y-k
     v+=dy*1.7*Math.exp(-((dy/24)**2+((x-u)/85)**2))
    }
    c.lineTo(x,v)
   }
   c.lineWidth=.38+rnd()**4*(bark?9:3)
   c.strokeStyle=i%3?'rgba(87,40,24,'+rnd()*(bark?.5:.21)+')':'#fff9dd50'
   c.stroke()
  }
  for(let [x,y] of knots)for(let i=1;i<=7;i++){
   c.beginPath();c.ellipse(x,y,3.7*i,1.3*i,.023,0,2*PI)
   c.strokeStyle='#792f1a4f';c.stroke()
  }
  const shade=c.createLinearGradient(0,0,0,h)
  for(let [u,col] of [[0,'#5d311f90'],[.025,'#ffefba53'],[.18,'#fff8de01'],[.8,'#cc8f6408'],[1,'#5022207a']])shade.addColorStop(u,col)
  c.fillStyle=shade;c.fillRect(0,0,w,h)
 })
 if(bark){map.center.set(.5,.5);map.rotation=PI/2}
 map.anisotropy=4
 return map
}

export function spruce(c,w,h){
 const rnd=random(406)
 c.scale(w/512,h/1024)
 c.fillStyle='#563b36';c.beginPath();c.moveTo(247,1024);c.lineTo(256,33);c.lineTo(269,1024);c.fill()
 c.lineCap='round'
 // Layer fans from bottom to crown, with gaps, drooping outer twigs and sunlit tips.
 for(let j=0;j<27;j++){
  const t=j/27,y=798-787*t,l=216*(1-t)**.79
  for(let k=0;k<6;k++){
   const s=k%2?1:-1,span=(1-.13*k)*(.76+.35*rnd())*l
   const drop=(.38+.38*rnd())*l+24,top=y+rnd()*32
   for(let i=0;i<29;i++){
    const u=i/28,x=256+s*span*u,Y=top+drop*(1.53*u-.62*u*u)
    const len=(.29+.23*rnd())*(l+26)*(1-.78*u)
    for(let a=0;a<3;a++){
     const dx=s*(.22+.52*rnd())*len,dy=len*(.25+.57*rnd())
     c.strokeStyle=a===0?'#173847':a===1?(s>0?'#234d52':'#30575b'):(s>0?'#36615f':'#437470')
     c.lineWidth=(a===0?8:4)*(1-t*.7)+.7
     let v=Y-a*len*.14
     c.beginPath();c.moveTo(x,v);c.quadraticCurveTo(x+dx*.45,v+dy*.81,x+dx,v+dy);c.stroke()
     if(a===2){
      c.lineWidth=1.7
      c.strokeStyle=rnd()<.19?'#a5c69e':'#6a9983'
      for(let b=0;b<6;b++){
       let p=rnd(),X=x+p*dx,H=v+dy*p*(1.62-.62*p)
       c.beginPath();c.moveTo(X,H);c.lineTo(X+s*(3+rnd()*9),H+rnd()*14-6);c.stroke()
      }
     }
    }
   }
  }
 }
}

// Folded leaves and cupped petals use the same instancing path as the stems.
export function bouquet(batch){
 const leaf=new T.PlaneGeometry(1,1,4,7),v=leaf.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i)+.5
  v.setXYZ(i,x*(.01+sin(y*PI)**.73),y,.16*sin(y*PI)-.36*x*x)
 }
 leaf.computeVertexNormals()
 const shades=[]
 for(let i=0;i<v.count;i++){
  const u=leaf.attributes.uv.getX(i),t=leaf.attributes.uv.getY(i)
  const b=(.47+.68*t)*(u===.5?1.18:1)
  shades.push(b,b,b)
 }
 leaf.setAttribute('color',new T.Float32BufferAttribute(shades,3))
 const mat=new T.MeshPhongMaterial({side:T.DoubleSide,shininess:12,specular:0x1c1510,vertexColors:true})
 const sprig=(c,x,y,z,w,h,a,tilt)=>{
  batch.add(leaf,c,x,y,z,w,h,h,new T.Quaternion().setFromEuler(new T.Euler(tilt,a,0,'YXZ')),mat)
 }
 function bloom(c,x,y,z,r,a,pitch=.7,n=7){
  const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,a,0,'YXZ'))
  for(let j=0;j<n;j++){
   const t=j*2*PI/n
   const rot=new T.Quaternion().setFromEuler(new T.Euler(1.32+.16*cos(j*3),t,0,'YXZ'))
   batch.add(leaf,c,x,y,z,r*5.5/n,r,r*.52,rot.premultiply(q),mat)
  }
  const p=new T.Vector3(0,r*.15,0).applyQuaternion(q)
  batch.orb(0xffb238,x+p.x,y+p.y,z+p.z,.24*r,.23*r,.24*r)
 }
 return {sprig,bloom}
}

export const lathe=(points,n=32)=>new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),n)
