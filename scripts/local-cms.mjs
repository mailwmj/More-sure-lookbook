import {randomUUID} from 'node:crypto'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {createRuntime} from './runtime.mjs'

// Local sign-in only exists in the Vite process. Hosted requests use Sites identity.
async function setup(server) {
  const adminId = randomUUID()
  const session = randomUUID()
  const runtime = await createRuntime({persist:process.env.CMS_EPHEMERAL !== '1',adminId})
  server.httpServer.once('close',()=>runtime.dispose())
  server.middlewares.use((req,res,next)=>{
    if (!/^\/(api\/|media\/|sign(in|out)-with-chatgpt)/.test(req.url)) return next()
    const host = req.headers.host
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || !['::1','127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) {
      res.writeHead(403).end()
      return
    }
    const url = new URL(req.url,'http://'+host)
    if (url.pathname === '/signin-with-chatgpt' || url.pathname === '/signout-with-chatgpt') {
      const signin = url.pathname === '/signin-with-chatgpt'
      res.writeHead(303,{
        Location:'/admin',
        'Set-Cookie':'lookbook-dev='+(signin ? session : '; Max-Age=0')+'; Path=/; HttpOnly; SameSite=Strict',
      }).end()
      return
    }
    const headers = new Headers()
    for (const key of ['content-type','content-length','origin']) {
      if (req.headers[key]) headers.set(key,req.headers[key])
    }
    if (req.headers.cookie?.split(/; */).includes('lookbook-dev='+session)) headers.set('oai-authenticated-user-id',adminId)
    const options = {method:req.method,headers}
    if (req.method === 'POST') Object.assign(options,{body:Readable.toWeb(req),duplex:'half'})
    runtime.dispatchFetch(url.href,options).then(async response=>{
      res.writeHead(response.status,Object.fromEntries(response.headers))
      if (response.body) await pipeline(Readable.fromWeb(response.body),res)
      else res.end()
    }).catch(next)
  })
}

export const localCms = {name:'local-lookbook-cms',configureServer:setup,configurePreviewServer:setup}
