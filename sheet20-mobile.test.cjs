const assert=require('node:assert/strict')
const { chromium, webkit }=require('playwright')
const base=process.env.CIRV_BASE_URL||'http://127.0.0.1:8342/'
async function verify(engine,width){
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{})
 try{
  const page=await browser.newPage({viewport:{width,height:812},isMobile:true,hasTouch:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.setDefaultTimeout(4500)
  await page.goto(base+'#library/20')
  const byName=name=>page.getByRole('button',{name,exact:true})
  await byName('Состав').waitFor()
  await byName('Крупно').tap()
  const picker=page.getByRole('combobox',{name:'Найти позицию на схеме'})
  for(const group of await picker.locator('optgroup').all()){
   assert.ok(await group.locator('option').count())
  }
  const balls=page.locator('.n-draw .ball')
  const rowIds=await balls.evaluateAll(nodes=>nodes.map(n=>n.dataset.row))
  assert.equal(new Set(rowIds).size,18)
  for(const key of rowIds){
   await picker.selectOption(key)
   assert.equal(await page.locator('.ball.n-located').getAttribute('data-row'),key)
   const tapArea=page.locator('.n-draw .ball[data-row="'+key+'"] .ball-hit')
   const rect=await tapArea.boundingBox()
   assert.ok(rect.width>=44&&rect.height>=44,'Touch target '+key)
   await tapArea.tap()
   assert.equal(await page.locator('.n-row.n-hit').getAttribute('data-row'),key)
   await byName('К чертежу').tap()
  }
  await byName('Размеры').tap()
  const drawing=page.locator('.n-draw')
  for(const mark of ['400','985','1650','200…230'])assert.ok((await drawing.textContent()).includes(mark),mark)
  assert.ok(!(await drawing.textContent()).includes('L=260'))
  await page.getByRole('spinbutton',{name:/L счётчика Ду 50/}).fill('300')
  await page.getByRole('spinbutton',{name:/L счётчика Ду 40/}).fill('200')
  assert.match(await drawing.textContent(),/50…80/)
  await page.getByRole('spinbutton',{name:/L счётчика Ду 50/}).fill('')
  assert.doesNotMatch(await drawing.textContent(),/50…80/)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false)
  const fire=page.locator('.n-passports [data-meter-line="Пожарно-резервная линия"]')
  await fire.getByRole('button',{name:'Ду 40',exact:true}).tap()
  const editors=page.locator('.n-passports input')
  assert.deepEqual(await editors.evaluateAll(es=>es.map(e=>e.value)),['','200'])
  await editors.first().fill('300')
  assert.match(await drawing.textContent(),/50…80/)
  assert.equal(await editors.last().inputValue(),'200')
  await page.reload()
  await page.locator('.s20-plan').waitFor()
  assert.deepEqual(await editors.evaluateAll(es=>es.map(e=>e.value)),['300','200'])
  await byName('Состав').tap()
  for(const [line,meterIndex,sizes] of [['Пожарно-резервная линия',3,[20,25,32,40,50]],['Хозяйственно-питьевая линия',4,[20,25,32,40]]]){
   for(const [i,dn] of sizes.entries()){
    await page.locator('.n-branch [data-meter-line="'+line+'"]').getByRole('button',{name:'Ду '+dn,exact:true}).tap()
    const option=line+':'+meterIndex
    await picker.selectOption(option)
    const meter=page.locator('.n-draw .ball[data-row="'+option+'"]')
    assert.equal(await meter.getAttribute('data-pos'),String(5+i))
    await meter.locator('.ball-hit').tap()
    assert.equal(await page.locator('.n-row.n-hit').getAttribute('data-row'),option)
    await byName('К чертежу').tap()
   }
  }
  assert.deepEqual(errors,[])
  console.log(engine.name(),width,'px: обе проекции, все 18 экземпляров, ввод и снятие размеров')
 }finally{await browser.close()}
}
;(async()=>{await verify(chromium,320);await verify(webkit,390)})().catch(err=>{console.error(err);process.exitCode=1})
