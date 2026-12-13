import {Snowflake} from '@phosphor-icons/react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createElement} from 'react'
import sharp from 'sharp'
const sprite=Buffer.from(renderToStaticMarkup(createElement(Snowflake,{size:64,color:'#7696af',weight:'regular'})))
for (const [index,sigma] of [.38,.34,.31].entries()){
  await sharp(sprite).extend({top:8,left:8,right:8,bottom:8,background:'#00000000'})
    .blur(sigma).png().toFile('public/flurry-'+index+'.png')
}
