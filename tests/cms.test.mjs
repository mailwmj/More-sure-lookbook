import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {createRuntime} from '../scripts/runtime.mjs'
import {seedBook} from '../src/seed.js'

const origin = 'https://studio.test'
const identity = {'oai-authenticated-user-id':'owner'}
async function start(t) {
  const runtime = await createRuntime({persist:false,adminId:'owner'})
  t.after(()=>runtime.dispose())
  return (path,options)=>runtime.dispatchFetch(origin+path,options)
}
const save = (book,type,revision)=>({
  method:'POST', headers:{...identity,origin,'Content-Type':'application/json'},
  body:JSON.stringify({type,id:book.id,book,revision}),
})

test('public, non-admin and cross-origin requests cannot manage the studio', async t=>{
  const send = await start(t)
  const post = save(seedBook,'publish',0)
  for (const user of ['', 'visitor']) {
    const headers = {...post.headers,'oai-authenticated-user-id':user}
    for (const path of ['/api/admin','/api/upload','/api/version']) {
      assert.equal((await send(path,{headers})).status,403)
      assert.equal((await send(path,{...post,headers})).status,403)
    }
  }
  assert.equal((await send('/api/admin',{...post,headers:{...post.headers,origin:'https://other.test'}})).status,403)
  assert.equal((await send('/api/admin',{headers:identity})).status,200)
  assert.deepEqual(await (await send('/api/site',{})).json(),{homeId:seedBook.id,books:[seedBook]})
})

test('incomplete drafts are private, publication enforces layout, file references and chapter membership',async t=>{
  const send = await start(t)
  const draft = {...seedBook,id:'summer',chapters:[],gallery:[]}
  assert.equal((await send('/api/admin',save(draft,'save',0))).status,200)
  const short = {...seedBook.chapters[0],images:[]}
  for (const invalid of [
    draft,
    {...seedBook,gallery:[{chapterId:'missing',photo:short.cover}]},
    {...seedBook,chapters:[short,...seedBook.chapters.slice(1)]},
    {...seedBook,music:'/media/'+crypto.randomUUID()+'.mp3'},
    {...seedBook,chapters:[...seedBook.chapters,short]},
    {...seedBook,studio:null},
    {...seedBook,gallery:[{chapterId:short.id,photo:{...short.cover,x:140}}]},
  ]) {
    assert.equal((await send('/api/admin',save(invalid,'publish',1))).status,400)
  }
  const data = await (await send('/api/admin',{headers:identity})).json()
  assert.equal(data.revision,1)
  assert.equal(data.books[0].published,null)
  assert.deepEqual(data.books[0].draft,draft)
  assert.deepEqual(await (await send('/api/site',{})).json(),{homeId:seedBook.id,books:[seedBook]})
})

test('R2 accepts real MP3, rejects invalid files and keeps unpublished audio private',async t=>{
  const send = await start(t)
  const dir=resolve('node_modules/@remotion/compositor-'+process.platform+'-'+process.arch)
  const ff=process.env.FFMPEG || (existsSync(dir+'/ffmpeg') ? dir+'/ffmpeg' : 'ffmpeg')
  const bytes = execFileSync(ff,['-loglevel','error','-i','public/first-snow.m4a','-t','1','-f','mp3','pipe:1'],
    {env:{...process.env,DYLD_LIBRARY_PATH:dir,LD_LIBRARY_PATH:dir}})
  const upload = async data=>{
    const form = new FormData()
    form.append('audio',new Blob([data],{type:'audio/mpeg'}),'music.mp3')
    const encoded = new Response(form)
    const body = await encoded.arrayBuffer()
    const headers = {...identity,origin,'content-length':String(body.byteLength),'content-type':encoded.headers.get('content-type')}
    return send('/api/upload',{method:'POST',headers,body})
  }
  assert.equal((await upload('not an mp3')).status,400)
  const response = await upload(bytes)
  assert.equal(response.status,201)
  const {music} = await response.json()
  assert.equal((await send(music,{})).status,404)
  assert.equal((await send('/api/admin',save({...seedBook,music},'publish',0))).status,200)
  const file = await send(music,{})
  assert.equal(file.headers.get('content-type'),'audio/mpeg')
  assert.deepEqual(Buffer.from(await file.arrayBuffer()),bytes)
})
