import sharp from 'sharp'
import {mkdir,readdir} from 'node:fs/promises'
await mkdir('public/previews',{recursive:true})
for(const file of await readdir('public/photos')){
  if(!file.endsWith('.webp')) continue
  await sharp('public/photos/'+file).resize({width:680}).webp({quality:81}).toFile('public/previews/'+file)
}
