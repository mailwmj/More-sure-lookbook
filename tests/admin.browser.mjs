import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {unzipSync,strFromU8} from 'fflate'
import {createServer,preview} from 'vite'
import {mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createStudio} from '../vps/server.mjs'
import {createAccount} from '../vps/login.mjs'
import sharp from 'sharp'

async function exercise(page,origin,password) {
  const button = name => page.getByRole('button',{name,exact:true})
  const click = name => button(name).click()
  const status = text => page.getByRole('status').filter({hasText:text}).waitFor()
  const publicSite = async()=> (await fetch(origin+'/api/site')).json()
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  page.on('dialog',dialog=>dialog.accept())
  await page.goto(origin+'/admin')
  if (password) {
    await page.getByLabel('管理员账号').fill('studio')
    await page.getByLabel('密码').fill(password)
  }
  await page.getByText('管理员登录').click()
  await button('＋ 新建系列').waitFor()
  await click('复制')
  await page.locator('aside').getByText('First Snow').click()
  await page.getByRole('button',{name:/大片 · 单图开场/}).click()
  await click('发布')
  await page.getByRole('alert').filter({hasText:'需要 10 张'}).waitFor()
  await click('全部系列')
  await click('＋ 新建系列')
  await page.getByLabel('系列名称 / 季节年份').fill('夏日手记')
  await click('未命名章节')
  await page.getByLabel('章节名称').fill('初夏')
  const images = page.locator('.ce input[multiple]')
  const jpeg = await sharp('public/photos/2.webp').jpeg().toBuffer()
  await images.setInputFiles([
    {name:'portrait.jpg',mimeType:'image/jpeg',buffer:jpeg},
    {name:'studio.png',mimeType:'image/png',buffer:await sharp('public/studio.jpg').png().toBuffer()},
  ])
  await button('编辑章节图片 02').waitFor()
  const first = button('编辑章节图片 01').locator('img')
  const original = await first.getAttribute('src')
  assert.match(original,/^\/media\/.+-preview.webp$/)
  await click('后移章节图片 01')
  assert.notEqual(await first.getAttribute('src'),original)
  await click('编辑章节图片 02')
  await page.locator('dialog input[type=file]').setInputFiles('public/photos/18.webp')
  await page.getByLabel(/同时替换本系列/).check()
  await page.locator('.ce-focus button').click({position:{x:30,y:50}})
  await click('应用')
  await click('保存草稿')
  await status('草稿已保存')
  assert.equal((await publicSite()).books.length,1)
  const newImage = await button('编辑章节图片 02').locator('img').getAttribute('src')
  assert.notEqual(newImage,original)
  assert.equal((await fetch(origin+newImage)).status,404)
  await click('预览')
  const preview = page.frameLocator('iframe')
  await preview.getByRole('button',{name:'Open 初夏'}).waitFor()
  await click('手机')
  await preview.getByRole('button',{name:'Open 初夏'}).click()
  await preview.locator('.portfolio-grid').waitFor()
  assert.equal(await preview.locator('.portfolio-grid img').count(),2)
  assert.equal(await page.locator('iframe').evaluate(e=>e.clientWidth),390)
  await click('退出预览')
  await click('发布')
  await status('已发布')
  let book = (await publicSite()).books.find(b=>b.season==='夏日手记')
  const c = book.chapters[0]
  assert.equal(c.postcard.id,c.images[1].id)
  assert.equal(c.cover.id,c.images[1].id)
  assert.notEqual(c.images[1].x,50)
  assert.equal(book.gallery[0].photo.id,c.cover.id)
  const previewBytes = await (await fetch(origin+newImage)).arrayBuffer()
  assert((await sharp(previewBytes).metadata()).height<=880)
  await page.getByLabel('章节名称').fill('盛夏')
  await click('发布')
  await status('已发布')
  await click('系列设置与历史')
  await button('恢复为草稿').last().click()
  await status('已恢复至草稿')
  await button('初夏').waitFor()
  assert.equal((await publicSite()).books.find(b=>b.id===book.id).chapters[0].name,'盛夏')
  await click('发布')
  await status('已发布')
  await click('全部系列')
  await click('设为首页')
  await status('首页已更新')
  assert.equal((await publicSite()).homeId,book.id)
  const [download] = await Promise.all([page.waitForEvent('download'),click('导出备份')])
  const files = unzipSync(await readFile(await download.path()))
  const snapshot = JSON.parse(strFromU8(files['site.json']))
  assert.equal(Object.keys(snapshot.versions).length,4)
  assert.deepEqual(files[newImage.slice(1)],new Uint8Array(previewBytes))
  await click('设为首页')
  await status('首页已更新')
  await click('下架')
  await status('系列已下架')
  assert.equal((await publicSite()).books.length,1)
  assert.equal((await fetch(origin+newImage)).status,404)
  await page.setViewportSize({width:375,height:780})
  await click('编辑 夏日手记')
  await click('初夏')
  await button('编辑章节图片 02').waitFor()
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await click('全部系列')
  await page.getByRole(password?'button':'link',{name:'退出',exact:true}).click()
  await page.getByText('管理员登录').waitFor()
  assert.deepEqual(errors,[])
}

process.env.CMS_EPHEMERAL='1'
const server = await createServer({server:{host:'127.0.0.1',port:0}})
try {
  await server.listen()
  const browser = await chromium.launch({executablePath:process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
  try {
    const page = await browser.newPage({viewport:{width:1280,height:860},reducedMotion:'reduce'})
    page.setDefaultTimeout(9000)
    await exercise(page,new URL(server.resolvedUrls.local[0]).origin,null)
    await page.close()
    await standalone(browser)
    console.log('CMS publishing, restore, backup, media and mobile checks passed')
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}

async function standalone(browser) {
  const directory = await mkdtemp(join(tmpdir(),'lookbook-browser-'))
  const password = crypto.randomUUID()
  const account = await createAccount('studio',password)
  let backend
  try {
    const cms = {name:'standalone-cms',configurePreviewServer(server){
      server.middlewares.use((req,res,next)=>{
        if (/^\/(api|media)\//.test(req.url)) backend.emit('request',req,res)
        else next()
      })
    }}
    const web = await preview({configFile:false,plugins:[cms],build:{outDir:'dist/client'},
      preview:{host:'127.0.0.1',port:0}})
    try {
      const origin = new URL(web.resolvedUrls.local[0]).origin
      backend = createStudio({origin,account,directory})
      const page = await browser.newPage({viewport:{width:1280,height:860},reducedMotion:'reduce'})
      page.setDefaultTimeout(10000)
      await exercise(page,origin,password)
      await page.close()
      console.log('VPS password login, full editorial workflow and logout passed')
    } finally {
      await web.close()
    }
  } finally {
    if (backend) await new Promise(resolve=>backend.close(resolve))
    await rm(directory,{recursive:true,force:true})
  }
}
