import {bookIssue,validKey} from '../src/content.js'
import {HttpError} from './error.js'
import {readSite,publicSite,editSite,getVersion} from './store.js'
import {checkUploads,upload,serveMedia} from './media.js'

const json = (data,status) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})

async function action(request,db) {
  if (request.headers.get('content-type') !== 'application/json' || Number(request.headers.get('content-length')) > 800000) {
    throw new HttpError(400,'请提交有效的系列信息，最大 800 KB。')
  }
  let input
  try {
    input = await request.json()
  } catch (error) {
    if (error instanceof SyntaxError) throw new HttpError(400,'系列数据格式无效。')
    throw error
  }
  if (!input || !validKey(input.id) || !Number.isSafeInteger(input.revision) || input.revision < 0 ||
    !['save','publish','home','unpublish','restore'].includes(input.type)) throw new HttpError(400,'无效操作。')
  const {type,id,revision,version,book} = input
  if (type === 'save' || type === 'publish') {
    const issue = bookIssue(book,type === 'publish')
    if (issue || id !== book.id) throw new HttpError(400,issue || '系列编号不符。')
    await checkUploads(db,book)
  }
  if (type === 'restore' && !validKey(version)) throw new HttpError(400,'无效版本。')
  return editSite(db,{type,id,revision,version,book})
}

async function route(request,env,admin) {
  const {pathname,searchParams,origin} = new URL(request.url)
  const read = request.method === 'GET'
  if (read && pathname.startsWith('/media/')) return serveMedia(env,pathname.slice(7),admin)
  if (read && pathname === '/api/site') return json(await publicSite(env.DB),200)
  if (!admin) throw new HttpError(403,'请使用管理员账号登录。')
  if (read && pathname === '/api/admin') return json(await readSite(env.DB),200)
  if (read && pathname === '/api/version') {
    const id = searchParams.get('id'), version = searchParams.get('version')
    if (!validKey(id) || !validKey(version)) throw new HttpError(400,'无效版本。')
    return json(await getVersion(env.DB,id,version),200)
  }
  if (request.method !== 'POST') throw new HttpError(405,'不支持此操作。')
  if (request.headers.get('origin') !== origin) throw new HttpError(403,'请从本站后台操作。')
  if (pathname === '/api/upload') return json(await upload(request,env),201)
  if (pathname === '/api/admin') return json(await action(request,env.DB),200)
  throw new HttpError(405,'不支持此操作。')
}

export function isCmsRequest(path,method) {
  return ['/api/admin','/api/upload','/api/version','/api/site'].includes(path) ||
    (method === 'GET' && path.startsWith('/media/'))
}

export async function handleCms(request,env,admin) {
  try {
    return await route(request,env,admin)
  } catch (error) {
    if (error instanceof HttpError) return json({error:error.message},error.status)
    throw error
  }
}

export default {
  async fetch(request,env) {
    const {pathname,origin} = new URL(request.url)
    const read = request.method === 'GET'
    const user = request.headers.get('oai-authenticated-user-id')
    const admin = !!user && user === env.CMS_ADMIN_ID
    if (read && pathname === '/api/session') return json({admin,user},200)
    if (isCmsRequest(pathname,request.method)) return handleCms(request,env,admin)
    const response = await env.ASSETS.fetch(request)
    if (pathname.startsWith('/api/') || response.status !== 404 || !request.headers.get('accept')?.includes('text/html') ||
        !['GET','HEAD'].includes(request.method)) return response
    return env.ASSETS.fetch(new Request(origin+'/index.html',request))
  },
}
