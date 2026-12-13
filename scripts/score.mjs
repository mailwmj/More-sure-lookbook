// A hazy, syncopated 86 BPM cue. All sounds are synthesized here.
import {writeFileSync} from 'node:fs'
const sr=48000, n=sr*32.5, beat=60/86, tau=Math.PI*2
const L=new Float64Array(n), R=new Float64Array(n)
let seed=153
function noise(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/2147483648-1 }
function layer(start,length,pan,gain,fn){
  const a=Math.floor(sr*start), b=Math.min(n,a+Math.ceil(sr*length))
  const left=gain*Math.sqrt(.5-pan/2), right=gain*Math.sqrt(.5+pan/2)
  for(let i=a;i<b;i++){
    const t=(i-a)/sr
    const x=fn(t)*Math.min(1,(length-t)*25)
    if(i>=0){ L[i]+=x*left; R[i]+=x*right }
  }
}
const {sin,exp}=Math
const hz=k=>440*2**((k-69)/12)
const q=beat/4
const at=i=>.017+q*i

for(let i=0;i<12;i++){
  const steps=i===1||i===5?[0,13]:i===7?[0,3,10,13,14]:i===3?[0,13]:i===2||i===4?[0,3,10,13,15]:i>7?[0,6,9,12,15]:[0,3,10,13]
  for(const s of steps){
    const start=at(i*16+s)
    if(start>31.55)continue
    if(start<.1)continue
    layer(start,.44,0,s===15?.32:.64,t=>{
      const phase=tau*(46*t+1.92*(1-exp(-37*t))+.18*(1-exp(-290*t)))
      return (1-exp(-t*700))*exp(-t*9.8)*(sin(phase)+.14*sin(2*phase)*exp(-22*t)+.07*noise()*exp(-250*t))
    })
  }
}
const progression=[[29,53,57,60,64],[31,55,59,62,69],[33,57,60,64,67],[36,55,60,62,64]]
for(let i=0;i<12;i++){
  const [bass,...notes]=progression[i%4]
  notes.forEach((k,j)=>{
    for(let ch of [-1,1]){
      const freq=tau*hz(k)*(.9998+ch*.0016)
      const offset=noise()*tau
      layer(at(16*i)-.39,4.37,ch*.68,.031,t=>{
        const p=freq*t+.3*sin(t*2+offset)
        const env=(1-exp(-2.2*t))*exp(-Math.max(t-2.54,0)*1.94)
        return env*(sin(p+offset)+.48*sin(p*1.005)+.21*sin(2*p+.23*sin(t*5))+.145*sin(3*p+offset)+.065*sin(5*p+offset))
      })
    }
  })
  if(i>=8){
    const f=hz(bass)*tau
    layer(at(i*16),beat*4,0,.205,t=>(1-exp(-40*t))*(sin(f*t)+.28*sin(f*t*2)+.09*sin(f*t*3)))
  }
}
function keys(time,k,gain,decay,pan){
  const w=hz(k)*tau
  for(let j=0;j<3;j++)
    layer(time+j*3*q,2.45,j===0?pan:j===1?-.53:.45,gain*[1,.23,.12][j],t=>{
      const a=w*t
      return (1-exp(-285*t))*exp(-t*decay)*(.68*sin(a+.72*sin(a*2)*exp(-t*12))+.36*sin(a*1.002)+.13*sin(a*2.001)+.085*sin(a*3.018)*exp(-t*4))
    })
}
for(const [step,key] of [[25,76],[26,71],[27,67],[30,74],[31,72],[50,76],[57,79],[60,83],[75,72],[89,67],[94,71],[96,76],[100,72],[111,74],[117,79],[121,76]]){
  keys(at(step),key,step%2?.049:.078,1.55,noise()*.28)
}
for(let i=0;i<4;i++){
  const arp=[[69,76,72,79,76,69,72,76],[71,74,79,76,74,67,71,74],[72,76,79,83,79,76,72,71],[67,74,72,76,79,74,72,67]][i]
  arp.forEach((k,j)=>keys(at(124+i*16+[0,3,6,8,9,11,13,15][j]),k,j%2?.089:.136,7.3,noise()*.3))
}
for(let i=3;i<184;i+=8){
  if(i===43||i===91||i===107)continue
  const start=at(i)
  for(let j=0;j<3;j++){
    layer(start+j*.26,.21,j===0?.06:j===1?-.5:.4,[.091,.024,.013][j],t=>{
      const p=tau*(1060*t+.8*(1-exp(-92*t)))
      return (1-exp(-1850*t))*exp(-t*36)*(.8*sin(p)+.42*sin(p*.52)+.3*sin(1.91*p)+.46*noise()*exp(-t*105))
    })
  }
  if(i>=123){
    for(let j=0;j<3;j++){
      let old=0
      layer(start+j*.008,.22,noise()*.5,.13,t=>{
        old+=.39*(noise()-old)
        return old*exp(-t*23)
      })
    }
  }
}
for(let i=124;i<183;i++){
  let z=0
  layer(at(i),.12,noise()*.62,i%4===0?.032:.014,t=>{
    const h=noise(),v=h-z;z=h
    return v*exp(-t*65)
  })
}
for(const time of [3.21,17.12]){
  for(let j=0;j<14;j++){
    const t0=time+j*.054+.0008*j*j
    layer(t0,.06,-.46+.052*j,.085,t=>exp(-t*172)*(noise()+.52*sin(tau*(3610+j*37)*t)))
  }
}
for(const t0 of [5.59,16.48,20.02]){
  layer(t0,.118,0,.14,t=>sin(tau*(240*t+3.1*(1-exp(-t*93))))*exp(-38*t)*(1-exp(-t*640)))
}
for(const t0 of [2.78,5.54,10.65,16.63,21.65,31.72]){
  for(const pan of [-.76,.76]){
    let lo=0,hi=0
    layer(t0-1.6,3.25,pan,t0===21.65?.115:.035,t=>{
      lo+=.124*(noise()-lo);hi+=.026*(lo-hi)
      return (lo-hi)*exp(-2.25*(t-1.6)**2)
    })
  }
}
// Decorrelated early reflections and cross feedback.
const wet=[new Float64Array(n),new Float64Array(n)]
for(const d of [1481,1999,2381,2777,3253,3671,4001,4481]){
  const line=new Float64Array(d)
  let v=0
  for(let i=0;i<n;i++){
    const q=i%d
    v=.6*v+.4*line[q]
    line[q]=((d%4===1?L:R)[i]+v*.77)
    wet[d%4===1?1:0][i]+=v*.12
  }
}
let peak=0
for(let i=0;i<n;i++){
  const fade=Math.min(1,(n-i)/66000,i/510)
  L[i]=Math.tanh(1.48*(L[i]+wet[0][i]))*fade
  R[i]=Math.tanh(1.48*(R[i]+wet[1][i]))*fade
  peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]))
}
const out=Buffer.alloc(44+n*4)
out.write('RIFF');out.writeUInt32LE(n*4+36,4);out.write('WAVEfmt ',8)
out.writeUInt32LE(16,16);out.writeUInt16LE(1,20);out.writeUInt16LE(2,22)
out.writeUInt32LE(sr,24);out.writeUInt32LE(sr*4,28);out.writeUInt16LE(4,32)
out.writeUInt16LE(16,34);out.write('data',36);out.writeUInt32LE(n*4,40)
for(let i=0;i<n;i++){
  out.writeInt16LE(30200*L[i]/peak,44+i*4)
  out.writeInt16LE(30200*R[i]/peak,46+i*4)
}
writeFileSync('out/First-Snow.wav',out)
