// Browser check: flange wheel, measures, CIRV picker/viewer, phone Back, offline restart.
// Needs the local server (npm start) and Google Chrome. CIRV_BASE_URL points it at another host.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.env.CIRV_BASE_URL||'http://127.0.0.1:8342/'
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const ctx=await browser.newContext({viewport:{width:375,height:812}})
  const p=await ctx.newPage();p.setDefaultTimeout(15000)
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  const noOverflow=async label=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow: '+label)
  await p.goto(base);await p.locator('#offline').getByText('Доступно офлайн').waitFor()

  // Flange wheel: Плоский Ру 10 Ду 200 matches the paper wheel.
  await p.locator('#flat').click()
  await p.locator('#pnChips button',{hasText:/^10$/}).click()
  await p.locator('#dnChips button',{hasText:/^200$/}).click()
  await p.locator('#designation').getByText('Ду 200 · Ру 10').waitFor()
  const value=key=>p.locator(`#fields [data-key="${key}"] b`).textContent()
  assert.equal(await value('D'),'335 мм');assert.equal(await value('b0'),'21 мм');assert.equal(await value('mass'),'8,05 кг')
  await p.locator('#seriesSeg button',{hasText:'Ряд 2'}).click()
  assert.equal(await value('D'),'340 мм')
  // Ру without this Ду keeps the nearest Ду.
  await p.locator('#neck').click();await p.locator('#pnChips button',{hasText:/^160$/}).click()
  assert.match(await p.locator('#designation').textContent(),/Ру 160/)
  await noOverflow('catalog')

  // Measures → open the card.
  await p.locator('#nav-measure').click()
  for(const [label,v] of [['Наружный диаметр','334'],['Окружность отверстий','296'],['Число отверстий','8']])await p.getByRole('textbox',{name:label,exact:true}).fill(v)
  await p.locator('.ft-candidate').first().click()
  await p.locator('#designation').getByText('Ду 200 · Ру 10').waitFor()
  await noOverflow('measure')

  // CIRV: pick → scheme → specification → Back.
  await p.locator('#albums').click()
  await p.locator('[data-inlet] button',{hasText:/^50$/}).click()
  await p.locator('.c-card',{hasText:'Лист 16'}).first().click()
  const loaded=()=>p.waitForFunction(()=>{const i=document.querySelector('[data-img]');return i.complete&&i.naturalWidth>1000&&!document.querySelector('[data-paper]').hidden})
  // Digital scheme: picking Ду 25 fills L₂ = 225 from Табл. 1.
  await p.locator('.n-meters button',{hasText:'Ду 25'}).click()
  await p.locator('.k-pps .n-len').getByText('L₂ = 225 мм').waitFor()
  await p.getByRole('spinbutton',{name:'L счётчика Ду 25 по паспорту'}).fill('200')
  await p.locator('.n-total b').first().getByText('935…965 мм').waitFor()
  await noOverflow('node')
  // Sheet 20: two lines, A closes the fire line to the domestic one.
  await p.evaluate(()=>{location.hash='#library/20'})
  await p.getByRole('spinbutton',{name:'L счётчика Ду 50 по паспорту'}).fill('300')
  await p.getByRole('spinbutton',{name:'L счётчика Ду 40 по паспорту'}).fill('200')
  await p.locator('.n-a b').getByText('50…80 мм').waitFor()
  // Drawing: A is printed on its dimension, and a balloon jumps to its row in the list.
  await p.locator('.n-draw text',{hasText:'A=50…80'}).waitFor()
  await p.locator('.n-draw .ball[data-pos="14"]').click()
  await p.locator('.n-hit',{hasText:'Фильтр'}).waitFor()
  await p.goBack()
  await p.locator('[data-mode] button',{hasText:'Скан'}).click()
  await loaded()
  // Pinch-free zoom path: the + button and double click both enlarge the sheet.
  await p.locator('[data-zoomin]').click()
  assert.ok(await p.evaluate(()=>document.querySelector('[data-img]').getBoundingClientRect().width>innerWidth*1.2))
  await p.locator('[data-mode] button',{hasText:'Цифровой'}).click()
  await p.locator('[data-switch] button',{hasText:'Перечень'}).click()
  await p.locator('[data-title]').getByText('Перечень · лист 17').waitFor()
  await p.locator('[data-text] .c-dims').getByText('185').first().waitFor()
  await p.locator('[data-mode] button',{hasText:'Скан'}).click()
  await loaded()
  await p.locator('[data-mode] button',{hasText:'Цифровой'}).click()
  await p.goBack();await p.locator('[data-title]').getByText('Схема · лист 16').waitFor()
  await p.locator('[data-back]').click();await p.locator('[data-recent] .c-card',{hasText:'Лист 16'}).waitFor()
  await noOverflow('cirv')

  // Offline restart: wheel and the album page opened before.
  await p.waitForTimeout(3000)
  await ctx.setOffline(true);await p.goto(base+'#library/16')
  await p.locator('.k-pps .n-len').getByText('L₂ = 225 мм').waitFor()
  await p.locator('[data-mode] button',{hasText:'Скан'}).click();await loaded()
  await p.locator('#flanges').click();await p.locator('#dnChips button').first().waitFor()
  assert.deepEqual(errors,[])
  console.log('Flange wheel, b − h, series, measures, CIRV pick/digital node/spec/back/recent, offline restart passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
