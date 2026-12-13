import React,{memo,useContext,useLayoutEffect,useMemo,useRef} from 'react'
import {ImageSource} from './source'

function particles(w,h){
  let seed=1226
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const count=Math.max(15,Math.min(78,Math.round(w*h/24600)))
  const unit=Math.max(.78,Math.min(1.5,w/1280))
  return Array.from({length:count},()=>{
    const z=rand(), sprite=z>.93?0:z>.79?2:z>.51?1:0
    return {x:rand(),y:rand(),a:rand()*6.283,b:rand()*6.283,f:.28+rand()*.31,
      fall:(6+10*z+4*rand())*unit,wind:(6+z*7)*unit,size:(8+z*7)*(sprite===2?1.13:1)*unit,
      turn:(.05+rand()*.18)*(rand()>.5?1:-1),sprite,opacity:.20+rand()*.17}
  })
}
const wrap=(n,period)=>((n%period)+period)%period
const sprites=new Map()
function load(url){
  if(!sprites.has(url))sprites.set(url,Promise.all([0,1,2].map(async i=>{
    const image=new Image()
    image.src=url('flurry-'+i+'.png')
    await image.decode()
    return image
  })))
  return sprites.get(url)
}
function draw(ctx,flakes,images,w,h,t){
  ctx.clearRect(0,0,w,h)
  for(const p of flakes){
    // A long cross-draft bends neighbouring paths together. The second,
    // shorter eddy is individual to a flake and modulates its terminal speed.
    const wind=.22*t+p.y*1.4+p.x*.65
    const roll=p.f*t+p.a
    const dx=p.wind*(1.84*Math.sin(wind)+.87*Math.sin(roll)+.38*Math.sin(1.57*roll+p.b))
    const dy=p.fall*t+p.wind*(.3*Math.cos(roll)+.52*Math.sin(.32*t+p.b))
    const x=wrap(p.x*(w+48)+dx,w+48)-24
    const y=wrap(p.y*(h+50)+dy,h+50)-25
    const edge=Math.min(1,Math.max(0,Math.min(y-h*.114,h*.90-y)/(h*.105)))
    const quiet=Math.min(1,Math.max(0,(y/h-.225)/.082,(Math.abs(x/w-.5)-.15)/.08))
    const alpha=quiet*edge*p.opacity*(.79+.2*Math.cos(roll+p.b))
    if(alpha<.008)continue
    const spin=p.b+p.turn*t+.38*Math.sin(roll)
    const s=p.size
    ctx.save()
    ctx.globalAlpha=alpha
    ctx.translate(x,y)
    ctx.rotate(spin)
    ctx.drawImage(images[p.sprite],-s/2,-s/2,s,s*(.85+.14*Math.sin(roll)))
    ctx.restore()
  }
}
export const Snow=memo(function Snow({width,height,time,run}){
  const ref=useRef(null)
  const {url,wait}=useContext(ImageSource)
  const film=time!==undefined
  const scale=film?1:Math.min(1.5,devicePixelRatio,2300/width)
  const flakes=useMemo(()=>particles(width,height),[width,height])
  useLayoutEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const ctx=ref.current.getContext('2d')
    ctx.setTransform(scale,0,0,scale,0,0)
    const ready=wait?.()
    let disposed=false,frame=0
    load(url).then(images=>{
      if(disposed)return
      if(film){draw(ctx,flakes,images,width,height,time);return}
      let last=0
      function update(ms){
        if(disposed||!run||media.matches)return
        if(ms-last>=1000/40){
          draw(ctx,flakes,images,width,height,ms/1000)
          last=ms
        }
        frame=requestAnimationFrame(update)
      }
      update(performance.now())
    }).finally(()=>ready?.())
    return ()=>{disposed=true;cancelAnimationFrame(frame)}
  },[url,wait,width,height,scale,flakes,film,time,run])
  return <canvas className="snow" aria-hidden="true" width={Math.round(width*scale)} height={Math.round(height*scale)} ref={ref}/>
})
