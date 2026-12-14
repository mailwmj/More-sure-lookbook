import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createRuntime} from '../scripts/runtime.mjs'
import {seedBook} from '../src/seed.js'
import {editSite, getVersion, isPublicMedia, publicSite, readSite} from '../worker/store.js'

async function database(t) {
  const runtime = await createRuntime({persist:false, adminId:'test-admin'})
  t.after(() => runtime.dispose())
  return runtime.getD1Database('DB')
}

test('concurrent first visits initialize one publication and competing edits cannot mix', async t => {
  const db = await database(t)
  const clients = [1, 2, 3, 4]
  const visits = await Promise.all(clients.map(() => publicSite(db)))
  for (const result of visits) assert.deepEqual(result, {homeId:seedBook.id, books:[seedBook]})
  const initial = await readSite(db)
  assert.equal(initial.revision, 0)
  assert.equal(initial.books[0].history.length, 1)

  const books = clients.map(n => ({
    ...seedBook, id:'edition-' + n, music:'/media/' + crypto.randomUUID() + '.mp3',
  }))
  const outcomes = await Promise.allSettled(books.map(book =>
    editSite(db, {type:'publish', id:book.id, revision:initial.revision, book})
  ))
  assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1)
  const winner = outcomes.findIndex(result => result.status === 'fulfilled')
  for (const [i, result] of outcomes.entries()) {
    if (i !== winner) assert.equal(result.reason.status, 409)
    assert.equal(await isPublicMedia(db, books[i].music.slice(7)), i === winner)
  }
  const site = await readSite(db)
  assert.equal(site.revision, 1)
  assert.equal(site.books.length, 2)
  assert.deepEqual(site.books[0].draft, books[winner])
  assert.deepEqual((await publicSite(db)).books, [books[winner], seedBook])
})

test('drafts and restores do not replace the current publication or its history', async t => {
  const db = await database(t)
  const id = seedBook.id
  const initial = await readSite(db)
  const version = initial.books[0].history[0].id
  const book = {...seedBook, season:'Revised edition'}
  const draft = await editSite(db, {type:'save', id, book, revision:initial.revision})
  assert.deepEqual(draft.books[0].draft, book)
  assert.deepEqual((await publicSite(db)).books, [seedBook])

  const published = await editSite(db, {type:'publish', id, book, revision:draft.revision})
  assert.equal(published.books[0].history.length, 2)
  assert.deepEqual(await getVersion(db, id, published.books[0].history[0].id), book)
  assert.deepEqual(await getVersion(db, id, version), seedBook)
  await assert.rejects(getVersion(db, 'another-book', version), {status:404})
  const restored = await editSite(db, {type:'restore', id, version, revision:published.revision})
  assert.deepEqual(restored.books[0].draft, seedBook)
  assert.deepEqual(restored.books[0].published, book)
  assert.deepEqual(restored.books[0].history, published.books[0].history)
  assert.deepEqual((await publicSite(db)).books, [book])
})

test('home must be published and media stay public until the last publication drops them', async t => {
  const db = await database(t)
  const initial = await readSite(db)
  const photo = {id:crypto.randomUUID(), x:50, y:50}
  const second = structuredClone(seedBook)
  second.id = 'spring-2027'
  second.chapters[0].cover = photo
  second.gallery[0].photo = photo
  const id = second.id
  const checkPhotos = async visible => {
    assert.equal(await isPublicMedia(db, photo.id + '.webp'), visible)
    assert.equal(await isPublicMedia(db, photo.id + '-preview.webp'), visible)
  }
  const draft = await editSite(db, {type:'save', id, book:second, revision:initial.revision})
  await checkPhotos(false)
  await assert.rejects(editSite(db, {type:'home', id, revision:draft.revision}), {status:409})
  await assert.rejects(editSite(db, {type:'unpublish', id:seedBook.id, revision:draft.revision}), {status:409})
  const published = await editSite(db, {type:'publish', id, book:second, revision:draft.revision})
  await checkPhotos(true)
  const home = await editSite(db, {type:'home', id, revision:published.revision})
  assert.equal((await publicSite(db)).homeId, id)
  const shared = await editSite(db, {
    type:'publish', id:seedBook.id, book:{...second, id:seedBook.id}, revision:home.revision,
  })
  const hidden = await editSite(db, {type:'unpublish', id:seedBook.id, revision:shared.revision})
  await checkPhotos(true)
  assert.deepEqual((await publicSite(db)).books, [second])
  await editSite(db, {type:'publish', id, book:{...seedBook, id}, revision:hidden.revision})
  await checkPhotos(false)
})
