const assert=require('node:assert/strict')
const {chromium,webkit}=require('playwright')
const path=require('node:path')
const base=process.env.CIRV_BASE_URL||'http://127.0.0.1:8342/'
async function run(engine,width){
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
 try{
  const page=await browser.newPage({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  page.setDefaultTimeout(5000)
  const errors=[];page.on('pageerror',err=>errors.push(err.message))
  const button=name=>page.getByRole('button',{name,exact:true})
  await page.goto(base+'?v=14#library/18')
  const box=page.locator('.n-drawbox')
  await box.locator('.n-draw.s20').waitFor()
  const capture=async mode=>{
   if(process.env.CIRV_PREVIEW_DIR&&width===390){
    await page.evaluate(()=>window.scrollTo(0,0))
    await page.screenshot({path:path.join(process.env.CIRV_PREVIEW_DIR,'Лист 18 — '+mode+'.png')})
   }
  }
  await capture('Состав')
  assert.equal(await box.locator('image,img').count(),0)
  await button('Крупно').tap()
  const balls=box.locator('.ball')
  assert.deepEqual(await balls.evaluateAll(ns=>ns.map(n=>n.dataset.pos)),['2','1','3','4','5','6','7','4','10'])
  for(const ball of await balls.all()){
   const key=await ball.getAttribute('data-row')
   const hit=ball.locator('.ball-hit'),rect=await hit.boundingBox()
   assert.ok(rect.width>=44&&rect.height>=44)
   await hit.tap()
   assert.equal(await page.locator('.n-row.n-hit').getAttribute('data-row'),key)
   await button('К чертежу').tap()
  }
  await button('Размеры').tap()
  await capture('Размеры')
  assert.equal(await box.locator('[data-break]').count(),2)
  await page.getByRole('spinbutton',{name:/L счётчика Ду 50/}).fill('250')
  await page.getByRole('spinbutton',{name:/A патрубка/}).fill('350')
  await page.locator('.n-total b').getByText('992 мм').waitFor()
  assert.equal(await box.locator('[data-break]').count(),0)
  await page.getByRole('spinbutton',{name:/A патрубка/}).fill('')
  assert.equal(await box.locator('[data-break="A"]').count(),1)
  await button('Перечень').tap();await page.locator('[data-title]').getByText(/лист 19/).waitFor()
  await button('Оригинал').tap()
  await page.waitForFunction(()=>document.querySelector('[data-img]').naturalWidth>0)
  assert.equal(await page.locator('[data-img]').getAttribute('src'),'pages/019.webp')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log(engine.name(),width,'px: 9 touch targets, L/A and specification 19 passed')
 }finally{await browser.close()}
}
;(async()=>{await run(chromium,320);await run(webkit,390)})().catch(err=>{console.error(err);process.exit(1)})
