import React,{useEffect,useRef,useState} from 'react'
import {Photo,wrap} from './Editorial'
import {ArrowLeft} from '@phosphor-icons/react/dist/csr/ArrowLeft'
import {ArrowRight} from '@phosphor-icons/react/dist/csr/ArrowRight'

export function Viewer({images,start,close,title}){
  const [index,setIndex]=useState(start)
  const dialog=useRef(null),touch=useRef(0)
  const shift=d=>setIndex(i=>wrap(i+d,images.length))
  useEffect(()=>{dialog.current.showModal()},[])
  return <dialog className="viewer" ref={dialog} aria-label="Photographs" onCancel={close}
    onKeyDown={e=>{
      if(e.key==='ArrowRight')shift(1)
      if(e.key==='ArrowLeft')shift(-1)
    }}
    onTouchStart={e=>{touch.current=e.touches[0].clientX}}
    onTouchEnd={e=>{
      const delta=e.changedTouches[0].clientX-touch.current
      if(Math.abs(delta)>48)shift(delta>0?-1:1)
    }}>
    <button className="close pill" onClick={close}>Close</button>
    <Photo key={index} photo={images[index]} alt={title}/>
    {images.length>1 && <div className="pager">
      <button aria-label="Previous photo" onClick={()=>shift(-1)}><ArrowLeft weight="light"/></button>
      <span>{String(index+1).padStart(2,'0')} / {images.length}</span>
      <button aria-label="Next photo" onClick={()=>shift(1)}><ArrowRight weight="light"/></button>
    </div>}
  </dialog>
}
