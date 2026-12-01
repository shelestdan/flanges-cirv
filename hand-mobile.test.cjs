const assert = require('node:assert/strict')
const { chromium, webkit } = require('playwright')

const base = process.env.CIRV_BASE_URL || 'http://127.0.0.1:8342/'
const touchPages = new Set([22, 36, 90, 146, 190, 218, 297, 314, 354, 432])

// Executes inside the browser. Check the real centre after scrolling, to catch
// a neighbouring hit circle, toolbar or sticky navigation intercepting the tap.
function inspectFront() {
  const box = document.querySelector('.hand-workspace .n-drawbox')
  const balls = [...box.querySelectorAll('.ball')]
  const rows = new Set([...document.querySelectorAll('.hand-row')].map(e=>e.dataset.row))
  const rowIds = balls.map(b=>b.dataset.row)
  const issues = []
  if (new Set(rowIds).size !== balls.length || rows.size !== balls.length) issues.push('Повторяющийся либо отсутствующий id детали')
  for (const ball of balls) {
    const hit = ball.querySelector('.ball-hit')
    hit.scrollIntoView({block:'center', inline:'center', behavior:'instant'})
    const r = hit.getBoundingClientRect()
    if (r.width < 44 || r.height < 44) issues.push('Область касания меньше 44px: '+ball.dataset.row)
    if (!rows.has(ball.dataset.row)) issues.push('Нет строки для '+ball.dataset.row)
    const target = document.elementFromPoint(r.x+r.width/2, r.y+r.height/2)
    if (target?.closest('.ball') !== ball) issues.push('Центр '+ball.dataset.row+' перехватывает '+(target?.closest('.ball')?.dataset.row || target?.tagName))
  }
  return {issues, rowIds}
}

function verifyFit() {
  const svg = document.querySelector('.hand-model')
  const frame = svg.closest('.n-drawbox')
  const view = svg.viewBox.baseVal
  const ink = svg.querySelector('.hand-ink').getBBox()
  return {
    overflow: Math.max(document.documentElement.scrollWidth - innerWidth, frame.scrollWidth - frame.clientWidth),
    clipped: view.width<=0 || view.height<=0 || ink.x<view.x || ink.y<view.y || ink.x+ink.width>view.x+view.width+1 || ink.y+ink.height>view.y+view.height+1,
    images: svg.querySelectorAll('image,foreignObject').length
  }
}

async function verify(engine, width, models, pages) {
  const browser = await engine.launch(engine===chromium?{channel:'chrome'}:{})
  try {
    const page = await browser.newPage({viewport:{width,height:812},isMobile:true,hasTouch:true})
    page.setDefaultTimeout(5000)
    const errors=[]
    page.on('pageerror',err=>errors.push(err.message))
    await page.goto(base+'#library')
    let centres=0,taps=0
    for (const {page:pdf,sheet} of pages) {
      await page.evaluate(pdf=>{location.hash='library/'+pdf},pdf)
      await page.locator('[data-title]').getByText('Схема · лист '+sheet,{exact:true}).waitFor()
      const workspace=page.locator('.hand-workspace')
      const button=name=>workspace.getByRole('button',{name,exact:true})
      const balls=workspace.locator('.ball')
      await workspace.locator('svg.hand-model[viewBox]').waitFor()
      const fit=await page.evaluate(verifyFit)
      assert.ok(!fit.clipped && !fit.images && fit.overflow<=1,'Состав, PDF '+pdf+': '+JSON.stringify(fit))
      await button('Крупно').click()
      const front=await page.evaluate(inspectFront)
      assert.deepEqual(front.issues,[], 'Выноски PDF '+pdf+' / лист '+sheet)
      centres+=front.rowIds.length
      if(touchPages.has(pdf)){
        for(const rowId of front.rowIds){
          const ball=balls.and(page.locator('[data-row="'+rowId+'"]'))
          await ball.locator('.ball-hit').tap()
          const selected=workspace.locator('.hand-row.n-hit')
          assert.equal(await selected.getAttribute('data-row'),rowId,'Переход из выноски на PDF '+pdf)
          await selected.getByRole('button').tap()
          assert.equal(await workspace.locator('.ball.n-located').getAttribute('data-row'),rowId)
          taps++
        }
      }
      await button('Размеры').click()
      await workspace.locator('svg.hand-model[viewBox] .hand-dimension').first().waitFor()
      const plan=await page.evaluate(verifyFit)
      assert.ok(!plan.clipped && !plan.images && plan.overflow<=1,'Размеры, PDF '+pdf+': '+JSON.stringify(plan))
      assert.equal(await workspace.locator('.hand-dimension').count(),models[pdf].plan.dims.length)
    }
    assert.deepEqual(errors,[])
    console.log(engine.name()+', '+width+'px: '+pages.length+' пар проекций, '+centres+' центров нажатия, '+taps+' прямых касаний с возвратом')
  }finally{await browser.close()}
}
;(async()=>{
  const {schemes}=await import('./cirv-catalog.mjs')
  const {handModels}=await import('./hand-library.mjs')
  const pages=schemes.filter(s=>handModels[s.page])
  assert.equal(pages.length,184)
  await verify(chromium,320,handModels,pages)
  await verify(webkit,390,handModels,pages.filter(s=>touchPages.has(s.page)))
})().catch(err=>{console.error(err);process.exitCode=1})
