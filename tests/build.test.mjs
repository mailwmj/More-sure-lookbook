import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'
import {Miniflare} from 'miniflare'
import {seedBook} from '../src/seed.js'

test('packaged Worker serves the admin shell and published edition with real bindings',async t=>{
  const config = JSON.parse(await readFile('dist/.openai/hosting.json','utf8'))
  const runtime = new Miniflare({
    modules:true,scriptPath:'dist/server/index.js',compatibilityDate:'2025-09-01',
    assets:{directory:'dist/client',binding:'ASSETS',assetConfig:{html_handling:'none'},
      routerConfig:{has_user_worker:true,invoke_user_worker_ahead_of_assets:true}},
    d1Databases:[config.d1],r2Buckets:[config.r2],host:'127.0.0.1',
  })
  t.after(()=>runtime.dispose())
  const db = await runtime.getD1Database(config.d1)
  for (const file of (await readdir('dist/drizzle')).filter(f=>f.endsWith('.sql')).sort()) {
    const migration = await readFile('dist/drizzle/'+file,'utf8')
    await db.batch(migration.split('--> statement-breakpoint').map(s=>db.prepare(s.trim())))
  }
  const get = path=>runtime.dispatchFetch('https://studio.test'+path,{headers:{accept:'text/html'}})
  const page = await get('/admin')
  assert.equal(page.status,200)
  assert.match(await page.text(),/id="root"/)
  assert.equal((await get('/api/admin')).status,403)
  assert.deepEqual(await (await get('/api/site')).json(),{homeId:seedBook.id,books:[seedBook]})
  const cover = await get('/photos/34.webp')
  assert.equal(cover.headers.get('content-type'),'image/webp')
  assert.deepEqual(Buffer.from(await cover.arrayBuffer()),await readFile('public/photos/34.webp'))
})
