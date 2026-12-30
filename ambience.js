import waves from './audio/waves.mp3'
import fireplace from './audio/fireplace.mp3'
// The offline build supplies bytes. The web build supplies URLs fetched on first use.
import boat from './audio/boat.mp3'
import wind from './audio/wind.mp3'
import rain from './audio/rain.mp3'
import insects from './audio/summer-night.mp3'

async function recording(source){
 if(typeof source!=='string')return source.slice().buffer
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),30000)
 try{
  const response=await fetch(source,{signal:controller.signal})
  if(!response.ok)throw Error('Audio HTTP '+response.status)
  return await response.arrayBuffer()
 }finally{clearTimeout(timer)}
}

export function setupAmbience(){
 const byId=id=>document.getElementById(id)
 const button=byId('speaker'),volume=byId('volume'),status=byId('soundStatus')
 let bell,ring,festival,audio,master,filter,channels,requested=false,loading=false,stopTimer
 let previous=0
 const shapes={
  on:'M15 8q4 4 0 8m3-11q7 7 0 14',
  off:'M16 9l6 6m-6 0 6-6',
  wait:'M17 12h.1m3 0h.1'
 }
 function update(){
  const label=loading?'正在加载环境音':requested?'关闭环境音':'开启环境音'
  button.title=label
  button.setAttribute('aria-label',label)
  button.setAttribute('aria-pressed',String(requested))
  button.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z '+shapes[loading?'wait':requested?'on':'off']+'"/></svg>'
  status.textContent=loading?'加载中':requested?'已开启':'已静音'
  byId('volValue').textContent=volume.value+'%'
 }
 function gain(){
  clearTimeout(stopTimer)
  if(!master)return
  const audible=requested&&!document.hidden
  master.gain.setTargetAtTime(audible?Number(volume.value)*.01:0,audio.currentTime,.045)
  if(!audible){festival?.silence();ring?.stop()}
  if(!audible)stopTimer=setTimeout(()=>{if(!requested||document.hidden)audio.suspend().catch(()=>{})},270)
 }
 async function enable(){
  requested=true
  try{
   if(!audio){
    audio=new AudioContext()
    master=audio.createGain()
    master.gain.value=0
    filter=audio.createBiquadFilter()
    filter.type='lowpass';filter.Q.value=-4
    filter.frequency.value=20000
    master.connect(filter);filter.connect(audio.destination)
   }
   loading=true;update()
   await audio.resume()
   if(!channels){
    const buffers=await Promise.all([boat,wind,rain,insects,fireplace,waves].map(async source=>audio.decodeAudioData(await recording(source))))
    channels=buffers.map(buffer=>{
     const source=audio.createBufferSource(),channel=audio.createGain()
     source.buffer=buffer;source.loop=true
     channel.gain.value=0
     source.connect(channel);channel.connect(master)
     source.start()
     return channel
    })
   }
   loading=false;previous=-1;gain();update()
  }catch{
   loading=false;requested=false;update();gain()
   status.textContent='声音加载失败，请再点一次'
   byId('prefs').hidden=false
  }
 }
 button.onclick=()=>{
  if(loading)return
  if(requested){requested=false;gain();update()}
  else{if(+volume.value===0)volume.value=65;enable()}
 }
 try{const v=localStorage.getItem('vista-volume');if(v!==null&&+v>=0&&+v<=100)volume.value=v}catch{}
 volume.oninput=()=>{
  if(+volume.value===0)requested=false
  else if(!requested&&!loading)enable()
  try{localStorage.setItem('vista-volume',volume.value)}catch{}
  gain();update()
 }
 document.addEventListener('visibilitychange',()=>{
  if(!audio)return
  if(!document.hidden&&requested)audio.resume().catch(()=>{requested=false;update()})
  gain()
 })
 update()
 function mix(t,angle,night,wet,snow,height,cabin){
  if(!requested||!channels||t-previous<.1)return
  previous=t
  const up=angle===2?Math.min(1,Math.max(0,(height-2)/17)):0
  const indoors=angle===3||angle===4
  const outside=indoors?(cabin.open?.84:.27):1
  const dive=angle===13||angle===14
  filter.frequency.setTargetAtTime(dive?530:angle>=19&&angle<22?1400:20000,audio.currentTime,.23)
  const levels=angle>=23?[
   angle===25?.58:.34,.13,wet*.79,.2*night*(1-wet)*(1-snow),0,0
  ]:angle>=19?[
   0,angle===22?.46:.095+.087*Number(cabin.running),wet*(angle===22?.88:.48),0,0,0
  ]:angle>=15?[
   0,[.07,.31,.55][cabin.wind]+.13*wet+.1*snow,
   wet*.9,(.05+.44*night)*(1-wet)*(1-snow),0,0
  ]:angle>=11?[
   dive?.49:angle===12?.84:.28, dive?.13:.23+.11*wet,
   wet*(dive?.18:.87),0,0,dive?.68:angle===12?.48:.92
  ]:angle>=7?[
   0, (angle===8?.24:angle===7?.44:.64)+.12*snow,
   wet*(angle===8?.68:.91), night*(1-wet)*(1-snow)*.19,
   cabin.fire?(angle===7?.84:angle===8?.53:0):0
  ]:[
   outside*[.62,.91,.45,.67,.49,.79,.96][angle]*(1-.52*up)*(1-.55*wet-.35*snow),
   outside*(.18+.27*up+.11*snow+.08*wet),
   wet*(indoors?.37+outside*.49:angle===2?.65:.88),
   outside*night*(1-wet)*(1-snow)*(angle===2?.13:.36),
   cabin.fire?[0,0,0,.64,.98,.14,0][angle]:0
  ]
  channels.forEach((node,i)=>node.gain.setTargetAtTime(levels[i]??0,audio.currentTime,.38))
 }
 // A single struck bell for a requested stop. Reuse the same buffer on later trips.
 mix.arrival=()=>{
  if(!requested||!channels||document.hidden||audio.state!=='running')return
  if(!bell){
   const rate=24000
   bell=audio.createBuffer(1,rate*1.3,rate)
   const data=bell.getChannelData(0)
   for(let i=0;i<data.length;i++){
    const t=i/rate,w=t*2*Math.PI*721
    const body=Math.sin(w)*.13+Math.sin(w*1.004)*.053
    const strike=.066*Math.sin(w*2.46)*Math.exp(-10*t)
    data[i]=(body+strike)*Math.min(1,t*150)*Math.exp(-4.5*t)*Math.min(1,(1.3-t)*25)
   }
  }
  ring?.stop()
  const source=audio.createBufferSource()
  source.buffer=bell;source.connect(master)
  source.onended=()=>{source.disconnect();if(ring===source)ring=null}
  ring=source;source.start()
 }
 mix.stopLift=()=>ring?.stop()
 mix.cue=(...args)=>{
  if(!requested||!channels||document.hidden||audio.state!=='running')return
  if(!festival)festival=festivalBus(audio,master)
  festival.cue(...args)
 }
 mix.silence=()=>festival?.silence()
 return mix
}

// Short original mono effects, generated on demand and varied per launch.
// Noise bands give a dry initial crack, a rolling low end and scattered embers.
function festivalBus(audio,master){
 const rate=24000,bank=new Map(),active=new Set()
 const bus=audio.createDynamicsCompressor()
 bus.threshold.value=-13;bus.ratio.value=5;bus.attack.value=.002;bus.release.value=.26
 bus.connect(master)
 function sample(name){
  if(bank.has(name))return bank.get(name)
  const rise=name==='rise',duration=rise?1.15:2.76
  const buffer=audio.createBuffer(1,Math.ceil(rate*duration),rate)
  const data=buffer.getChannelData(0)
  const echoes=[[4780,.21],[8120,.13],[13500,.08]]
  let bass=0,mid=0,air=0,phase=0
  for(let i=0;i<data.length;i++){
   const t=i/rate,n=Math.random()*2-1
   bass+=.031*(n-bass);mid+=.14*(n-mid);air+=.56*(n-air)
   if(rise){
    phase+=Math.PI*2*(680+690*t+28*Math.sin(18*t))/rate
    data[i]=Math.min(1,t*130)*(1-t/duration)*(
     bass*2.3*Math.exp(-t*16)+.14*(n-air)+.061*Math.sin(phase)*Math.sin(2.73*t))
   }else{
    const tail=bass*1.64*Math.exp(-t*2.97)+mid*.28*Math.exp(-t*4.8)
    const crack=(air*.63+mid*.52)*Math.exp(-t*23)
    const thud=.32*Math.sin(6.283*(54*t+4.8*(1-Math.exp(-t*19))))*Math.exp(-t*10)
    data[i]=Math.min(1,t*820)*(tail+crack+thud)
    for(const [delay,gain] of echoes)if(i>=delay)data[i]+=gain*data[i-delay]
   }
  }
  if(!rise)for(let j=0;j<(name==='gold'?156:57);j++){
   const t=.19+Math.random()*(name==='gold'?2.25:1.31)
   const strength=(.08+.31*Math.random())*Math.exp(-t*.77)
   const offset=Math.floor(t*rate)
   for(let l=0;l<720;l++)data[offset+l]+=strength*(Math.random()*2-1)*Math.exp(-l/110)
  }
  for(let i=0;i<data.length;i++)data[i]=Math.tanh(data[i])
  bank.set(name,buffer);return buffer
 }
 function cue(which,x,z,r,type){
  if(active.size>=18)return
  const source=audio.createBufferSource(),pan=audio.createStereoPanner(),gain=audio.createGain()
  source.buffer=sample(which==='rise'?which:type===1||type===5?'gold':'pop')
  source.playbackRate.value=1.03+.14*(Math.random()-.5)-.018*(r-11)
  gain.gain.value=(which==='rise'?.25:.46)*(.51+r*.036)
  pan.pan.value=Math.max(-.85,Math.min(.85,x/35))
  source.connect(gain).connect(pan).connect(bus)
  active.add(source)
  source.onended=()=>{active.delete(source);source.disconnect();pan.disconnect();gain.disconnect()}
  source.start(audio.currentTime+Math.hypot(x,z)/343)
 }
 function silence(){for(const src of active)src.stop();active.clear()}
 return {cue,silence}
}
