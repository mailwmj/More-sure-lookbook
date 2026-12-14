import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
const derive = promisify(scrypt)
const settings = {N:32768,r:8,p:3,maxmem:64*1024*1024}

export async function createAccount(username,password) {
  const salt = randomBytes(24).toString('hex')
  const hash = await derive(password,salt,64,settings)
  return {username,salt,hash:hash.toString('hex')}
}

export function authentication(account) {
  if (!account || typeof account.username !== 'string' || !account.username.trim() ||
    !/^[a-f0-9]{48}$/.test(account.salt) || !/^[a-f0-9]{128}$/.test(account.hash)) {
    throw new Error('Invalid administrator configuration')
  }
  const sessions = new Map()
  const ttl = 12*60*60
  const key = '__Host-ms_session'
  const reply = (data,status,cookie)=>{
    const headers = {'Cache-Control':'no-store'}
    if (cookie !== null) headers['Set-Cookie'] = key+'='+cookie+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+(cookie?ttl:0)
    return Response.json(data,{status,headers})
  }
  function token(request) {
    const cookies = request.headers.get('cookie')?.split(/; */)
    return cookies?.find(c=>c.startsWith(key+'='))?.slice(key.length+1)
  }
  return {
    signedIn(request) {
      const expires = sessions.get(token(request))
      return expires !== undefined && expires > Date.now()
    },
    logout(request) {
      sessions.delete(token(request))
      return reply({admin:false},200,'')
    },
    async login(request) {
      const size = Number(request.headers.get('content-length'))
      if (request.headers.get('content-type')!=='application/json' || !(size>0 && size<=2048)) {
        return reply({error:'请填写账号和密码。'},400,null)
      }
      let input
      try {
        input = await request.json()
      } catch (error) {
        if (error instanceof SyntaxError) return reply({error:'登录信息格式有误。'},400,null)
        throw error
      }
      if (typeof input?.password !== 'string' || typeof input.username !== 'string') {
        return reply({error:'请填写账号和密码。'},400,null)
      }
      const hash = await derive(input.password,account.salt,64,settings)
      if (!timingSafeEqual(hash,Buffer.from(account.hash,'hex')) || input.username !== account.username) {
        return reply({error:'账号或密码不正确。'},401,null)
      }
      for (const [id,expires] of sessions) if (expires<=Date.now()) sessions.delete(id)
      sessions.delete(token(request))
      const id = randomBytes(32).toString('hex')
      sessions.set(id,Date.now()+ttl*1000)
      return reply({admin:true},200,id)
    },
  }
}
