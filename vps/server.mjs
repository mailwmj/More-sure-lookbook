import {createServer} from 'node:http'
import {Readable} from 'node:stream'
import {pipeline} from 'node:stream/promises'
import {handleCms,isCmsRequest} from '../worker/index.js'
import {authentication} from './login.mjs'
import {openStorage} from './storage.mjs'

export function createStudio({origin,account,directory}) {
  if (new URL(origin).origin !== origin) throw new Error('Invalid site origin')
  const auth = authentication(account)
  const storage = openStorage(directory)
  async function route(req) {
    const headers = new Headers()
    for (const name of ['cookie','origin','content-type','content-length']) {
      if (req.headers[name]) headers.set(name,req.headers[name])
    }
    const method = req.method
    const options = {headers,method}
    if (method==='POST') {
      if (headers.get('origin') !== origin) return new Response(null,{status:403})
      const size = Number(headers.get('content-length'))
      if (!(size>0 && size<=22*1024*1024)) return new Response(null,{status:413})
      Object.assign(options,{body:Readable.toWeb(req),duplex:'half'})
    } else if (method!=='GET') return new Response(null,{status:405})
    const url = new URL(origin+req.url)
    const path = url.pathname
    const request = new Request(url,options)
    if (path==='/api/login' && method==='POST') return auth.login(request)
    if (path==='/api/logout' && method==='POST') return auth.logout(request)
    const admin = auth.signedIn(request)
    if (path==='/api/session' && method==='GET') {
      return Response.json({admin,passwordLogin:true},{headers:{'Cache-Control':'no-store'}})
    }
    if (!isCmsRequest(path,method)) return new Response(null,{status:404})
    return handleCms(request,storage,admin)
  }
  const server = createServer(async(req,res)=>{
    try {
      const response = await route(req)
      res.writeHead(response.status,Object.fromEntries(response.headers))
      if (response.body) await pipeline(Readable.fromWeb(response.body),res)
      else res.end()
    } catch (error) {
      console.error(error)
      if (res.headersSent) res.destroy()
      else res.writeHead(500,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({error:'服务暂时不可用。'}))
    }
  })
  server.once('close',storage.close)
  return server
}
