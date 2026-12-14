import React, {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {api} from './api'
import {bookIssue} from './content'

const root = createRoot(document.getElementById('root'))

async function start() {
  if (/^\/admin\/?$/.test(location.pathname)) {
    document.documentElement.lang = 'zh-CN'
    document.title = '系列管理 · MORE SURE'
    const {Admin} = await import('./admin/Admin')
    const session = await api('session',{})
    const site = session.admin ? await api('admin',{}) : null
    root.render(<StrictMode><Admin session={session} initialSite={site}/></StrictMode>)
    return
  }
  const {App} = await import('./App')
  const show = (book,books,select) => {
    const issue = bookIssue(book,true)
    if (issue) throw new Error(issue)
    document.title = book.brand + ' — ' + book.season
    root.render(<StrictMode><App key={book.id} book={book} books={books} onSelect={select}/></StrictMode>)
  }
  if (location.pathname === '/preview' && parent !== window) {
    window.addEventListener('message',event=>{
      if (event.source === parent && event.origin === location.origin && event.data?.type === 'preview') {
        show(event.data.book,[event.data.book],()=>{})
      }
    })
    parent.postMessage('preview-ready',location.origin)
    return
  }
  const {homeId,books} = await api('site',{})
  if (!Array.isArray(books) || !books.length || books.some(b=>bookIssue(b,true))) throw new Error('系列内容不完整。')
  const select = id => {
    const url = new URL(location.href)
    if (id === homeId) url.searchParams.delete('book')
    else url.searchParams.set('book',id)
    history.pushState(null,'',url)
    display()
  }
  function display() {
    const id = new URL(location.href).searchParams.get('book')
    show(books.find(b=>b.id===id) ?? books.find(b=>b.id===homeId),books,select)
  }
  window.addEventListener('popstate',display)
  display()
}

start().catch(error=>{
  root.render(<main style={{padding:'10vw'}} role="alert">{error.message} <button onClick={()=>location.reload()}>重新加载</button></main>)
})
