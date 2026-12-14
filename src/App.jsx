import React,{useLayoutEffect,useEffect,useRef,useState} from 'react'
import {StudioMark} from './StudioMark'
import {Postcard} from './Postcard'
import {Viewer} from './Viewer'
import {body,spring,newCard,newRailMotion,paintRail} from './motion'
import Lenis from 'lenis'
import {Frame,Hero,Rail,Story,Photo,wrap,metrics} from './Editorial'
import {brand as studioBrand} from './config'
import './web.css'

const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const size=()=>({width:innerWidth,height:innerHeight})
const initial=book=>({start:null,lift:0,offset:book.gallery.length===1 ? .5 : .034,velocity:0,inertia:body(),drift:body(),target:null,rest:0,suppress:0})
function enter(m){
  if(m.start===null)m.start=performance.now()
}
function Gallery({book,motion,open,paused,setOver}){
  const single=book.gallery.length===1
  const [view,setView]=useState(size)
  const [slide,setSlide]=useState(0)
  const [,refresh]=useState(0)
  const m=motion.current
  const stage=useRef(null),track=useRef(null),base=useRef(0)
  const rail=useRef({items:[],motion:newRailMotion()})
  const px=m.offset*view.width
  useLayoutEffect(()=>{
    track.current=stage.current.querySelector('.strip')
    const old=new Map(rail.current.items.map(c=>[c.i,c]))
    rail.current.title=stage.current.querySelector('.rail h2')
    rail.current.items=Array.from(track.current.children,node=>{
      const i=Number(node.dataset.position)
      return old.get(i)??{...newCard(i),node,label:node.querySelector('.labels')}
    })
    base.current=px
    track.current.style.transform='translate3d(0,0,0)'
  })
  useEffect(()=>{
    const el=stage.current
    el.querySelectorAll('img').forEach(image=>image.decode().catch(()=>{}))
  },[])
  const clear=()=>{m.target=null}
  const point=i=>{
    if(m.drag || m.lift<1)return
    if(i!==m.target){
      m.target=i
      m.velocity*=.32
      m.goal=null
    }
  }
  const turn=d=>setSlide(s=>wrap(s+d,book.chapters.length))
  const advance=d=>{
    if(single)return
    clear()
    const step=metrics(innerWidth,innerHeight).step/innerWidth
    m.inertia.x=m.offset
    if(m.goal==null)m.inertia.v=m.velocity*60
    m.velocity=0
    m.goal=.5-(Math.round((.5-(m.goal??m.offset))/step)+d)*step
    m.rest=performance.now()+2400
  }
  useEffect(()=>{
    const resize=()=>setView(size())
    const move=e=>{
      if(!m.drag)return
      const dx=e.clientX-m.drag.x
      if(Math.abs(e.clientX-m.drag.start)>5 || Math.abs(e.clientY-m.drag.y)>6)m.drag.moved=true
      m.drag.x=e.clientX
      m.drag.dy=e.clientY-m.drag.y
      if(!m.drag.cover && !single){
        if(m.drag.moved)clear()
        m.offset+=dx/innerWidth
        const elapsed=Math.max(5,e.timeStamp-m.drag.last)
        m.velocity=m.velocity*.45+Math.max(-.045,Math.min(.045,dx/innerWidth*16.67/elapsed))*.55
        m.drag.last=e.timeStamp
      }
    }
    const release=()=>{
      if(m.drag?.moved){
        m.suppress=performance.now()+200
        const dx=m.drag.x-m.drag.start
        if(m.drag.cover){
          if(m.drag.dy<-28 && -m.drag.dy>Math.abs(dx))enter(m)
          else if(Math.abs(dx)>30)turn(dx<0?1:-1)
        }
      }
      m.drag=null
    }
    const key=e=>{
      if(paused)return
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        (m.lift===1?advance:turn)(e.key==='ArrowRight'?1:-1)
      }
      if(e.key==='ArrowDown'||e.key==='PageDown')enter(m)
      if(e.key==='Escape')clear()
    }
    const wheel=e=>{
      if(paused||e.ctrlKey)return
      if(m.lift<1){if(e.deltaY>0)enter(m);return}
      if(single)return
      clear()
      m.goal=null
      const amount=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
      m.velocity=Math.max(-.05,Math.min(.05,m.velocity-amount/innerWidth*.114))
      m.rest=performance.now()+1300
    }
    let frame,prev=performance.now()
    const still=matchMedia('(prefers-reduced-motion: reduce)')
    let lastTarget=null,lastStep=null
    const geometry={...view,...metrics(view.width,view.height)}
    const tick=now=>{
      const dt=Math.min(3,(now-prev)/16.67)
      prev=now
      if(!paused && m.start!==null && m.lift===0 && !m.animating){
        // Translate the two layers as a single sheet. Nothing in this subtree
        // needs to be reconciled while the compositor moves it.
        m.animating=true
        const el=stage.current
        const timing={duration:still.matches?0:1120,easing:'cubic-bezier(.61,.005,.18,1)',fill:'forwards'}
        if(!still.matches){
          const middle=el.clientWidth/2
          for(const item of rail.current.items){
            const center=m.offset*view.width+item.i*geometry.step
            const delay=Math.min(155,Math.abs(center-middle)/middle*132)
            item.node.animate([{translate:'0 65px'},{translate:'0 -3px',offset:.78},{translate:'0 0'}],
              {duration:760,delay:320+delay,fill:'backwards',easing:'cubic-bezier(.24,.61,.24,1)'})
          }
        }
        const move=el.animate([{transform:'translate3d(0,0,0)'},{transform:'translate3d(0,-100%,0)'}],timing)
        const drift=el.querySelector('.visual').animate([{transform:'none'},{transform:'translate3d(0,28%,0)'}],timing)
        const fade=el.querySelector('.covercopy').animate([{opacity:1},{opacity:0}],timing)
        const header=el.closest('.frame').querySelector('header')
        const shift=header.animate([{opacity:1},{opacity:0,offset:.91},{opacity:0}],timing)
        move.onfinish=()=>{
          if(!el.isConnected || motion.current!==m)return
          m.lift=1
          m.animating=false
          m.rest=performance.now()+155
          el.style.transform='none'
          el.querySelector('.content').style.transform='none'
          el.querySelector('.cover').style.visibility='hidden'
          for(const anim of [move,drift,fade,shift])anim.cancel()
          setOver(false)
          header.animate([{opacity:0},{opacity:1}],{duration:still.matches?0:210})
          refresh(n=>n+1)
        }
      }
      if(!paused && m.lift===1){
        const seconds=dt/60
        const cruising=!single && !m.drag && m.target===null && now>m.rest && !still.matches
        const speed=spring(m.drift,cruising?1:0,seconds,12,.94,still.matches)
        if(!m.drag){
          if(m.goal!=null){
            m.offset=spring(m.inertia,m.goal,seconds,13,.81,still.matches)
            if(m.offset===m.goal)m.goal=null
          }else{
            m.offset+=(m.velocity-speed*.00051)*dt
            m.velocity*=(m.target===null?.890:.72)**dt
          }
        }
        const px=m.offset*view.width
        const cell=Math.round((view.width/2-px)/geometry.step)
        if(cell!==lastStep || m.target!==lastTarget){
          lastStep=cell
          lastTarget=m.target
          refresh(n=>n+1)
        }
        paintRail(rail.current,m,geometry,seconds,still.matches)
        // The film strip has an extra image beyond each edge.
        // Only translate this layer between changes of the visible set.
        if(track.current)track.current.style.transform='translate3d('+(px-base.current)+'px,0,0)'
      }
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
    const handlers={resize,pointermove:move,pointerup:release,pointercancel:release,keydown:key,wheel}
    for(const [name,fn] of Object.entries(handlers))window.addEventListener(name,fn)
    return ()=>{
      cancelAnimationFrame(frame)
      for(const [name,fn] of Object.entries(handlers))window.removeEventListener(name,fn)
    }
  },[paused,m,setOver,view,motion,book])
  return <div className="viewport gallery" onPointerDown={e=>{
    if(e.button!==0 || e.target.closest('footer'))return
    if(m.lift===1)e.target.setPointerCapture(e.pointerId)
    m.drag={last:e.timeStamp,start:e.clientX,x:e.clientX,y:e.clientY,cover:m.lift<1}
    m.velocity=0
    m.goal=null
    if(e.pointerType!=='mouse')clear()
  }} onPointerMove={e=>{
    if(m.drag?.moved || !e.target.closest('.look'))clear()
  }} onPointerLeave={clear}>
    <div className="stage" ref={stage}>
    <div inert={m.lift<1} className="content" style={{transform:m.lift<1?'translate3d(0,100%,0)':'none'}}>
      <Rail book={book} amount={0} rise={0} {...view} phase={m.offset*view.width} live runSnow={!paused && m.lift===1} active={m.target}
        turn={advance}
        events={(i,chapter,photo)=>({
          onPointerMove:e=>{if(e.pointerType==='mouse')point(i)},
          onFocus:e=>{if(e.target.matches(':focus-visible'))point(i)},
          onBlur:clear,
          onClick:()=>{if(performance.now()>=m.suppress && m.lift===1)open(chapter,photo)}
        })}/>
    </div>
    {m.lift<1 && <Hero book={book} zoom={1} lift={m.lift} slide={slide} turn={turn}
      open={k=>{if(performance.now()>=m.suppress)open(k)}} onClick={()=>enter(m)}/>}
    </div>
  </div>
}

function Sheet({book,books,onSelect,panel,close,open,chapter}){
  const ref=useRef(null)
  useEffect(()=>{ref.current.showModal()},[])
  const index=panel==='index'
  const studio=panel==='studio'
  const items=index?book.gallery:book.chapters.map(entry=>({chapterId:entry.id,photo:entry.cover}))
  return <dialog ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="sheet">
      <button className="close pill" onClick={close}>Close</button>
      {studio && book.brand===studioBrand?<StudioMark version="full"/>:
        <h2>{studio?book.brand:index?'Index':chapter.heading||chapter.name}</h2>}
      <p>{index?book.season:studio?book.studio:chapter.detail}</p>
      {studio && books.length>1 && <div className="seasons">
        {books.map(entry=><button key={entry.id} aria-current={entry.id===book.id}
          onClick={()=>{close();onSelect(entry.id)}}>{entry.season}</button>)}
      </div>}
      <div className={'chapters '+(index?'all':'')}>{items.map(({chapterId,photo},i)=>{
        const target=book.chapters.find(entry=>entry.id===chapterId)
        return <button key={i} onClick={()=>open(target,index?photo:undefined)}>
          <Photo photo={photo} preview alt="" loading="lazy"/>
          <span>{index?String(i+1).padStart(2,'0')+' / ':''}{target.name}</span>
        </button>
      })}</div>
    </div>
  </dialog>
}
function Reading({book,story,open,more,view}){
  const scroll=useRef(null)
  useEffect(()=>{
    const wrapper=scroll.current
    wrapper.scrollTop=0
    wrapper.focus({preventScroll:true})
    if(reduced())return
    const lenis=new Lenis({wrapper,content:wrapper.firstElementChild,autoRaf:true,lerp:.114})
    return ()=>lenis.destroy()
  },[story])
  return <div ref={scroll} className="viewport scroll" tabIndex={-1}>
    <div className="story-body" key={story.chapter.id}>
      <Story view={view} book={book} chapter={story.chapter} selected={story.photo} back={()=>open(null)} more={more}/>
      <Postcard book={book} chapter={story.chapter} back={()=>open(null)}/>
    </div>
  </div>
}
export function App({book,books,onSelect}){
  const [story,setStory]=useState(null)
  const [replayId,restart]=useState(0)
  const [over,setOver]=useState(true)
  const [panel,setPanel]=useState(null)
  const [sound,setSound]=useState(false)
  const audio=useRef(null)
  const motion=useRef(initial(book)),content=useRef(null)
  const busy=useRef(false)
  async function open(chapter,photo,replay){
    setPanel(null)
    if(busy.current)return
    busy.current=true
    const el=content.current
    const duration=260
    const exit=reduced()?null:el.animate([{opacity:1},{opacity:0}],{duration,fill:'forwards'})
    if(exit)await exit.finished
    if(replay){motion.current=initial(book);restart(n=>n+1)}
    else Object.assign(motion.current,{lift:1,start:performance.now()-3500,target:null,goal:null,drag:null,velocity:0,rest:performance.now()+500})
    setOver(Boolean(replay))
    setStory(chapter?{chapter,photo}:null)
    busy.current=false
    if(exit)requestAnimationFrame(()=>{
      exit.cancel()
      el.animate([{opacity:0},{opacity:1}],{duration:duration*1.45})
    })
  }
  const act=key=>{
    if(key==='home')open(null,null,true)
    else if(key==='gallery')story?open(null):enter(motion.current)
    else if(key==='sound'){
      if(sound)audio.current.pause()
      else audio.current.play().catch(()=>setSound(false))
    }else setPanel(key)
  }
  useLayoutEffect(()=>{
    const key=e=>{if(e.key==='Escape' && !panel && story)open(null)}
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[story,panel])
  return <main className="site">
    {book.brand===studioBrand && <div hidden><StudioMark version="symbol"/></div>}
    <Frame book={book} act={act} over={over} sound={sound} detail={!!story}>
      {book.music && <audio loop ref={audio} preload="none" src={book.music} onPlay={()=>setSound(true)} onPause={()=>setSound(false)}/>}
      <div className="content" ref={content}>
        {story?<Reading book={book} view={(images,start)=>setPanel({images,start})} story={story} open={open} more={()=>setPanel('more')}/>:
          <Gallery key={replayId} {...{book,motion,open,setOver}} paused={!!panel}/>}
      </div>

      {panel?.images?<Viewer title={story.chapter.name} {...panel} close={()=>setPanel(null)}/>:panel && <Sheet {...{book,books,onSelect,panel,open}} chapter={story?.chapter} close={()=>setPanel(null)}/>}
    </Frame>
  </main>
}
