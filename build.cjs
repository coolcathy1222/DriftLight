const fs=require('fs'),path=require('path'),esbuild=require('esbuild')
const read=f=>fs.readFileSync(f,'utf8')
const license=read(path.resolve(require.resolve('three'),'../../LICENSE'))
const html=read('template.html')
function build(online){
 const dir=online?'online':'.'
 const files=esbuild.buildSync({
  loader:online?{'.mp3':'file','.jpg':'file'}:{'.mp3':'binary','.jpg':'dataurl'},
  entryPoints:['vista.js'],outdir:dir,assetNames:'media/[name]-[hash]',
  bundle:true,write:false,minify:true,target:'es2020'
 }).outputFiles
 let code
 for(const file of files){
  if(file.path.endsWith('.js'))code=file.text
  else{
   fs.mkdirSync(path.dirname(file.path),{recursive:true})
   fs.writeFileSync(file.path,file.contents)
  }
 }
 if(!code)throw Error('Missing game bundle')
 const bundle='/*\n'+license+'*/\n'+code
 fs.writeFileSync(path.join(dir,'index.html'),html.replace('/*bundle*/',()=>bundle))
}
build(false)
build(true)
