const originalPhotos = new Set('1 2 3 4 5 6 8 10 14 15 16 17 18 19 20 21 22 23 24 26 27 28 31 32 34 37 39 40 42 43 44 45 47 48 52 53'.split(' '))
const originalPreviews = new Set('2 4 5 8 15 17 18 20 21 23 26 27 31 34 39 40 43 52'.split(' '))
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
export const validKey = id => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(id)

export function photoUrl({id}, preview) {
  if (originalPhotos.has(id)) {
    return '/' + (preview && originalPreviews.has(id) ? 'previews' : 'photos') + '/' + id + '.webp'
  }
  return '/media/' + id + (preview ? '-preview.webp' : '.webp')
}

export function bookFiles(book) {
  const paths = new Set()
  if (book.music) paths.add(book.music)
  const photos = book.chapters.flatMap(c => [c.cover, c.postcard, ...c.images])
  for (const photo of [...photos, ...book.gallery.map(g => g.photo)]) {
    if (!photo) continue
    paths.add(photoUrl(photo, false))
    paths.add(photoUrl(photo, true))
  }
  return [...paths]
}

export function mediaNames(book) {
  return bookFiles(book).filter(p => p.startsWith('/media/')).map(p => p.slice(7))
}

function shape(obj, fields) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false
  const keys = fields.split(' ')
  return Object.keys(obj).length === keys.length && keys.every(key => Object.hasOwn(obj, key))
}

function validPhoto(p) {
  const percent = n => Number.isFinite(n) && n >= 0 && n <= 100
  return shape(p, 'id x y') && typeof p.id === 'string' &&
    (originalPhotos.has(p.id) || uuid.test(p.id)) && percent(p.x) && percent(p.y)
}

const short = s => typeof s === 'string' && s.length <= 80
const long = s => typeof s === 'string' && s.length <= 2000

export function bookIssue(book, publishing) {
  if (!shape(book, 'id brand season studio snow music chapters gallery') ||
      !validKey(book.id) || !short(book.brand) || !short(book.season) || !long(book.studio) ||
      typeof book.snow !== 'boolean' || typeof book.music !== 'string' ||
      !(book.music === '' || book.music === '/first-snow.m4a' ||
        (book.music.startsWith('/media/') && book.music.endsWith('.mp3') && uuid.test(book.music.slice(7,-4))))) {
    return '系列信息无效，请检查文字长度与配乐。'
  }
  if (!Array.isArray(book.chapters) || book.chapters.length > 30) return '每个系列最多 30 个章节。'
  if (!Array.isArray(book.gallery) || book.gallery.length > 300) return '精选画廊最多 300 张照片。'
  if (publishing && (!book.season.trim() || !book.brand.trim())) return '请填写系列名称和品牌。'
  if (publishing && !book.chapters.length) return '请先添加章节。'
  const ids = new Set()
  for (const [i, c] of book.chapters.entries()) {
    const prefix = '第 ' + (i + 1) + ' 章 · '
    if (!shape(c, 'id name template copy detail item heading cover postcard images') ||
        !validKey(c.id) || ids.has(c.id) || !['gallery', 'editorial', 'campaign'].includes(c.template) ||
        !short(c.name) || !short(c.heading) || !short(c.item) || !long(c.copy) || !long(c.detail)) {
      return prefix + '请检查章节信息和文字长度。'
    }
    ids.add(c.id)
    if (!Array.isArray(c.images) || c.images.length > 100 || !c.images.every(validPhoto)) return prefix + '请选择有效图片，最多 100 张。'
    if ([c.cover,c.postcard].some(p => p !== null && !validPhoto(p))) return prefix + '封面或明信片图片无效。'
    if (!publishing) continue
    if (!c.name.trim()) return prefix + '请填写章节名称。'
    const count = {editorial:11, campaign:10}[c.template]
    if (count && c.images.length !== count) return prefix + '当前模板需要 ' + count + ' 张图片，现有 ' + c.images.length + ' 张。也可以使用自由画廊。'
    if (!c.images.length) return prefix + '请至少添加 1 张图片。'
    if (!c.cover || !c.postcard) return prefix + '请选择封面和明信片。'
  }
  if (!book.gallery.every(g => shape(g,'chapterId photo') && ids.has(g.chapterId) && validPhoto(g.photo))) return '精选画廊中的图片或章节无效。'
  if (publishing && !book.gallery.length) return '请至少选择一张精选图片用于首页画廊。'
  return null
}
