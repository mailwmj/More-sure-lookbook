import React,{useEffect,useRef,useState} from 'react'
import {api} from '../api'
import {bookIssue,photoUrl} from '../content'
import {uploadPhoto,uploadMusic,backup} from './files'
import {ChapterEditor} from './ChapterEditor'
import '@fontsource-variable/outfit'
import '@fontsource/cormorant-garamond/latin-400.css'
import './admin.css'

const emptyChapter = () => ({
  id:crypto.randomUUID(),name:'',template:'gallery',copy:'',detail:'',item:'',heading:'',
  cover:null,postcard:null,images:[],
})
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b)
const signOut = '/signout-with-chatgpt?return_to=%2Fadmin'

function PasswordLogin() {
  const [error,setError] = useState('')
  const [pending,setPending] = useState(false)
  async function login(event) {
    event.preventDefault()
    const credentials = Object.fromEntries(new FormData(event.currentTarget))
    setPending(true)
    setError('')
    try {
      await api('login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(credentials)})
      location.reload()
    } catch (reason) {
      setError(reason.message)
      setPending(false)
    }
  }
  return <form onSubmit={login}>
    <label>管理员账号<input name="username" autoComplete="username" required maxLength={80}/></label>
    <label>密码<input type="password" name="password" autoComplete="current-password" required maxLength={256}/></label>
    {error && <p role="alert">{error}</p>}
    <button disabled={pending} className="btn dark">{pending?'正在登录…':'管理员登录'}</button>
  </form>
}

function Login({user,passwordLogin}) {
  return <main className="login">
    <img src="/photos/34.webp" alt=""/>
    <div>
      <strong className="mark">MORE SURE</strong>
      <h1>Lookbook Studio</h1>
      {passwordLogin ? <PasswordLogin/> : user ? <>
        <p>此账号没有管理权限。请将下方账号 ID 提供给网站维护者。</p>
        <code>{user}</code><a className="btn" href={signOut} target="_top">切换账号</a>
      </> : <>
        <p>管理系列、照片与发布版本</p>
        <a className="btn dark" href="/signin-with-chatgpt?return_to=%2Fadmin" target="_top">管理员登录</a>
      </>}
      <a className="quiet" href="/">浏览网站</a>
    </div>
  </main>
}

function Preview({book,close}) {
  const frame = useRef(null)
  const dialog = useRef(null)
  const [mobile,setMobile] = useState(false)
  useEffect(()=>{
    function ready(event) {
      if (event.origin === location.origin && event.source === frame.current.contentWindow && event.data === 'preview-ready') {
        event.source.postMessage({type:'preview',book},location.origin)
      }
    }
    window.addEventListener('message',ready)
    dialog.current.showModal()
    return ()=>window.removeEventListener('message',ready)
  },[book])
  return <dialog ref={dialog} className="preview" onCancel={close}>
    <div className="tools">
      <button className="btn" aria-pressed={!mobile} onClick={()=>setMobile(false)}>电脑</button>
      <button className="btn" aria-pressed={mobile} onClick={()=>setMobile(true)}>手机</button>
      <button className="btn dark" onClick={close}>退出预览</button>
    </div>
    <iframe ref={frame} title="系列预览" className={mobile?'phone':''} src="/preview"/>
  </dialog>
}

function Library({site,edit,change,exportAll,logout}) {
  const home = site.books.find(b=>b.draft.id === site.homeId)
  const list = [home,...site.books.filter(b=>b!==home)]
  function create() {
    edit({id:crypto.randomUUID(),brand:home.draft.brand,season:'',studio:'',snow:false,music:'',
      chapters:[emptyChapter()],gallery:[]})
  }
  return <>
    <div className="bar">
      <strong className="mark">MORE SURE</strong>
      <div className="tools">
        <a href="/" target="_blank" rel="noreferrer">浏览网站</a>
        <button onClick={exportAll}>导出备份</button>
        {logout ? <button onClick={logout}>退出</button> : <a href={signOut} target="_top">退出</a>}
      </div>
    </div>
    <div className="library">
      <div className="row intro">
        <div><h1>Lookbooks</h1><p>系列管理 · {site.books.length} 个系列</p></div>
        <button className="btn dark" onClick={create}>＋ 新建系列</button>
      </div>
      {list.map(({draft,history,published})=>{
        const isHome = draft.id === site.homeId
        const cover = draft.chapters[0]?.cover
        return <article className="entry" key={draft.id}>
          <button className="art" aria-label={'编辑 '+draft.season} onClick={()=>edit(draft)}>
            {cover ? <img src={photoUrl(cover,!isHome)} style={{objectPosition:cover.x+'% '+cover.y+'%'}} alt=""/> : '暂无封面'}
          </button>
          <div className="info">
            <div className="tags">
              {isHome && <span>首页</span>}
              <span>{published ? '已发布' : history.length ? '已下架' : '草稿'}</span>
              {published && !same(draft,published) && <span>有未发布的修改</span>}
            </div>
            <h2>{draft.season || '未命名系列'}</h2>
            <p>{draft.chapters.length} 个章节　/　{draft.gallery.length} 张精选</p>
            <div className="strip">
              {draft.chapters.slice(0,6).map(c=>c.cover && <img key={c.id} src={photoUrl(c.cover,true)} alt={c.name} title={c.name}/>)}
            </div>
            <div className="tools">
              <button className="btn dark" onClick={()=>edit(draft)}>编辑</button>
              <button className="btn" onClick={()=>edit({...draft,id:crypto.randomUUID(),season:(draft.season.slice(0,75)+' 副本').trim()})}>复制</button>
              {published && !isHome && <>
                <button className="btn" onClick={()=>change('home',draft,null)}>设为首页</button>
                <button className="quiet" onClick={()=>change('unpublish',draft,null)}>下架</button>
              </>}
            </div>
          </div>
        </article>
      })}
    </div>
  </>
}

function Settings({book,update,upload,history,restore,startChapter}) {
  return <div className="settings">
    <h2>系列设置</h2>
    <label>系列名称 / 季节年份
      <input maxLength={80} placeholder="例如 Spring / Summer 2027" value={book.season} onChange={e=>update({season:e.target.value})}/>
    </label>
    <label>品牌名称
      <input maxLength={80} value={book.brand} onChange={e=>update({brand:e.target.value})}/>
    </label>
    <label>Studio 介绍
      <textarea maxLength={2000} rows={4} value={book.studio} onChange={e=>update({studio:e.target.value})}/>
    </label>
    <label><input type="checkbox" checked={book.snow} onChange={e=>update({snow:e.target.checked})}/> 画廊飘雪效果</label>
    <div className="tools">
      配乐
      <button className="btn" aria-pressed={!book.music} onClick={()=>update({music:''})}>无</button>
      <button className="btn" aria-pressed={book.music==='/first-snow.m4a'} onClick={()=>update({music:'/first-snow.m4a'})}>First Snow</button>
      <label className="btn">上传 MP3
        <input hidden type="file" accept="audio/mpeg,.mp3" onChange={e=>{
          const file = e.target.files[0]
          e.target.value = ''
          if (file) upload(file)
        }}/>
      </label>
      <small>最大 20 MB</small>
    </div>
    {book.music && <audio controls preload="none" src={book.music}/>}
    {!history.length && <div className="row">
      <p>第一章的封面会作为系列首图。可随时保存草稿。</p>
      <button className="btn dark" onClick={startChapter}>编辑第一章</button>
    </div>}
    {!!history.length && <section className="history">
      <h3>发布历史</h3><p>恢复会替换当前草稿，重新发布后访客才能看到。</p>
      {history.map(v=><div className="row" key={v.id}>
        <time>{new Date(v.at).toLocaleString('zh-CN',{hour12:false})}</time>
        <button className="btn" onClick={()=>restore(v.id)}>恢复为草稿</button>
      </div>)}
    </section>}
  </div>
}

function Editor({book,setBook,chapterId,select,change,history,upload,leave,dirty,preview,onUploading,disabled}) {
  const chapter = book.chapters.find(c=>c.id === chapterId)
  const index = book.chapters.indexOf(chapter)
  function update(fields) {
    setBook({...book,...fields})
  }
  function add() {
    const c = emptyChapter()
    update({chapters:[...book.chapters,c]})
    select(c.id)
  }
  function remove() {
    if (!confirm('从草稿移除此章节及对应的精选照片？')) return
    update({chapters:book.chapters.filter(c=>c!==chapter),gallery:book.gallery.filter(g=>g.chapterId!==chapterId)})
    select(null)
  }
  function move(delta) {
    const chapters = book.chapters.slice()
    chapters.splice(index,1)
    chapters.splice(index+delta,0,chapter)
    update({chapters})
  }
  return <>
    <div className="bar sticky">
      <button className="back" onClick={leave}>全部系列</button>
      <div className="tools">
        <small>{dirty?'未保存':'已保存'}</small>
        <button className="btn" onClick={()=>change('save',book,null)}>保存草稿</button>
        <button className="btn" onClick={preview}>预览</button>
        <button className="btn dark" onClick={()=>change('publish',book,null)}>发布</button>
      </div>
    </div>
    <div className="workspace">
      <aside>
        <h2>{book.season || '新系列'}</h2>
        <button aria-pressed={!chapter} onClick={()=>select(null)}>系列设置与历史</button>
        <h3>章节 · {book.chapters.length}</h3>
        {book.chapters.map((c,i)=><button key={c.id} aria-pressed={c===chapter} onClick={()=>select(c.id)}>
          {c.cover ? <img src={photoUrl(c.cover,true)} alt=""/> : <b aria-hidden="true">{i+1}</b>}
          {c.name || '未命名章节'}
        </button>)}
        <button disabled={book.chapters.length>=30} onClick={add}>＋ 添加章节</button>
      </aside>
      <div className="panel">
        {chapter ? <>
          <div className="row chapterbar">
            <h3>章节 {index+1}</h3>
            <div className="tools">
              <button disabled={!index} onClick={()=>move(-1)}>上移</button>
              <button disabled={index===book.chapters.length-1} onClick={()=>move(1)}>下移</button>
              <button onClick={remove}>移除章节</button>
            </div>
          </div>
          <ChapterEditor book={book} chapterId={chapterId} onChange={setBook} upload={uploadPhoto} onUploading={onUploading} disabled={disabled}/>
        </> : <Settings book={book} update={update} history={history} upload={upload}
          startChapter={()=>book.chapters.length ? select(book.chapters[0].id) : add()}
          restore={id=>change('restore',book,id)}/>}
      </div>
    </div>
  </>
}

export function Admin({session,initialSite}) {
  const [site,setSite] = useState(initialSite)
  const [book,setBook] = useState(null)
  const [chapterId,setChapter] = useState(null)
  const [busy,setBusy] = useState(false)
  const [uploading,setUploading] = useState(false)
  const [notice,tell] = useState(null)
  const [preview,setPreview] = useState(false)
  const entry = site?.books.find(b=>b.draft.id === book?.id)
  const dirty = !!book && !same(book,entry?.draft)
  useEffect(()=>{
    if (!dirty && !uploading) return
    const warn = event=>{event.preventDefault(); event.returnValue = true}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty,uploading])
  useEffect(()=>{
    if (!notice || notice.error || busy) return
    const timer = setTimeout(()=>tell(null),3200)
    return ()=>clearTimeout(timer)
  },[notice,busy])
  if (!session.admin) return <Login user={session.user} passwordLogin={session.passwordLogin}/>
  const logout = session.passwordLogin ? ()=>perform(async()=>{
    await api('logout',{method:'POST',body:'{}'})
    location.reload()
  }) : null
  function select(id) {
    setChapter(id)
    tell(null)
    window.scrollTo(0,0)
  }
  function edit(value) {
    setBook(value)
    select(null)
  }
  async function perform(job) {
    setBusy(true)
    tell(null)
    try {
      await job()
    } catch (error) {
      tell({error:true,text:error.message})
    } finally {
      setBusy(false)
    }
  }
  async function change(type,target,version) {
    const issue = ['save','publish'].includes(type) && bookIssue(target,type==='publish')
    if (issue) return tell({error:true,text:issue})
    const question = {
      publish:'确认发布此系列？访客将立即看到本次更新。',
      restore:'恢复会替换当前草稿及未保存的修改，确认继续？',
      home:'将此系列的已发布版本设为网站首页？',
      unpublish:'确认下架此系列？草稿和发布历史都会保留。',
    }[type]
    if (question && !confirm(question)) return
    await perform(async()=>{
      const payload = {type,revision:site.revision,id:target.id}
      if (type==='save' || type==='publish') payload.book = target
      if (version) payload.version = version
      const next = await api('admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
      setSite(next)
      if (book) setBook(next.books.find(b=>b.draft.id===target.id).draft)
      tell({text:{save:'草稿已保存',publish:'已发布，可在网站 Studio 中查看',restore:'已恢复至草稿，请预览后再发布',home:'首页已更新',unpublish:'系列已下架'}[type]})
    })
  }
  return <main className="cms">
    <fieldset className="shell" disabled={busy || uploading}>
      {book ?
        <Editor {...{book,setBook,chapterId,select,change,dirty}} history={entry?.history ?? []}
          disabled={busy} onUploading={setUploading}
          leave={()=>{if (!dirty || confirm('尚有未保存的修改。放弃修改并返回？')) edit(null)}}
          upload={file=>perform(async()=>{
            const {music} = await uploadMusic(file)
            setBook(prev=>({...prev,music}))
          })}
          preview={()=>{
            const issue = bookIssue(book,true)
            if (issue) tell({error:true,text:issue})
            else setPreview(true)
          }}/> :
        <Library {...{site,edit,change,logout}} exportAll={()=>perform(async()=>{
          await backup(site,text=>tell({text}))
          tell({text:'备份已生成'})
        })}/>}
    </fieldset>
    {notice && <div className="toast" role={notice.error?'alert':'status'}>
      {notice.text} <button onClick={()=>tell(null)} aria-label="关闭提示">×</button>
    </div>}
    {preview && <Preview book={book} close={()=>setPreview(false)}/>}
  </main>
}
