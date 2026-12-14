import React, {useEffect, useRef, useState} from 'react'
import {photoUrl} from '../content.js'
import './chapter.css'

const templates = [
  {id: 'editorial', label: '杂志 · 三图开场', count: 11},
  {id: 'campaign', label: '大片 · 单图开场', count: 10},
  {id: 'gallery', label: '自由画廊', count: null},
]
const formats = 'image/jpeg,image/png,image/webp'

function references(book) {
  return [
    ...book.chapters.flatMap(c => [c.cover, c.postcard, ...c.images]),
    ...book.gallery.map(entry => entry.photo),
  ].filter(Boolean)
}

function withChapter(book, chapterId, update) {
  return {...book, chapters: book.chapters.map(c => c.id === chapterId ? update(c) : c)}
}

function appendImages(book, chapterId, photos) {
  const next = withChapter(book, chapterId, c => ({
    ...c,
    images: [...c.images, ...photos],
    cover: c.cover ?? photos[0],
    postcard: c.postcard ?? photos[0],
  }))
  if (book.gallery.length < 300 && !book.gallery.some(entry => entry.chapterId === chapterId)) {
    next.gallery = [...book.gallery, {chapterId, photo: photos[0]}]
  }
  return next
}

function applyPhoto(book, chapterId, target, photo, sync) {
  const {field, index, original} = target
  if (field === 'images' && !original) return appendImages(book, chapterId, [photo])
  if (field === 'gallery' && !original) {
    return {...book, gallery: [...book.gallery, {chapterId, photo}]}
  }
  // Other placements keep their own crop, even when replacing the underlying file.
  const replace = (current, selected) => {
    if (selected) return photo
    if (sync && current?.id === original.id) return {...current, id: photo.id}
    return current
  }
  return {
    ...book,
    chapters: book.chapters.map(c => ({
      ...c,
      cover: replace(c.cover, c.id === chapterId && field === 'cover'),
      postcard: replace(c.postcard, c.id === chapterId && field === 'postcard'),
      images: c.images.map((p, i) => replace(p, c.id === chapterId && field === 'images' && i === index)),
    })),
    gallery: book.gallery.map((entry, i) => ({
      ...entry, photo: replace(entry.photo, field === 'gallery' && i === index),
    })),
  }
}

function Thumb({photo}) {
  return <img draggable={false} loading="lazy" src={photoUrl(photo, true)} alt=""
    style={{objectPosition: photo.x + '% ' + photo.y + '%'}}/>
}

function SortablePhotos({items, label, edit, change, disabled}) {
  const dragging = useRef(null)
  const [over, setOver] = useState(null)
  function move(from, to) {
    if (from === to || disabled) return
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    change(next)
  }
  function reset() {
    dragging.current = null
    setOver(null)
  }
  return <div className="ce-grid">
    {items.map((item, i) => {
      const photo = item.photo ?? item
      const title = label + ' ' + String(i + 1).padStart(2, '0')
      return <div key={i} className={'ce-tile' + (over === i ? ' ce-over' : '')}
        draggable={!disabled}
        onDragStart={event => {
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData('text/plain', title)
          dragging.current = i
        }}
        onDragOver={event => {
          if (dragging.current === null) return
          event.preventDefault()
          setOver(i)
        }}
        onDragEnd={reset}
        onDrop={event => {
          if (dragging.current === null) return
          event.preventDefault()
          move(dragging.current, i)
          reset()
        }}>
        <button type="button" className="ce-tile-photo" aria-label={'编辑' + title} onClick={() => edit(i, title)}>
          <Thumb photo={photo}/>
          <span>{String(i + 1).padStart(2, '0')}</span>
        </button>
        {item.caption && <div className="ce-caption" title={item.caption}>{item.caption}</div>}
        <div className="ce-controls">
          <button type="button" disabled={i === 0} aria-label={'前移' + title} onClick={() => move(i, i - 1)}>←</button>
          <button type="button" disabled={i === items.length - 1} aria-label={'后移' + title} onClick={() => move(i, i + 1)}>→</button>
          <button type="button" aria-label={'移除' + title} title="只移除此位置的图片"
            onClick={() => change(items.filter((_, j) => i !== j))}>×</button>
        </div>
      </div>
    })}
  </div>
}

function FocusPicker({photo, select}) {
  const adjust = (x, y) => select({
    ...photo,
    x: Math.max(0, Math.min(100, Math.round(x))),
    y: Math.max(0, Math.min(100, Math.round(y))),
  })
  return <div className="ce-focus">
    <button type="button" aria-label="点击图片或使用方向键调整焦点"
      onClick={event => {
        if (!event.detail) return
        const rect = event.currentTarget.getBoundingClientRect()
        adjust((event.clientX - rect.left) * 100 / rect.width, (event.clientY - rect.top) * 100 / rect.height)
      }}
      onKeyDown={event => {
        const delta = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[event.key]
        if (!delta) return
        event.preventDefault()
        adjust(photo.x + delta[0], photo.y + delta[1])
      }}>
      <img src={photoUrl(photo, false)} alt="调整裁切焦点" draggable={false}/>
      <span style={{left: photo.x + '%', top: photo.y + '%'}}/>
    </button>
    <p aria-live="polite">点击主体设置裁切焦点 · {photo.x}% / {photo.y}%</p>
  </div>
}

function PhotoDialog({target, source, library, close, apply, upload, busy, error, clearError}) {
  const dialog = useRef(null)
  const input = useRef(null)
  const [photo, select] = useState(target.original)
  const [sync, setSync] = useState(false)
  const [choosing, choose] = useState(!photo)
  const count = source.filter(p => p.id === target.original?.id).length
  const replaceMany = count > 1 && target.original.id !== photo.id
  useEffect(() => {
    const node = dialog.current
    node.showModal()
    return () => node.close()
  }, [])
  function pick(p) {
    clearError()
    select(p)
    setSync(false)
    choose(false)
  }
  return <dialog ref={dialog} className="ce-dialog" aria-label={target.title}
    onCancel={event => {event.preventDefault(); if (!busy) close()}}>
    <fieldset disabled={busy}>
      <div className="ce-row">
        <strong>{target.title}</strong>
        <button type="button" className="ce-button" onClick={close}>取消</button>
      </div>
      {choosing ? <div className="ce-library">
        <p>从本系列选图，或上传一张新照片。</p>
        <div className="ce-grid">
          {library.map((p, i) =>
            <button key={p.id} type="button" aria-label={'选用照片 ' + (i + 1)}
              onClick={() => pick(p)} className="ce-tile-photo"><Thumb photo={p}/></button>)}
        </div>
      </div> : <FocusPicker photo={photo} select={select}/>}
      {replaceMany && !choosing && <label className="ce-check">
        <input type="checkbox" checked={sync} onChange={event => setSync(event.target.checked)}/>
        同时替换本系列中使用原图的全部 {count} 处，其他位置保留各自焦点
      </label>}
      {error && <p className="ce-error" role="alert">{error}</p>}
      <div className="ce-row">
        <div className="ce-actions">
          <input type="file" hidden ref={input} accept={formats} onChange={async event => {
            const file = event.target.files[0]
            event.target.value = ''
            if (file) await upload([file], photos => pick(photos[0]))
          }}/>
          <button type="button" className="ce-button" onClick={() => input.current.click()}>
            {busy ? '上传中…' : '上传新图'}
          </button>
          {photo && <button type="button" className="ce-button" onClick={() => choose(!choosing)}>
            {choosing ? '返回' : '从图库更换'}
          </button>}
        </div>
        {!choosing && <button type="button" className="ce-button ce-primary" onClick={() => apply(photo, sync)}>应用</button>}
      </div>
    </fieldset>
  </dialog>
}

export function ChapterEditor({book, chapterId, onChange, upload, onUploading, disabled}) {
  const chapter = book.chapters.find(c => c.id === chapterId)
  const input = useRef(null)
  const [target, setTarget] = useState(null)
  // Keep removed photos available for reselection while editing this book.
  const [recent, setRecent] = useState(() => references(book))
  const [error, setError] = useState('')
  const [progress, setProgress] = useState('')
  const busy = !!progress || disabled
  const template = templates.find(t => t.id === chapter.template)
  const patch = fields => onChange(withChapter(book, chapterId, c => ({...c, ...fields})))
  const open = (field, index, original, title) => {
    setError('')
    setTarget({field, index, original, title})
  }
  const source = references(book)
  const library = [...new Map([...recent, ...source].map(p => [p.id, p])).values()]
  const gallery = book.gallery.map(entry => ({
    ...entry, caption: book.chapters.find(c => c.id === entry.chapterId).name || '未命名章节',
  }))
  async function uploadFiles(files, receive) {
    setError('')
    onUploading(true)
    const photos = []
    try {
      for (const file of files) {
        setProgress('正在上传 ' + (photos.length + 1) + ' / ' + files.length)
        photos.push(await upload(file))
      }
    } catch (reason) {
      const remaining = files.length - photos.length - 1
      const progress = files.length > 1 ? '已完成 ' + photos.length + ' 张。' : ''
      const skipped = remaining ? '后续 ' + remaining + ' 张尚未上传。' : ''
      setError(files[photos.length].name + ' 上传失败。' + reason.message + progress + skipped)
    } finally {
      setProgress('')
      onUploading(false)
    }
    if (photos.length) {
      setRecent(list => [...photos, ...list])
      receive(photos)
    }
  }
  function add(files) {
    if (!files.length || busy) return
    if (chapter.images.length + files.length > 100) {
      setError('每个章节最多 100 张，请减少本次上传的数量。')
      return
    }
    return uploadFiles(files, photos => onChange(current => appendImages(current, chapterId, photos)))
  }
  const missing = template.count - chapter.images.length
  return <div className="ce">
    <fieldset disabled={busy}>
      <label className="ce-field">章节名称
        <input value={chapter.name} maxLength={80} placeholder="例如 First Snow"
          onChange={event => patch({name: event.target.value})}/>
      </label>
      <div className="ce-templates">
        {templates.map(t => <button key={t.id} type="button" aria-pressed={chapter.template === t.id}
          onClick={() => patch({template: t.id})}>
          <span className={'ce-layout ce-' + t.id} aria-hidden="true"><i/><i/><i/></span>
          <span>{t.label}<small>{t.count ? t.count + ' 张' : '1 – 100 张'}</small></span>
        </button>)}
      </div>
      <section>
        <div className="ce-row">
          <strong>章节图片 · {chapter.images.length}</strong>
          <div className="ce-actions">
            <input ref={input} type="file" hidden multiple accept={formats} onChange={event => {
              const files = Array.from(event.target.files)
              event.target.value = ''
              add(files)
            }}/>
            <button type="button" className="ce-button" disabled={chapter.images.length >= 100}
              onClick={() => open('images', null, null, '添加章节图片')}>从图库添加</button>
            <button type="button" className="ce-button ce-primary" disabled={chapter.images.length >= 100}
              onClick={() => input.current.click()}>＋ 批量上传</button>
          </div>
        </div>
        <p>点击换图或调整焦点，拖动或用箭头排序。支持 JPG、PNG、WebP，单张最大 30 MB。</p>
        {template.count && missing !== 0 && <p className="ce-error">
          此模板需 {template.count} 张，发布前请{missing > 0 ? '补充' : '移除'} {Math.abs(missing)} 张，或改用自由画廊。
        </p>}
        <div className="ce-drop"
          onDragOver={event => {if (event.dataTransfer.types.includes('Files')) event.preventDefault()}}
          onDrop={event => {event.preventDefault(); add(Array.from(event.dataTransfer.files))}}>
          {chapter.images.length
            ? <SortablePhotos items={chapter.images} label="章节图片" disabled={busy}
                edit={(i, title) => open('images', i, chapter.images[i], title)}
                change={images => patch({images})}/>
            : <button type="button" className="ce-empty" onClick={() => input.current.click()}>
                拖入照片或点击上传，首张照片将用于空缺的封面、明信片和精选。
              </button>}
        </div>
      </section>
      <section className="ce-features">
        {['cover', 'postcard'].map(field => {
          const label = field === 'cover' ? '章节封面' : '明信片配图'
          return <button key={field} type="button" onClick={() => open(field, null, chapter[field], label)}>
            <span>{chapter[field] ? <Thumb photo={chapter[field]}/> : '＋'}</span>
            <strong>{label}</strong>
            <small>{chapter[field] ? '换图 / 调整焦点' : '选择照片'}</small>
          </button>
        })}
      </section>
      <section className="ce-copy">
        <label className="ce-field">章节简介
          <textarea rows={3} maxLength={2000} value={chapter.copy} onChange={event => patch({copy: event.target.value})}/>
        </label>
        <label className="ce-field">小标题
          <input value={chapter.heading} maxLength={80} onChange={event => patch({heading: event.target.value})}/>
        </label>
        {chapter.template === 'campaign' && <label className="ce-field">单品名称
          <input value={chapter.item} maxLength={80} onChange={event => patch({item: event.target.value})}/>
        </label>}
        <label className="ce-field">详细文案
          <textarea rows={3} maxLength={2000} value={chapter.detail} onChange={event => patch({detail: event.target.value})}/>
        </label>
      </section>
      <section>
        <div className="ce-row">
          <strong>系列精选 · {gallery.length}</strong>
          <button type="button" className="ce-button" disabled={gallery.length >= 300}
            onClick={() => open('gallery', null, null, '为当前章节添加精选')}>＋ 添加本章精选</button>
        </div>
        <p>这里决定整个系列的横向画廊和 Index 顺序，点击照片可换图，移除精选会保留章节正文。</p>
        <SortablePhotos items={gallery} label="系列精选" disabled={busy}
          edit={(i, title) => open('gallery', i, gallery[i].photo, title + ' · ' + gallery[i].caption)}
          change={items => onChange({...book, gallery: items.map(({chapterId, photo}) => ({chapterId, photo}))})}/>
      </section>
    </fieldset>
    {!target && progress && <div className="ce-notice" role="status">{progress}</div>}
    {!target && error && <div className="ce-notice" role="alert">{error}
      <button type="button" className="ce-button" onClick={() => setError('')}>知道了</button>
    </div>}
    {target && <PhotoDialog target={target} source={source} library={library} upload={uploadFiles}
      error={error} clearError={() => setError('')} close={() => {setTarget(null); setError('')}} busy={busy}
      apply={(photo, sync) => {
        onChange(applyPhoto(book, chapterId, target, photo, sync))
        setTarget(null)
      }}/>}
  </div>
}
