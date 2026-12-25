const fs=require('fs'), read=f=>fs.readFileSync(f,'utf8')
const code=require('esbuild').buildSync({loader:{'.mp3':'binary','.jpg':'dataurl'},entryPoints:['vista.js'],bundle:true,write:false,minify:true,target:'es2020'}).outputFiles[0].text
fs.writeFileSync('index.html',read('template.html').replace('/*bundle*/',()=> '/*\n'+read(require('path').resolve(require.resolve('three'),'../../LICENSE'))+'*/\n'+code))
