import {HttpError} from './error.js'
import {isPublicMedia} from './store.js'
import {mediaNames} from '../src/content.js'

export async function checkUploads(db,book) {
  const names = mediaNames(book)
  if (!names.length) return
  const {amount} = await db.prepare('SELECT count(*) AS amount FROM uploads WHERE file IN (SELECT value FROM json_each(?))')
    .bind(JSON.stringify(names)).first()
  if (names.length !== amount) throw new HttpError(400,'部分照片或配乐未上传，请重新选择。')
}

function parseImage(data) {
  const view = new DataView(data.buffer)
  if (data.length < 30 || view.getUint32(0) !== 0x52494646 || view.getUint32(4,true) !== data.length - 8 ||
      view.getUint32(8) !== 0x57454250 || ![0x56503820,0x56503858,0x5650384c].includes(view.getUint32(12))) {
    throw new HttpError(400,'无法识别 WebP 图片。')
  }
}

function parseAudio(data) {
  const offset = data[0] === 73 && data[1] === 68 && data[2] === 51 ?
    10 + data[6]*2097152 + data[7]*16384 + data[8]*128 + data[9] : 0
  if (data.length < offset+4 || data[offset] !== 255 || (data[offset+1] & 0xe6) !== 0xe2) {
    throw new HttpError(400,'无法识别 MP3 文件。')
  }
}

export async function upload(request,env) {
  const size = Number(request.headers.get('content-length'))
  if (!(size > 0 && size <= 22*1024*1024)) throw new HttpError(413,'上传内容过大或为空。')
  let form
  try {
    form = await request.formData()
  } catch (error) {
    if (error instanceof TypeError) throw new HttpError(400,'请选择有效文件。')
    throw error
  }
  const audio = form.has('audio')
  const id = crypto.randomUUID()
  const specs = audio ? [['audio','.mp3',20]] : [['photo','.webp',10],['preview','-preview.webp',2]]
  const files = await Promise.all(specs.map(async ([field,suffix,limit])=>{
    const file = form.get(field)
    if (!file || typeof file === 'string' || !file.size || file.size > limit*1024*1024) throw new HttpError(400,'文件缺失或超过大小限制。')
    const data = new Uint8Array(await file.arrayBuffer())
    if (audio) parseAudio(data)
    else parseImage(data)
    return {name:id+suffix,data}
  }))
  for (const file of files) await env.BUCKET.put(file.name,file.data)
  await env.DB.batch(files.map(file=>env.DB.prepare('INSERT INTO uploads(file) VALUES (?)').bind(file.name)))
  return audio ? {music:'/media/'+id+'.mp3'} : {id,x:50,y:50}
}

export async function serveMedia(env,name,admin) {
  if (!/^[a-f0-9-]{36}(-preview\.webp|\.webp|\.mp3)$/.test(name) || (!admin && !(await isPublicMedia(env.DB,name)))) {
    throw new HttpError(404,'未找到文件。')
  }
  const obj = await env.BUCKET.get(name)
  if (!obj) throw new HttpError(404,'未找到文件。')
  return new Response(obj.body,{headers:{
    'Content-Type':name.endsWith('.mp3')?'audio/mpeg':'image/webp',
    'Content-Length':String(obj.size),
    'X-Content-Type-Options':'nosniff',
    'Cache-Control':'private, no-store',
  }})
}
