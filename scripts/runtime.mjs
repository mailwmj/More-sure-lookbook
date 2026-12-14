import {readFile,readdir} from 'node:fs/promises'
import {build} from 'esbuild'
import {Miniflare} from 'miniflare'

export async function workerBundle() {
  const result = await build({
    entryPoints:['worker/index.js'],target:'es2022',bundle:true,format:'esm',write:false,
  })
  return result.outputFiles[0].text
}

async function migrate(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY)').run()
  for (const name of (await readdir('drizzle')).filter(f=>f.endsWith('.sql')).sort()) {
    if (await db.prepare('SELECT name FROM local_migrations WHERE name=?').bind(name).first()) continue
    const sql = await readFile('drizzle/'+name,'utf8')
    await db.batch([
      ...sql.split('--> statement-breakpoint').map(s=>db.prepare(s.trim())),
      db.prepare('INSERT INTO local_migrations(name) VALUES (?)').bind(name),
    ])
  }
}

export async function createRuntime({persist,adminId}) {
  const runtime = new Miniflare({
    modules:true,script:await workerBundle(),compatibilityDate:'2025-09-01',
    assets:{directory:'public',binding:'ASSETS',routerConfig:{has_user_worker:true,invoke_user_worker_ahead_of_assets:true}},
    d1Databases:['DB'],r2Buckets:['BUCKET'],bindings:{CMS_ADMIN_ID:adminId},
    d1Persist:persist && '.wrangler/state/d1',r2Persist:persist && '.wrangler/state/r2',
    host:'127.0.0.1',
  })
  try {
    await migrate(await runtime.getD1Database('DB'))
    return runtime
  } catch (error) {
    await runtime.dispose()
    throw error
  }
}
