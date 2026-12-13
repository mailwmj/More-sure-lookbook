import React,{useEffect,useRef,useState} from 'react'
import {DownloadSimple} from '@phosphor-icons/react/dist/csr/DownloadSimple'
import {Check} from '@phosphor-icons/react/dist/csr/Check'
import {plate} from './StudioMark'
import {stories} from './config'

const postcard={snow:53,house:14,stars:23}
async function compose(slug,canvas){
  const img=new Image()
  img.src='/photos/'+postcard[slug]+'.webp'
  const [signature,symbol]=await Promise.all([plate('/studio.jpg','signature'),plate('/studio.jpg','symbol'),img.decode(),
    document.fonts.load('italic 104px "Cormorant Garamond"'),document.fonts.load('400 26px "Outfit Variable"')])
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#fffefb'
  ctx.fillRect(0,0,1800,1350)
  ctx.drawImage(img,57,57,1686,1124)
  ctx.fillStyle='#191916'
  ctx.font='italic 104px "Cormorant Garamond"'
  ctx.fillText(stories[slug].name,62,1292)
  ctx.font='400 24px "Outfit Variable"'
  ctx.letterSpacing='4px'
  ctx.textAlign='center'
  ctx.fillText('A / W   2026      —      Nº '+stories[slug].number,900,1273)
  ctx.drawImage(symbol,1298,1242,94,50)
  ctx.drawImage(signature,1408,1253,334,28)
}
export function Postcard({slug,back}){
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
      compose(slug,el).then(()=>{
        if(cancelled)return
        observer.observe(ref.current)
        el.toBlob(blob=>{
          if(cancelled || !blob)return
          url=URL.createObjectURL(blob)
          el.dataset.href=url
          setStatus('ready')
        },'image/jpeg',.96)
      }).catch(()=>{if(!cancelled)setStatus('error')})
    },{rootMargin:'750px'})
    load.observe(ref.current)
    return ()=>{cancelled=true;load.disconnect();observer.disconnect();if(url)URL.revokeObjectURL(url)}
  },[slug])
  const save=()=>{
    const a=document.createElement('a')
    a.href=canvas.current.dataset.href
    a.download='MORE-SURE-'+stories[slug].name.replace(' ','-')+'.jpg'
    a.click()
    setStatus('saved')
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      canvas.current.animate([{scale:1},{scale:.97,offset:.23},{scale:1.012,offset:.66},{scale:1}],{duration:640,easing:'ease-in-out'})
  }
  return <section ref={ref} className={'postcard '+(revealed?'revealed':'')}>
    <span className="kicker">A postcard from the studio</span>
    <div className="print"><canvas ref={canvas} width="1800" height="1350" aria-label={stories[slug].name+' postcard'}/></div>
    <div className="actions">
      <button className="pill" onClick={save} disabled={status==='idle'||status==='error'} aria-live="polite">
        {status==='saved'?<><Check/> Downloaded</>:status==='error'?'Unavailable':<><DownloadSimple/> Save postcard</>}
      </button>
      <button onClick={back}>Back to lookbook</button>
    </div>
  </section>
}
