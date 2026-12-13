import React, {useContext} from 'react'
import {covers,brand,season,stories,gallery,chapter} from './config'
import {Snow} from './Snow'
import {StudioMark} from './StudioMark'
import '@fontsource-variable/outfit'
import './styles.css'

import {ImageSource} from './source'
export function Photo({id,focus='50% 27%',className='',alt,preview=false,inspect}) {
  const {Tag,url}=useContext(ImageSource)
  return <Tag className={className} draggable={false} src={url((preview && Tag==='img'?'previews/':'photos/')+id+'.webp')}
    role={inspect?"button":undefined} tabIndex={inspect?0:undefined} onClick={inspect}
    onKeyDown={e=>{if(inspect && (e.key==="Enter"||e.key===" ")){e.preventDefault();inspect()}}}
    style={{objectPosition:focus}} alt={alt ?? stories[chapter(id)].name} />
}
import '@fontsource/cormorant-garamond/latin-400.css'
import '@fontsource/cormorant-garamond/latin-400-italic.css'
import {ArrowDown} from '@phosphor-icons/react/dist/csr/ArrowDown'
import {ArrowUpRight} from '@phosphor-icons/react/dist/csr/ArrowUpRight'
import {ArrowLeft} from '@phosphor-icons/react/dist/csr/ArrowLeft'
import {ArrowRight} from '@phosphor-icons/react/dist/csr/ArrowRight'
import {Waveform} from '@phosphor-icons/react/dist/csr/Waveform'
import {SquaresFour} from '@phosphor-icons/react/dist/csr/SquaresFour'

export const wrap=(i,n)=>((i%n)+n)%n
const num=n=>String(n).padStart(2,'0')
function Title({text}){
  const [first,last]=text.split(' ')
  return <>{first} <em>{last}</em></>
}
export function Frame({children,act=()=>{},sound=true,over=false,detail=false}){
  return <div className="frame">
    {children}
    <header className={detail?'reading':over?'over':''}>
      <button className="wordmark" onClick={()=>act('home')} aria-label={brand}><StudioMark/></button>
      <nav>
        <button onClick={()=>act('gallery')}>{detail?<><ArrowLeft/> Lookbook</>:'Lookbook'}</button>
        <button onClick={()=>act('studio')}>Studio</button>
      </nav>
      <nav>
        <button className="sound" aria-pressed={sound} aria-label="Sound" onClick={()=>act('sound')}><Waveform/><span>Sound {sound?'on':'off'}</span></button>
        <button className="index" onClick={()=>act('index')}><SquaresFour weight="fill"/> Index</button>
      </nav>
    </header>
  </div>
}
function Pager({current,total,turn}){
  return <div className="pager">
    <div className="fraction">{num(current+1)}<span/>{num(total)}</div>
    <button aria-label="Previous" onClick={()=>turn(-1)}><ArrowLeft weight="light"/></button>
    <button aria-label="Next" onClick={()=>turn(1)}><ArrowRight weight="light"/></button>
  </div>
}
export function Hero({lift=0,onClick,slide=0,turn,open,zoom=1}){
  const id=covers[slide], slug=chapter(id), data=stories[slug]
  return <div className="cover" style={{transform:'translateY('+(-100*lift)+'%)'}}>
    <div key={id} className="slide">
      <div className="visual" onClick={()=>open(slug)} style={{transform:'translateY('+lift*28+'%) scale('+zoom+')'}}>
        <Photo id={id} focus={['49% 26%','45% 12%','50% 12%'][slide]}/>
      </div>
      <div className="covercopy" style={{opacity:1-lift}}>
        <span className="kicker">{season}</span>
        <button className="headline" onClick={()=>open(slug)} aria-label={'Open '+data.name}><Title text={data.name}/></button>
      </div>
    </div>
    <footer>
      <button className="explore" onClick={onClick}><span><ArrowDown weight="light"/></span>Explore lookbook</button>
      <Pager current={slide} total={covers.length} turn={turn}/>
    </footer>
  </div>
}
export const metrics=(width,height)=>{
  const mobile=width<=700 && height>width
  const unit=mobile?width*.49:Math.min(width*(width<900?.213:.167),height*.275)
  return {unit,step:unit+width*(mobile?.042:.017)}
}
export function Rail({width,height,phase,active,amount=0,rise=0,live=false,snowTime,runSnow,events=()=>({}),turn}){
  const {unit,step}=metrics(width,height)
  const extra=(Math.min(unit*1.65,height*.413,width*.77)-unit)*amount
  const first=Math.floor(-phase/step)-2
  const center=phase+active*step
  const edge=unit/2+extra/2+width*.018
  const correction=amount*(Math.min(width-edge,Math.max(edge,center))-center)
  const items=[]
  for(let i=first;i<=first+Math.ceil(width/step)+4;i++){
    const id=gallery[wrap(i,gallery.length)]
    const selected=i===active
    const w=unit+(selected?extra:0)
    const lag=live?1:1-Math.max(0,1-Math.min(amount,1))*Math.min(.28,Math.max(0,Math.abs(i-active)-1)*.09)
    const x=phase+i*step+Math.sign(i-active)*extra*lag/2+correction
    items.push(<button key={i} data-position={i} className="look" aria-label={stories[chapter(id)].name+' / '+id}
      tabIndex={x>0 && x<width?0:-1}
      style={{left:x-w/2,width:w,height:w*4/3}} {...events(i,id)}>
      <Photo id={id} preview/>
      {(live||selected) && <span className="labels" style={{opacity:amount}}>
        <span>{stories[chapter(id)].name}</span><ArrowUpRight/>
      </span>}
    </button>)
  }
  const current=wrap((live && active!==null)||amount>.5?active:Math.round((width/2-phase)/step),gallery.length)
  return <div className="rail" style={{transform:'translateY('+rise+'px)'}}>
    <Snow width={width} height={height} time={snowTime} run={runSnow}/>
    <h2 style={{opacity:1-amount,transform:'translateY('+(-amount*24)+'%)'}}>The <em>Lookbook</em></h2>
    <div className="strip">{items}</div>
    <footer><span className="kicker">{season}</span><span className="hint">Drag to explore</span>
      <Pager current={current} total={gallery.length} turn={turn}/>
    </footer>
  </div>
}
export function Story({slug,back,more,selected,view,filmEnd=1}){
  const data=stories[slug]
  const winter=slug==='snow'
  const ids=[...data.images]
  if(selected && selected!==ids[winter?1:0]){
    const index=ids.indexOf(selected)
    if(index>=0) ids[index]=ids[winter?1:0]
    ids[winter?1:0]=selected
  }
  const img=(idx,focus)=><Photo key={idx} id={ids[idx]} focus={focus} inspect={view?()=>view(ids,idx):undefined}/>
  return <article className={winter?'winter':'night'}>
    <section className="opening">
      <h1><Title text={data.name}/></h1><p className="kicker">Chapter {data.number} &nbsp; / &nbsp; {season}</p>
      <div className="photos">{winter?[img(0),img(1),img(2)]:img(0)}</div>
      {!winter && <div className="legend"><span>More Sure Studio<br/>{season}</span><span>Chapter {data.number}</span></div>}
    </section>
    {winter ? <>
      <section className="village">{img(3,'center')}<p>{data.copy}</p></section>
      <section className="pair">{img(4,'center')}{img(5,'center')}</section>
      <section className="knit">{img(6)}<div><h2><em>Ivory</em></h2>{season}
        <button className="pill" onClick={more}>Read more</button>{img(7)}</div></section>
      <section className="campaign">{img(8)}<div><h2><em>Campaign</em></h2><p>{data.detail}</p></div></section>
      <section className="finish">{img(9)}{img(10)}</section>
      {!back && <div className="credit" style={{opacity:filmEnd,transform:"translateY("+((1-filmEnd)*30)+"%)"}}><StudioMark version="symbol"/><StudioMark version="signature"/></div>}
      {back && <button className="pill return" onClick={back}><ArrowLeft/> Lookbook</button>}
    </> : <>
      <section className="triptych"><div className="photos">{img(1)}{img(2)}{img(3)}</div><p>{data.copy}</p></section>
      <section className="campaign">{img(4,'center')}<div><h2><em>Campaign</em></h2>{season}</div></section>
      <section className="project"><h3>Studies in <em>{slug==='stars'?'Light':'Red'}</em></h3>{season}
        <div className="photos">{img(5)}{img(6)}</div></section>
      <section className="study">{img(7)}<div>{img(8,'50% 60%')}<small>More Sure Studio<br/>{season}</small>
        <div className="caption">02<h4>{data.item}</h4>{data.detail}</div></div></section>
      <section className="last">{img(9,'center')}<button className="pill back" onClick={back}><ArrowLeft/> Lookbook</button></section>
    </>}
  </article>
}
