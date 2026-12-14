import {seedBook} from '../src/seed.js'
import {mediaNames} from '../src/content.js'
import {HttpError} from './error.js'

function initialize(db) {
  const version = crypto.randomUUID()
  const content = JSON.stringify(seedBook)
  // A second first-time visitor may have initialized the site before this batch.
  const empty = 'WHERE NOT EXISTS (SELECT 1 FROM cms_site)'
  return [
    db.prepare(`INSERT INTO cms_versions (id, book_id, published_at, content)
      SELECT ?, ?, ?, ? ${empty}`).bind(version, seedBook.id, new Date().toISOString(), content),
    db.prepare(`INSERT INTO cms_books (id, draft, version_id)
      SELECT ?, ?, ? ${empty}`).bind(seedBook.id, content, version),
    db.prepare(`INSERT INTO cms_site (singleton, revision, home_id)
      SELECT 1, 0, ? ${empty}`).bind(seedBook.id),
  ]
}

async function snapshot(db, writes, queries) {
  const reads = [db.prepare('SELECT home_id AS homeId, revision FROM cms_site'), ...queries]
  let results = await db.batch([...writes, ...reads])
  if (writes.length && results[writes.length - 1].meta.changes !== 1) throw conflict()
  if (!results[writes.length].results.length) {
    results = await db.batch([...initialize(db), ...reads])
  }
  const [site, ...rows] = results.slice(-reads.length)
  return [site.results[0], ...rows.map(row => row.results)]
}

export async function publicSite(db) {
  const [{homeId}, books] = await snapshot(db, [], [
    db.prepare(`SELECT v.content FROM cms_books b JOIN cms_versions v ON b.version_id = v.id
      ORDER BY b.rowid DESC`),
  ])
  return {homeId, books: books.map(row => JSON.parse(row.content))}
}

export async function readSite(db) {
  return adminSnapshot(db, [])
}

async function adminSnapshot(db, writes) {
  const [site, books, versions] = await snapshot(db, writes, [
    db.prepare(`SELECT b.id, b.draft, v.content FROM cms_books b
      LEFT JOIN cms_versions v ON b.version_id = v.id ORDER BY b.rowid DESC`),
    db.prepare('SELECT id, book_id, published_at FROM cms_versions ORDER BY rowid DESC'),
  ])
  const entries = new Map(books.map(row => [row.id, {
    draft: JSON.parse(row.draft),
    published: row.content === null ? null : JSON.parse(row.content),
    history: [],
  }]))
  for (const row of versions) {
    entries.get(row.book_id).history.push({id: row.id, at: row.published_at})
  }
  return {...site, books: [...entries.values()]}
}

export async function isPublicMedia(db, filename) {
  const match = await db.prepare('SELECT 1 FROM cms_public_media WHERE filename = ? LIMIT 1')
    .bind(filename).first()
  return match !== null
}

export async function getVersion(db, id, version) {
  const row = await db.prepare('SELECT content FROM cms_versions WHERE book_id = ? AND id = ?')
    .bind(id, version).first()
  if (!row) throw new HttpError(404, '此系列没有这个历史版本。')
  return JSON.parse(row.content)
}

function conflict() {
  return new HttpError(409, '网站已在其他页面更新。请保留本次修改，刷新后再试。')
}

export async function editSite(db, action) {
  const {type, revision, id, book} = action
  const [site, [current]] = await snapshot(db, [], [
    db.prepare('SELECT version_id FROM cms_books WHERE id = ?').bind(id),
  ])
  if (site.revision !== revision) throw conflict()

  // D1 serializes the entire batch. Guard every write, advancing the revision
  // last, so a competing edit between the read and the batch changes no rows.
  const guard = '(SELECT revision FROM cms_site) = ?'
  const writes = []
  const write = (sql, ...params) => writes.push(db.prepare(sql).bind(...params, revision))
  let homeId = site.homeId

  if (type === 'save' || type === 'publish') {
    if (book.id !== id) throw new HttpError(400, '系列编号不一致。')
    const content = JSON.stringify(book)
    let version = current?.version_id ?? null
    if (type === 'publish') {
      version = crypto.randomUUID()
      write(`INSERT INTO cms_versions (id, book_id, published_at, content)
        SELECT ?, ?, ?, ? WHERE ${guard}`, version, id, new Date().toISOString(), content)
    }
    write(`INSERT INTO cms_books (id, draft, version_id)
      SELECT ?, ?, ? WHERE ${guard}
      ON CONFLICT(id) DO UPDATE SET draft = excluded.draft, version_id = excluded.version_id`,
      id, content, version)
  } else if (type === 'restore') {
    const past = await getVersion(db, id, action.version)
    write(`UPDATE cms_books SET draft = ? WHERE id = ? AND ${guard}`, JSON.stringify(past), id)
  } else if (type === 'unpublish' || type === 'home') {
    if (!current?.version_id) throw new HttpError(409, '此系列尚未发布。')
    if (type === 'home') homeId = id
    else {
      if (id === homeId) throw new HttpError(409, '请先将其他已发布的系列设为首页。')
      write(`UPDATE cms_books SET version_id = NULL WHERE id = ? AND ${guard}`, id)
    }
  } else {
    throw new HttpError(400, '无法识别此操作。')
  }

  if (type === 'publish' || type === 'unpublish') {
    write(`DELETE FROM cms_public_media WHERE book_id = ? AND ${guard}`, id)
    if (type === 'publish') {
      write(`INSERT INTO cms_public_media (filename, book_id)
        SELECT value, ? FROM json_each(?) WHERE ${guard}`, id, JSON.stringify(mediaNames(book)))
    }
  }
  write('UPDATE cms_site SET revision = revision + 1, home_id = ? WHERE revision = ?', homeId)
  return adminSnapshot(db, writes)
}
