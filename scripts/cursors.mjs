import {Circle} from '@phosphor-icons/react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createElement} from 'react'
import sharp from 'sharp'

// Render a hollow ring into a native cursor bitmap. One soft highlight
// offsets the graphite line just enough for dark areas of a photograph.
for(const size of [20,24,32]){
  const icon=(color,stroke)=>({input:Buffer.from(renderToStaticMarkup(
    createElement(Circle,{size,weight:'light',color,stroke:color,strokeWidth:stroke})))})
  await sharp({create:{width:size,height:size,channels:4,background:'#00000000'}})
    .composite([icon('#ffffff93',11),icon('#242424d8',0)]).png().toFile('public/ring-'+size+'.png')
}
