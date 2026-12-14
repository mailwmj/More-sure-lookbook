import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {createAccount} from '../vps/login.mjs'
import {createStudio} from '../vps/server.mjs'
import {seedBook} from '../src/seed.js'

test('VPS login, upload, draft privacy, publication, restart and logout use isolated disk and SQLite',async t=>{
  const directory = await mkdtemp(join(tmpdir(),'studio-'))
  const origin = 'https://studio.test'
  const credentials = {username:'test',password:crypto.randomUUID()}
  const account = await createAccount(credentials.username,credentials.password)
  let server
  const start = async()=>{
    server = createStudio({origin,account,directory})
    server.listen(0,'127.0.0.1')
    await once(server,'listening')
  }
  const stop = async()=>{
    if (!server?.listening) return
    await new Promise((resolve,reject)=>server.close(error=>error ? reject(error) : resolve()))
  }
  t.after(async()=>{
    await stop()
    await rm(directory,{recursive:true,force:true})
  })
  await start()
  const send = (path,options)=>fetch('http://127.0.0.1:'+server.address().port+path,options)
  const post = (path,body,cookie)=>send('/api/'+path,{
    method:'POST',headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify(body),
  })
  const login = async()=>{
    const response = await post('login',credentials,'')
    assert.equal(response.status,200)
    const header = response.headers.get('set-cookie')
    assert.match(header,/Secure; HttpOnly; SameSite=Lax/)
    return header.split(';')[0]
  }
  assert.equal((await send('/api/admin',{})).status,403)
  assert.deepEqual(await (await send('/api/site',{})).json(),{homeId:seedBook.id,books:[seedBook]})
  const cookie = await login()
  const form = new FormData()
  for (const [key,folder] of [['photo','photos'],['preview','previews']]) {
    const bytes = await readFile('public/'+folder+'/34.webp')
    form.append(key,new Blob([bytes],{type:'image/webp'}),'photo.webp')
  }
  const upload = await send('/api/upload',{method:'POST',headers:{origin,cookie},body:form})
  assert.equal(upload.status,201)
  const photo = await upload.json()
  const media = '/media/'+photo.id+'.webp'
  const book = structuredClone(seedBook)
  book.chapters[0].cover = photo
  const save = await post('admin',{id:book.id,book,type:'save',revision:0},cookie)
  assert.equal(save.status,200)
  assert.equal((await send(media,{})).status,404)
  assert.equal((await send(media,{headers:{cookie}})).status,200)
  const publish = await post('admin',{id:book.id,book,type:'publish',revision:1},cookie)
  assert.equal(publish.status,200)
  await stop()
  await start()
  assert.equal((await send('/api/admin',{headers:{cookie}})).status,403)
  assert.deepEqual(await (await send('/api/site',{})).json(),{homeId:seedBook.id,books:[book]})
  assert.deepEqual(Buffer.from(await (await send(media,{})).arrayBuffer()),await readFile('public/photos/34.webp'))
  const fresh = await login()
  const site = await (await send('/api/admin',{headers:{cookie:fresh}})).json()
  assert.equal(site.books[0].history.length,2)
  assert.equal((await post('logout',{},fresh)).status,200)
  assert.equal((await send('/api/admin',{headers:{cookie:fresh}})).status,403)
})
