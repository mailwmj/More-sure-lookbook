import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync,readdirSync} from 'node:fs'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'

function transaction(db,job) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = job()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

function migrate(db) {
  const dir = new URL('../drizzle/',import.meta.url)
  db.exec('CREATE TABLE IF NOT EXISTS migrations(name TEXT PRIMARY KEY)')
  for (const name of readdirSync(dir).filter(n=>n.endsWith('.sql')).sort()) {
    transaction(db,()=>{
      if (db.prepare('SELECT name FROM migrations WHERE name=?').get(name)) return
      db.exec(readFileSync(new URL(name,dir),'utf8'))
      db.prepare('INSERT INTO migrations(name) VALUES (?)').run(name)
    })
  }
}

// Match the prepared statement and atomic batch interface used by the shared store.
function query(statement,params) {
  return {
    bind:(...values)=>query(statement,values),
    first:()=>statement.get(...params) ?? null,
    execute:()=>statement.columns().length
      ? {results:statement.all(...params)}
      : {meta:statement.run(...params)},
  }
}

export function openStorage(directory) {
  const media = join(directory,'media')
  mkdirSync(media,{recursive:true,mode:0o700})
  const db = new DatabaseSync(join(directory,'site.sqlite'))
  try {
    db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000')
    migrate(db)
  } catch (error) {
    db.close()
    throw error
  }
  return {
    DB:{
      prepare:sql=>query(db.prepare(sql),[]),
      batch:statements=>transaction(db,()=>statements.map(s=>s.execute())),
    },
    BUCKET:{
      put:(name,bytes)=>writeFile(join(media,name),bytes,{flag:'wx',mode:0o600}),
      async get(name) {
        try {
          const body = await readFile(join(media,name))
          return {body,size:body.length}
        } catch (error) {
          if (error.code === 'ENOENT') return null
          throw error
        }
      },
    },
    close:()=>db.close(),
  }
}
