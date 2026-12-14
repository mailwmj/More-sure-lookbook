import React,{useEffect,useRef,useState} from 'react'
import {DownloadSimple} from '@phosphor-icons/react/dist/csr/DownloadSimple'
import {Check} from '@phosphor-icons/react/dist/csr/Check'
import {plate} from './StudioMark'
import {brand as studioBrand} from './config'
import {photoUrl} from './content.js'

async function compose(book,chapter,canvas){
  const img=new Image()
  img.src=photoUrl(chapter.postcard,false)
  const signed=book.brand===studioBrand
  const [signature,symbol]=await Promise.all([
    signed && plate('/studio.jpg','signature'), signed && plate('/studio.jpg','symbol'), img.decode(),
    document.fonts.load('italic 104px "Cormorant Garamond"'),document.fonts.load('400 24px "Outfit Variable"'),
  ])
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fffefb'
  ctx.fillRect(0,0,1800,1350)
  const scale=Math.max(1686/img.naturalWidth,1124/img.naturalHeight)
  const w=1686/scale,h=1124/scale
  const x=(img.naturalWidth-w)*chapter.postcard.x/100
  const y=(img.naturalHeight-h)*chapter.postcard.y/100
  ctx.drawImage(img,x,y,w,h,57,57,1686,1124)
  ctx.fillStyle='#191916'
  ctx.font='italic 104px "Cormorant Garamond"'
  ctx.fillText(chapter.name,62,1292,510)
  ctx.font='400 24px "Outfit Variable"'
  ctx.letterSpacing='4px'
  ctx.textAlign='center'
  const number=String(book.chapters.indexOf(chapter)+1).padStart(2,'0')
  const season=book.season.replace(/^(Autumn|Spring) \/ (Winter|Summer) (\d{4})$/,(_,a,b,year)=>a[0]+' / '+b[0]+'   '+year)
  ctx.fillText(season+'      —      Nº '+number,900,1273,595)
  if(signed){
    ctx.drawImage(symbol,1298,1242,94,50)
    ctx.drawImage(signature,1408,1253,334,28)
  }else{
    ctx.textAlign='right'
    ctx.fillText(book.brand,1742,1273,500)
  }
}
export function Postcard({book,chapter,back}){
  const ref=useRef(null),canvas=useRef(null)
  const [status,setStatus]=useState('idle')
  const [revealed,reveal]=useState(false)
  useEffect(()=>{
    let cancelled=false,url
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){reveal(true);observer.disconnect()}
    },{threshold:.34})
    const load=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return
      load.disconnect()
      const el=canvas.current
      compose(book,chapter,el).then(()=>{
        if(cancelled)return
        observer.observe(ref.current)
        el.toBlob(blob=>{
          if(cancelled)return
          if(!blob){setStatus('error');return}
          url=URL.createObjectURL(blob)
          el.dataset.href=url
          setStatus('ready')
        },'image/jpeg',.96)
      }).catch(()=>{if(!cancelled){reveal(true);setStatus('error')}})
    },{rootMargin:'750px'})
    load.observe(ref.current)
    return ()=>{cancelled=true;load.disconnect();observer.disconnect();if(url)URL.revokeObjectURL(url)}
  },[book,chapter])
  const save=()=>{
    const a=document.createElement('a')
    a.href=canvas.current.dataset.href
    a.download=(book.brand.split('|')[0].trim()+'-'+chapter.name).replace(/[^\p{L}\p{N}._-]+/gu,'-')+'.jpg'
    a.click()
    setStatus('saved')
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      canvas.current.animate([{scale:1},{scale:.97,offset:.23},{scale:1.012,offset:.66},{scale:1}],{duration:640,easing:'ease-in-out'})
  }
  return <section ref={ref} className={'postcard '+(revealed?'revealed':'')}>
    <span className="kicker">A postcard from the studio</span>
    <div className="print"><canvas ref={canvas} width="1800" height="1350" aria-label={chapter.name+' postcard'}/></div>
    <div className="actions">
      <button className="pill" onClick={save} disabled={status==='idle'||status==='error'} aria-live="polite">
        {status==='saved'?<><Check/> Downloaded</>:status==='error'?'Unavailable':<><DownloadSimple/> Save postcard</>}
      </button>
      <button onClick={back}>Back to lookbook</button>
    </div>
  </section>
}
