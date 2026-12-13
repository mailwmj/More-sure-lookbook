import React,{useContext,useLayoutEffect,useRef} from 'react'
import {brand} from './config'
import {ImageSource} from './source'

// Pixel windows in the supplied 883 × 883 artwork. The same JPEG drives
// every lockup. Use the original strokes as alpha, including edge coverage.
const windows={
  full:[128,277,548,285],
  symbol:[128,277,541,285],
  english:[243,526,272,36],
  signature:[243,526,432,36],
}
const cache=new Map()
export function plate(url,version){
  const key=url+version
  if(!cache.has(key)){
    const image=new Image()
    image.src=url
    cache.set(key,image.decode().then(()=>{
      const [x,y,w,h]=windows[version]
      const layer=document.createElement('canvas')
      layer.width=w
      layer.height=h
      const ctx=layer.getContext('2d')
      ctx.drawImage(image,x,y,w,h,0,0,w,h)
      const pixels=ctx.getImageData(0,0,w,h)
      const d=pixels.data
      for(let i=0;i<d.length;i+=4){
        const type=i/4%w+x>=239 && Math.floor(i/4/w)+y>=519
        const high=Math.max(d[i],d[i+1],d[i+2])
        const a=Math.min(1,Math.max(0,(high-40)/(type?205:194)))
        d[i+3]=type && version==='symbol'?0:Math.round(255*a)
        for(let c=i;c<i+3;c++)d[c]=type?24:a===0?0:26+(d[c]-26)/a
      }
      ctx.putImageData(pixels,0,0)
      return layer
    }))
  }
  return cache.get(key)
}

export function StudioMark({version='english'}){
  const {url,wait}=useContext(ImageSource)
  const ref=useRef(null)
  const [,,w,h]=windows[version]
  useLayoutEffect(()=>{
    const dest=ref.current
    const done=wait?.()
    plate(url('studio.jpg'),version).then(img=>{
      const ctx=dest.getContext('2d')
      ctx.clearRect(0,0,w,h)
      ctx.drawImage(img,0,0)
      if(version==='symbol'){
        const icon=document.querySelector('link[rel="icon"]')
        if(icon)icon.href=dest.toDataURL()
      }
    }).finally(()=>done?.())
  },[version,url,wait,w,h])
  return <canvas aria-label={brand} role="img" width={w} height={h} ref={ref} className={'mark '+version}/>
}
