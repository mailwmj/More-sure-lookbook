// Position and velocity survive a new target. Use a small fixed maximum step
// so a dropped frame never turns a gentle overshoot into a jump.
export const body = (x=0)=>({x,v:0})
export function spring(b,target,seconds,frequency=18,damping=.78,still=false){
  if(still){b.x=target;b.v=0;return target}
  const count=Math.max(1,Math.ceil(seconds*180)), h=seconds/count
  for(let i=0;i<count;i++){
    b.v+=(frequency*frequency*(target-b.x)-2*damping*frequency*b.v)*h
    b.x+=b.v*h
  }
  if(Math.abs(target-b.x)<.00008 && Math.abs(b.v)<.001){b.x=target;b.v=0}
  return b.x
}

export const newRailMotion=()=>({shift:body(),titleMotion:{...body(),hold:0}})

function moveTitle(title,target,dt,still){
  // Treat a brief crossing of the gutter as one continuous hover.
  title.hold=target===null?Math.max(0,title.hold-dt):.16
  const hidden=title.hold>0
  const progress=spring(title,hidden?1:0,dt,hidden?16:19,hidden?.732:.91,still)
  return Math.min(1,Math.max(0,progress))
}

export function layout(items,{width,height,unit,step,phase,target,dt,still,shift,titleMotion}){
  const grow=Math.min(unit*1.65,height*.413,width*.77)-unit
  let sum=0
  for(const item of items){
    const focus=item.i===target
    const a=spring(item.size,focus?1:0,dt,focus?16:19,focus?.732:.91,still)
    item.extra=grow*Math.max(0,a)
    sum+=item.extra
  }
  // Half the space comes from each side. Edge compensation keeps an
  // enlarged image fully visible even when its thumbnail is clipped.
  const edge=(unit+grow)/2+width*.016
  const cx=phase+target*step
  const adjust=target===null?0:Math.min(width-edge,Math.max(edge,cx))-cx
  let x=-sum/2+spring(shift,adjust,dt,15,.88,still)
  let right=-Infinity
  for(const item of items){
    const distance=Math.abs(item.i-target)
    const ideal=x+item.extra/2
    const following=target!==null && distance>1
    let center=phase+item.i*step+spring(item.push,ideal,dt,following?Math.max(13,25-distance*2.8):34,.82,still)
    const w=unit+item.extra
    center=Math.max(center,right+w/2+(step-unit)*.52)
    right=center+w/2
    item.offset=center-phase-item.i*step
    item.scale=w/unit
    x+=item.extra
  }
  return moveTitle(titleMotion,target,dt,still)
}
export const newCard=i=>({i,size:body(),push:body(),caption:body()})

export function paintRail(rail,m,view,dt,still){
  const progress=layout(rail.items,{...view,phase:m.offset*view.width,target:m.target,dt,still,...rail.motion})
  for(const item of rail.items){
    const {node,label,scale,offset}=item
    const transform='translate3d('+offset+'px,-50%,0) scale('+scale+')'
    if(item.last!==transform){
      node.style.transform=transform
      item.last=transform
    }
    const a=spring(item.caption,item.i===m.target && scale>1.18?1:0,dt,17,.94,still)
    if(a!==item.opacity || a>0){
      label.style.opacity=Math.min(1,Math.max(0,a))
      label.style.transform='translateY('+((1-a)*8)+'px) scale('+(1/scale)+')'
      label.style.width=scale*100+'%'
      item.opacity=a
    }
  }
  if(rail.titleProgress!==progress){
    rail.title.style.opacity=Math.max(0,1-progress*1.5)
    rail.title.style.transform='translateY('+(-progress*24)+'%)'
    rail.titleProgress=progress
  }
}
