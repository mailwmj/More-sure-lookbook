import {test} from 'node:test'
import assert from 'node:assert/strict'
import {body,newCard,newRailMotion,layout,spring} from '../src/motion.js'
for(const fps of [30,60,120,144]){
  test('Controlled overshoot at '+fps+' Hz',()=>{
    const b=body()
    let peak=0
    for(let i=0;i<fps;i++)peak=Math.max(peak,spring(b,1,1/fps,16,.732))
    assert.ok(peak>1.01&&peak<1.05)
    assert.ok(Math.abs(b.x-1)<.001)
  })
  for(const gap of [0,.1]){
    test('Title stays hidden between photos with a '+gap+'s gap at '+fps+' Hz',()=>{
      const items=[newCard(0),newCard(1)]
      const view={width:1366,height:768,unit:210,step:233,phase:450,dt:1/fps,still:false,...newRailMotion()}
      const frame=target=>layout(items,{...view,target})
      assert.equal(frame(null),0)
      for(let i=0;i<fps;i++)frame(0)
      assert.equal(frame(0),1)
      const progress=Array.from({length:fps},(_,i)=>frame(i<gap*fps?null:1))
      assert.equal(Math.min(...progress),1)
      assert.ok(items[1].scale>items[0].scale)
      for(let i=0;i<fps;i++)frame(null)
      assert.equal(frame(null),0)
    })
  }
  test('No collisions on interrupted hover at '+fps+' Hz',()=>{
    const items=Array.from({length:12},(_,i)=>newCard(i))
    const motion=newRailMotion()
    for(let i=0;i<fps*3;i++){
      const target=[0,4,5,2,7,2,null,4][Math.min(7,Math.floor(i*8/fps))]
      const opts={width:1366,height:768,unit:210,step:233,phase:-209,dt:1/fps,target,still:false,...motion}
      layout(items,opts)
      let prev=-Infinity
      for(const card of items){
        const cx=opts.phase+card.i*opts.step+card.offset
        assert.ok(cx-opts.unit*card.scale/2>prev+11.8)
        prev=cx+opts.unit*card.scale/2
      }
    }
    assert.ok(Math.abs(items[4].offset)<.01)
  })
}
