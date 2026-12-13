import {execFileSync} from 'node:child_process'
import {existsSync,renameSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
mkdirSync('out',{recursive:true})
execFileSync(process.execPath,['scripts/score.mjs'])
const dir=resolve('node_modules/@remotion/compositor-'+process.platform+'-'+process.arch)
const ff=process.env.FFMPEG || (existsSync(dir+'/ffmpeg')?dir+'/ffmpeg':'ffmpeg')
process.env.DYLD_LIBRARY_PATH=dir
process.env.LD_LIBRARY_PATH=dir
const run=args=>execFileSync(ff,['-y','-loglevel','error',...args])
const audio=['-i','out/First-Snow.wav','-c:a','aac','-b:a','256k','-movflags','+faststart']
run([...audio,'-f','mp4','public/first-snow.m4a'])
const target='out/MORE-SURE-Winter.mp4'
const source=existsSync('out/visual.mp4')?'out/visual.mp4':target
if(existsSync(source)){
  run(['-i',source,...audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','out/combined.mp4'])
  renameSync('out/combined.mp4',target)
}
