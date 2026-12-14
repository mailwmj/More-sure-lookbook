import React from 'react'
import {delayRender,continueRender,registerRoot,Composition,Img,staticFile,useCurrentFrame,useVideoConfig} from 'remotion'
import {ImageSource} from '../src/source'
import {seedBook as book} from '../src/seed.js'
import {Frame,Rail,Hero,Story} from '../src/Editorial'
const limit=t=>Math.min(1,Math.max(t,0))
const ease=t=>t*t*(3-2*t)
const ramp=(t,a,b)=>ease(limit((t-a)/(b-a)))
// Continuous speed across the measured scroll positions. Flatten at the two ends.
function track(t,points){
  const i=points.findIndex(([s])=>s>t)-1
  if(i===-2)return points.at(-1)[1]
  if(i<0)return points[0][1]
  const [a,x]=points[i], [b,y]=points[i+1], u=(t-a)/(b-a)
  const speed=j=>j===0||j===points.length-1 ? 0 :
    (points[j+1][1]-points[j-1][1])/(points[j+1][0]-points[j-1][0])
  return x+(y-x)*ease(u)+(b-a)*u*(1-u)*((1-u)*speed(i)-u*speed(i+1))
}
const A=[[6.48,0],[7.5,63],[8.5,97],[9.5,155],[10.5,182],[11.5,235],[12.5,278],[13.5,329],[14.5,360],[15.5,398],[15.98,412]]
const B=[[20.94,0],[21.5,28],[22.5,85],[23.5,116],[24.5,152],[25.5,194],[26.5,220],[27.5,259],[28.5,291],[29.5,357],[30.5,400],[31.3,451],[31.83,465]]
const cursor=[
 [3.92,46,33,0],[4.4,46.7,32.6,1],[4.82,47.2,37,1],[5.31,47.4,36.4,1],[5.66,47.4,36.4,1],[5.82,47.4,36.4,0],
 [14.52,82,64,0],[15.25,84,66,1],[15.85,83.5,82,1],[16.16,81.5,87.9,1],[16.55,81.5,87.9,1],[16.97,81.5,87.9,0],
 [18.21,53,27,0],[18.62,54.5,32,1],[19.09,59.5,37,1],[19.62,64,38,1],[20,64,38,1],[20.2,64,38,0]]
function Pointer({t}){
  const get=k=>track(t,cursor.map(p=>[p[0],p[k]]))
  const scale=1-.23*Math.max(...[5.62,16.5,20.02].map(at=>ramp(t,at-.12,at)-ramp(t,at,at+.12)))
  return <div className="ring" style={{left:get(1)+'%',top:get(2)+'%',opacity:limit(get(3)),transform:'scale('+scale+')'}}/>
}
function wait(){const id=delayRender();return ()=>continueRender(id)}
function Film(){
  const {width,height,fps}=useVideoConfig()
  const t=useCurrentFrame()/fps, lift=ramp(t,1.47,2.83)
  const snow=t>=20.18, stars=t>=5.81 && t<16.67
  const second=t>=16.67
  let fade=1
  for(const cut of [5.81,16.67,20.18])fade*=ramp(Math.abs(t-cut),0,.195)
  const u=Math.max(0,t-(second?18.99:4.77))
  const amount=1-Math.exp(-9.8*u)*(Math.cos(8.6*u)+9.8/8.6*Math.sin(8.6*u))
  const phase=second?track(t,[[16.67,-.304],[17.4,-.346],[18.95,-.47],[19.5,-.48]]):
    track(t,[[2.51,.034],[3.16,-.006],[4.67,-.135],[5.12,-.145]])
  return <ImageSource.Provider value={{Tag:Img,url:staticFile,wait}}>
    <Frame book={book} sound over={lift<.925} detail={stars||snow}>
      <div className="viewport" style={{opacity:fade}}>
        {stars||snow?<div style={{transform:'translateY('+(-track(t,snow?B:A)*width/100)+'px)'}}>
          <Story filmEnd={ramp(t,31.65,32.31)} book={book} chapter={book.chapters[snow?0:1]}/>
        </div>:<>
          <Rail book={book} live={false} snowTime={t} width={width} height={height} phase={phase*width} active={second?6:3} amount={amount} rise={(1-lift)*height}/>
          {lift<1 && <Hero book={book} slide={0} lift={lift} zoom={1.037-t*.012}/>}
        </>}
      </div>
      <Pointer t={t}/>
    </Frame>
  </ImageSource.Provider>
}
registerRoot(()=> <Composition id="Winter" component={Film} durationInFrames={1950} fps={60} width={1920} height={1280}/>)
