import assert from 'node:assert/strict'
import {chromium,request} from 'playwright-core'
import sharp from 'sharp'
import {createServer} from 'vite'
import {seedBook} from '../src/seed.js'

const button = (page, name) => page.getByRole('button', {name, exact: true})

async function desktop(page) {
  await button(page, 'Open First Snow').waitFor()
  const sound = button(page, 'Sound')
  assert.equal(await sound.getAttribute('aria-pressed'), 'false')
  assert(await page.locator('audio').evaluate(audio => audio.paused))
  await sound.click()
  await page.waitForFunction(() => document.querySelector('audio').currentTime > 0)
  assert.equal(await sound.getAttribute('aria-pressed'), 'true')
  await sound.click()
  await page.waitForFunction(() => document.querySelector('audio').paused)

  await button(page, 'Studio').click()
  assert.match(await page.locator('.sheet p').innerText(), /Three sets for a winter wardrobe/)
  assert.equal(await page.locator('.chapters button').count(), 3)
  await button(page, 'Close').click()
  await button(page, 'Index').click()
  await page.locator('.chapters.all').waitFor()
  assert.equal(await page.locator('.chapters button').count(), 15)
  await button(page, '08 / Chalk House').click()
  await page.locator('.night').waitFor()
  assert.equal(await page.locator('h1').textContent(), 'Chalk House')
  assert.equal(await page.locator('.opening img').getAttribute('src'), '/photos/17.webp')
  await page.keyboard.press('Escape')
  await page.locator('.rail').waitFor()

  await page.locator('.wordmark').click()
  await button(page, 'Open First Snow').waitFor()
  await page.keyboard.press('ArrowRight')
  await button(page, 'Open After Dark').waitFor()
  await page.keyboard.press('ArrowLeft')
  await button(page, 'Open First Snow').click()
  await page.locator('.winter').waitFor()
  assert.equal(await page.locator('article img').count(), 11)
  await page.locator('article img').first().click()
  await page.locator('.viewer').waitFor()
  await page.keyboard.press('ArrowRight')
  await page.locator('.viewer img[src="/photos/39.webp"]').waitFor()
  await page.keyboard.press('Escape')
  await page.locator('.viewer').waitFor({state:'detached'})
  await button(page, 'Read more').click()
  assert.equal(await page.locator('.sheet h2').textContent(), 'Ivory')
  await button(page, 'Close').click()
  const save = button(page, 'Save postcard')
  await save.scrollIntoViewIfNeeded()
  const [download] = await Promise.all([page.waitForEvent('download'),save.click()])
  assert.equal(download.suggestedFilename(), 'MORE-SURE-First-Snow.jpg')
  const {width,height,format} = await sharp(await download.path()).metadata()
  assert.deepEqual([width,height,format], [1800,1350,'jpeg'])
  await button(page, 'Back to lookbook').click()
  await page.locator('.rail').waitFor()

  await page.locator('.wordmark').click()
  await button(page, 'Open First Snow').waitFor()
  await page.mouse.wheel(0, 200)
  await page.locator('.cover').waitFor({state:'detached'})
  const fraction = page.locator('.rail .fraction')
  const initial = await fraction.textContent()
  await page.keyboard.press('ArrowRight')
  await page.waitForFunction(text => document.querySelector('.rail .fraction').textContent !== text, initial)
  const next = await fraction.textContent()
  await page.mouse.move(850,400)
  await page.mouse.down()
  await page.mouse.move(360,400,{steps:12})
  await page.mouse.up()
  await page.waitForFunction(text => document.querySelector('.rail .fraction').textContent !== text, next)
}

async function mobile(page) {
  const touch = await page.context().newCDPSession(page)
  const send = (type,x) => touch.send('Input.dispatchTouchEvent', {
    type, touchPoints: type==='touchEnd'?[]:[{x,y:405}],
  })
  await button(page, 'Open First Snow').waitFor()
  await send('touchStart', 320)
  await send('touchMove', 150)
  await send('touchEnd', 150)
  await button(page, 'Open After Dark').waitFor()
  await button(page, 'Explore lookbook').tap()
  await page.locator('.cover').waitFor({state:'detached'})
  const photo = page.locator('.look[data-position="1"]')
  assert.match(await photo.getAttribute('aria-label'), /After Dark/)
  // The rail cruises continuously. Tap its live center instead of waiting for it to stop.
  const rect = await photo.boundingBox()
  await page.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2)
  await page.locator('.night').waitFor()
  assert.equal(await page.locator('h1').textContent(), 'After Dark')
  assert.equal(await page.locator('.opening img').getAttribute('src'), '/photos/18.webp')
  assert.equal(await page.locator('article img').count(), 10)
}

async function seasons(page) {
  const origin = new URL(page.url()).origin
  const client = await request.newContext({baseURL:origin})
  const chapter = {
    ...seedBook.chapters[0],id:'beach',name:'盛夏 By The Sea',template:'gallery',
    images: seedBook.chapters[0].images.slice(0,4),
    cover:{id:'18',x:65,y:70},
  }
  const book = {
    ...seedBook,id:'summer-2027',season:'Summer 2027',brand:'Studio 花',snow:false,music:'',
    chapters:[chapter],gallery:[{chapterId:chapter.id,photo:chapter.images[2]}],
  }
  try {
    await client.get('/signin-with-chatgpt',{maxRedirects:0})
    const {revision} = await (await client.get('/api/admin')).json()
    const result = await client.post('/api/admin',{
      headers:{origin},data:{type:'publish',revision,id:book.id,book},
    })
    assert.equal(result.status(),200)
  } finally {
    await client.dispose()
  }
  await page.reload()
  await button(page,'Studio').click()
  await button(page,book.season).click()
  await button(page,'Open '+chapter.name).waitFor()
  assert.equal(new URL(page.url()).searchParams.get('book'),book.id)
  assert.equal(await page.locator('.visual img').evaluate(i => i.style.objectPosition),'65% 70%')
  assert.equal(await page.locator('.snow, .sound').count(),0)
  await button(page,'Explore lookbook').click()
  await page.locator('.cover').waitFor({state:'detached'})
  assert.equal(await page.locator('.look').count(),1)
  await page.locator('.look').click()
  await page.locator('.portfolio').waitFor()
  assert.equal(await page.locator('h1').textContent(),chapter.name)
  assert.equal(await page.locator('.portfolio-grid img').count(),4)
  assert.equal(await page.locator('.portfolio-grid img').first().getAttribute('src'),'/photos/32.webp')
  await page.goBack()
  await button(page,'Open First Snow').waitFor()
}

process.env.CMS_EPHEMERAL = '1'
const server = await createServer({server:{host:'127.0.0.1',port:0}})
try {
  await server.listen()
  const browser = await chromium.launch({
    executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  })
  try {
    for (const [scenario,options] of [
      [desktop,{viewport:{width:1280,height:800},reducedMotion:'reduce'}],
      [mobile,{viewport:{width:390,height:844},hasTouch:true,isMobile:true}],
      [seasons,{viewport:{width:390,height:844},reducedMotion:'reduce'}],
    ]) {
      const page = await browser.newPage(options)
      page.setDefaultTimeout(10000)
      const errors = []
      page.on('pageerror',error => errors.push(error.message))
      page.on('response',r => {if(r.status()>=400) errors.push(r.status()+' '+r.url())})
      await page.goto(server.resolvedUrls.local[0])
      await scenario(page)
      assert.deepEqual(errors,[])
      await page.close()
      console.log('Public Lookbook passed on '+scenario.name)
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
