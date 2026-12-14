import React, {useContext} from 'react'
import {Snow} from './Snow'
import {StudioMark} from './StudioMark'
import {brand as studioBrand} from './config'
import {photoUrl} from './content.js'
import {ImageSource} from './source'
import '@fontsource-variable/outfit'
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-400-italic.css'
import {ArrowDown} from '@phosphor-icons/react/dist/csr/ArrowDown'
import {ArrowUpRight} from '@phosphor-icons/react/dist/csr/ArrowUpRight'
import {ArrowLeft} from '@phosphor-icons/react/dist/csr/ArrowLeft'
import {ArrowRight} from '@phosphor-icons/react/dist/csr/ArrowRight'
import {Waveform} from '@phosphor-icons/react/dist/csr/Waveform'
import {SquaresFour} from '@phosphor-icons/react/dist/csr/SquaresFour'
import './styles.css'

export function Photo({photo,alt,preview,inspect,loading,fetchPriority}) {
  const {Tag,url}=useContext(ImageSource)
  const path=photoUrl(photo,preview===true && Tag==='img')
  return <Tag draggable={false} src={url(path.slice(1))} loading={loading} fetchPriority={fetchPriority}
    role={inspect?"button":undefined} tabIndex={inspect?0:undefined} onClick={inspect}
    onKeyDown={e=>{if(inspect && (e.key==="Enter"||e.key===" ")){e.preventDefault();inspect()}}}
    style={{objectPosition:photo.x+'% '+photo.y+'%'}} alt={alt}/>
}

export const wrap=(i,n)=>((i%n)+n)%n
const num=n=>String(n).padStart(2,'0')
function Title({text}){
  const split=text.lastIndexOf(' ')
  return split<0?text:<>{text.slice(0,split)} <em>{text.slice(split+1)}</em></>
}

export function Frame({book,children,act,sound,over,detail}){
  return <div className="frame">
    {children}
    <header className={detail?'reading':over?'over':''}>
      <button className="wordmark" onClick={()=>act('home')} aria-label={book.brand}>
        {book.brand===studioBrand?<StudioMark/>:<span className="brand-text">{book.brand}</span>}
      </button>
      <nav>
        <button onClick={()=>act('gallery')}>{detail?<><ArrowLeft/> Lookbook</>:'Lookbook'}</button>
        <button onClick={()=>act('studio')}>Studio</button>
      </nav>
      <nav>
        {book.music && <button className="sound" aria-pressed={sound} aria-label="Sound" onClick={()=>act('sound')}><Waveform/><span>Sound {sound?'on':'off'}</span></button>}
        <button className="index" onClick={()=>act('index')}><SquaresFour weight="fill"/> Index</button>
      </nav>
    </header>
  </div>
}
function Pager({current,total,turn}){
  if(total===1)return null
  return <div className="pager">
    <div className="fraction">{num(current+1)}<span/>{num(total)}</div>
    <button aria-label="Previous" onClick={()=>turn(-1)}><ArrowLeft weight="light"/></button>
    <button aria-label="Next" onClick={()=>turn(1)}><ArrowRight weight="light"/></button>
  </div>
}

// A CJK glyph generally occupies about twice the width of a Latin letter.
const titleWidth=text=>text.replace(/[^\x00-\xff]/gu,'xx').length

export function Hero({book,lift,onClick,slide,turn,open,zoom}){
  const chapter=book.chapters[slide]
  const width=titleWidth(chapter.name)
  const size=width>12?{fontSize:'min('+Math.sqrt(2400/width)+'cqw,'+Math.sqrt(1800/width)+'cqh)',lineHeight:1.05}:undefined
  return <div className="cover" style={{transform:'translateY('+(-100*lift)+'%)'}}>
    <div key={chapter.id} className="slide">
      <div className="visual" onClick={()=>open(chapter)} style={{transform:'translateY('+lift*28+'%) scale('+zoom+')'}}>
        <Photo photo={chapter.cover} alt={chapter.name} fetchPriority="high"/>
      </div>
      <div className="covercopy" style={{opacity:1-lift}}>
        <span className="kicker">{book.season}</span>
        <button className="headline" style={size} onClick={()=>open(chapter)} aria-label={'Open '+chapter.name}>
          <Title text={chapter.name}/>
        </button>
      </div>
    </div>
    <footer>
      <button className="explore" onClick={onClick}><span><ArrowDown weight="light"/></span>Explore lookbook</button>
      <Pager current={slide} total={book.chapters.length} turn={turn}/>
    </footer>
  </div>
}
export const metrics=(width,height)=>{
  const mobile=width<=700 && height>width
  const unit=mobile?width*.49:Math.min(width*(width<900?.213:.167),height*.275)
  return {unit,step:unit+width*(mobile?.042:.017)}
}
export function Rail({book,width,height,phase,active,amount,rise,live,snowTime,runSnow,events,turn}){
  const {gallery}=book
  const {unit,step}=metrics(width,height)
  const extra=(Math.min(unit*1.65,height*.413,width*.77)-unit)*amount
  const first=gallery.length===1?0:Math.floor(-phase/step)-2
  const last=gallery.length===1?0:first+Math.ceil(width/step)+4
  const center=phase+active*step
  const edge=unit/2+extra/2+width*.018
  const correction=amount*(Math.min(width-edge,Math.max(edge,center))-center)
  const items=[]
  for(let i=first;i<=last;i++){
    const index=wrap(i,gallery.length)
    const {chapterId,photo}=gallery[index]
    const chapter=book.chapters.find(entry=>entry.id===chapterId)
    const selected=i===active
    const w=unit+(selected?extra:0)
    const lag=live?1:1-Math.max(0,1-Math.min(amount,1))*Math.min(.28,Math.max(0,Math.abs(i-active)-1)*.09)
    const x=phase+i*step+Math.sign(i-active)*extra*lag/2+correction
    items.push(<button key={i} data-position={i} className="look" aria-label={chapter.name+' / '+num(index+1)}
      tabIndex={x>0 && x<width?0:-1}
      style={{left:x-w/2,width:w,height:w*4/3}} {...events?.(i,chapter,photo)}>
      <Photo photo={photo} alt="" preview/>
      {(live||selected) && <span className="labels" style={{opacity:amount}}>
        <span>{chapter.name}</span><ArrowUpRight/>
      </span>}
    </button>)
  }
  const current=wrap((live && active!==null)||amount>.5?active:Math.round((width/2-phase)/step),gallery.length)
  return <div className="rail" style={{transform:'translateY('+rise+'px)'}}>
    {book.snow && <Snow width={width} height={height} time={snowTime} run={runSnow}/>}
    <h2 style={{opacity:1-amount,transform:'translateY('+(-amount*24)+'%)'}}>The <em>Lookbook</em></h2>
    <div className="strip">{items}</div>
    <footer><span className="kicker">{book.season}</span>
      {gallery.length>1 && <span className="hint">Drag to explore</span>}
      <Pager current={current} total={gallery.length} turn={turn}/>
    </footer>
  </div>
}

function storyPhotos(chapter,selected){
  if(!selected)return chapter.images
  const photos=[...chapter.images]
  const first=chapter.template==='editorial'?1:0
  const index=photos.findIndex(photo=>photo.id===selected.id)
  if(index>=0){
    const chosen=photos[index]
    photos[index]=photos[first]
    photos[first]=chosen
  }else if(chapter.template==='gallery'){
    photos.unshift(selected)
  }else{
    // The two fixed layouts can also open on a standalone Index photo.
    photos[first]=selected
  }
  return photos
}

export function Story({book,chapter,back,more,selected,view,filmEnd}){
  const {season,brand}=book
  const studio=brand===studioBrand?'More Sure Studio':brand
  const number=num(book.chapters.indexOf(chapter)+1)
  const editorial=chapter.template==='editorial'
  const photos=storyPhotos(chapter,selected)
  const img=idx=><Photo key={idx} photo={photos[idx]} alt={chapter.name+' / '+num(idx+1)}
    loading={view && idx>2?'lazy':undefined} inspect={view?()=>view(photos,idx):undefined}/>
  const title=<>
    <h1><Title text={chapter.name}/></h1>
    <p className="kicker">Chapter {number} &nbsp; / &nbsp; {season}</p>
  </>

  if(chapter.template==='gallery')return <article className="portfolio">
    <div className="opening">{title}</div>
    {chapter.copy && <p>{chapter.copy}</p>}
    <div className="portfolio-grid">{photos.map((_,i)=>img(i))}</div>
    {chapter.heading && <h2><em>{chapter.heading}</em></h2>}
    {chapter.detail && <p>{chapter.detail}</p>}
  </article>

  return <article className={editorial?'winter':'night'}>
    <section className="opening">
      {title}
      <div className="photos">{editorial?[img(0),img(1),img(2)]:img(0)}</div>
      {!editorial && <div className="legend"><span>{studio}<br/>{season}</span><span>Chapter {number}</span></div>}
    </section>
    {editorial ? <>
      <section className={titleWidth(chapter.copy)>160?"village essay":"village"}>{img(3)}<p>{chapter.copy}</p></section>
      <section className="pair">{img(4)}{img(5)}</section>
      <section className="knit">{img(6)}<div><h2><em>{chapter.heading}</em></h2>{season}
        {chapter.detail && <button className="pill" onClick={more}>Read more</button>}{img(7)}</div></section>
      <section className="campaign">{img(8)}<div><h2><em>Campaign</em></h2><p>{chapter.detail}</p></div></section>
      <section className="finish">{img(9)}{img(10)}</section>
      {!back && <div className="credit" style={{opacity:filmEnd,transform:"translateY("+((1-filmEnd)*30)+"%)"}}><StudioMark version="symbol"/><StudioMark version="signature"/></div>}
      {back && <button className="pill return" onClick={back}><ArrowLeft/> Lookbook</button>}
    </> : <>
      <section className="triptych"><div className="photos">{img(1)}{img(2)}{img(3)}</div><p>{chapter.copy}</p></section>
      <section className="campaign">{img(4)}<div><h2><em>Campaign</em></h2>{season}</div></section>
      <section className="project"><h3><Title text={chapter.heading}/></h3>{season}
        <div className="photos">{img(5)}{img(6)}</div></section>
      <section className="study">{img(7)}<div>{img(8)}<small>{studio}<br/>{season}</small>
        <div className="caption">{number}<h4>{chapter.item}</h4>{chapter.detail}</div></div></section>
      <section className="last">{img(9)}<button className="pill back" onClick={back}><ArrowLeft/> Lookbook</button></section>
    </>}
  </article>
}
