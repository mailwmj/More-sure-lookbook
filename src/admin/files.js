import {api} from '../api'
import {bookFiles} from '../content'

function encode(bitmap,maxEdge,quality) {
  const scale = Math.min(1,maxEdge/Math.max(bitmap.width,bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1,Math.round(bitmap.width*scale))
  canvas.height = Math.max(1,Math.round(bitmap.height*scale))
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  return new Promise((resolve,reject)=>{
    canvas.toBlob(blob=>{
      if (blob?.type !== 'image/webp') reject(new Error('图片转换失败，请使用支持 WebP 编码的浏览器，如 Chrome。'))
      else resolve(blob)
    },'image/webp',quality)
  })
}

export async function uploadPhoto(file) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || !file.size || file.size > 30*1024*1024) {
    throw new Error('请选择 30 MB 以内的 JPG、PNG 或 WebP。')
  }
  const bitmap = await createImageBitmap(file)
  const form = new FormData()
  try {
    form.append('photo',await encode(bitmap,2880,0.9),'photo.webp')
    form.append('preview',await encode(bitmap,880,0.81),'preview.webp')
  } finally {
    bitmap.close()
  }
  return api('upload',{method:'POST',body:form})
}

export async function uploadMusic(file) {
  if (!file.size || file.size > 20*1024*1024) throw new Error('请选择 20 MB 以内的 MP3。')
  const form = new FormData()
  form.append('audio',file)
  return api('upload',{method:'POST',body:form})
}

export async function backup(site,progress) {
  const {zipSync,strToU8} = await import('fflate')
  const paths = new Set(['/studio.jpg'])
  const versions = {}
  for (const {draft,history} of site.books) {
    bookFiles(draft).forEach(p=>paths.add(p))
    for (const v of history) {
      const book = await api('version?id='+draft.id+'&version='+v.id,{})
      versions[v.id] = book
      bookFiles(book).forEach(p=>paths.add(p))
    }
  }
  const files = {'site.json':strToU8(JSON.stringify({...site,versions},null,2))}
  let loaded = 0
  for (const path of paths) {
    progress('正在备份文件 '+(++loaded)+' / '+paths.size)
    const r = await fetch(path)
    if (!r.ok || !/^(image|audio)\//.test(r.headers.get('content-type'))) throw new Error('备份失败，文件无法读取：'+path)
    files[path.slice(1)] = new Uint8Array(await r.arrayBuffer())
  }
  const url = URL.createObjectURL(new Blob([zipSync(files,{level:0})],{type:'application/zip'}))
  const link = document.createElement('a')
  link.href = url
  link.download = 'more-sure-'+new Date().toISOString().slice(0,10)+'.zip'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),60000)
}
