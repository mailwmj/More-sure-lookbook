import sharp from 'sharp'
import {readdir, writeFile, mkdir} from 'node:fs/promises'
const files = (await readdir('../pic')).filter(p => /\.jpg$/i.test(p)).sort()
await mkdir('public/photos',{recursive:true})
sharp.cache(false)
const mapping = {}
for (const [index,path] of files.entries()) {
  const id = index + 1
  const source = sharp('../pic/'+path).rotate()
  const width = [14,15,23,33,34,45,46,53].includes(id) ? 2400 : 1350
  const result = await source.resize({width,withoutEnlargement:true})
    .webp({quality:89, effort:4}).toFile('public/photos/'+id+'.webp')
  if (result.size < 10000) throw Error(path)
  mapping[id]=path
}
await writeFile('video/photos.json', JSON.stringify(mapping,null,2))
