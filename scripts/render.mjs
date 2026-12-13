import {bundle} from '@remotion/bundler'
import {renderMedia,renderStill,selectComposition} from '@remotion/renderer'
import {existsSync,mkdirSync,unlinkSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
const local='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browserExecutable=process.env.CHROME || (existsSync(local)?local:undefined)
const serveUrl=await bundle({entryPoint:resolve('video/index.jsx')})
const composition=await selectComposition({serveUrl,id:'Winter',browserExecutable})
const options={composition,serveUrl,browserExecutable}
mkdirSync('out',{recursive:true})
const samples=process.argv.slice(2).map(Number)
if(samples.length){
  for(const frame of samples) {
    await renderStill({...options,frame,output:'out/'+frame+'.png'})
    console.log('Frame',frame)
  }
}else{
  let tick=-1
  await renderMedia({...options,codec:'h264',pixelFormat:'yuv420p',crf:18,concurrency:4,
    outputLocation:'out/visual.mp4',imageFormat:'jpeg',jpegQuality:97,
    onProgress:({progress})=>{if(Math.floor(progress*50)>tick)console.log((++tick)*2+'%')}})
  execFileSync(process.execPath,['scripts/audio.mjs'])
  unlinkSync('out/visual.mp4')
}
