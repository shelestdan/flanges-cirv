const assert = require('node:assert/strict')
const { chromium } = require('playwright')

async function testNavigation() {
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const ctx = await browser.newContext()
    const base = process.env.CIRV_BASE_URL || 'http://127.0.0.1:8342/'
    const initial = await ctx.newPage()
    await initial.goto(base)
    await initial.getByText('Доступно офлайн').waitFor()
    // The 20 MB album is cached on first open, not on install.
    await initial.locator('#albums').click()
    await initial.waitForFunction(()=>document.querySelector('#canvas').width>300)
    await ctx.setOffline(true)
    await initial.close()

    const page = await ctx.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    for (const width of [320,390,768,1280]) {
      await page.setViewportSize({width,height:820})
      await page.goto(base+'#measure')
      await page.getByRole('heading', {name:'Определить по замерам',exact:true}).waitFor()
      for (const route of ['compare','valves','seals','library','catalog','measure']) {
        const flange=['catalog','measure','compare'].includes(route)
        if(flange&&await page.locator('#subnav').isHidden())await page.locator('nav a[href="#catalog"]').click()
        await page.locator((flange?'#subnav':'nav')+' a[href="#'+route+'"]').click()
        await page.locator('#'+route+' h1').waitFor({state:'attached'})
        if(route==='library')await page.locator('#cirvInlet').waitFor()
        assert.equal(await page.locator('nav a[aria-current="page"]').getAttribute('href'),flange?'#catalog':'#'+route)
        if(flange)assert.equal(await page.locator('#subnav a[aria-current="page"]').getAttribute('href'),'#'+route)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),route+' / '+width)
      }
    }
    await page.locator('#subnav a[href="#catalog"]').click()
    await page.locator('#neck').click()
    await page.locator('#series').selectOption('2')
    await page.locator('#compareThis').click()
    await page.locator('#compare:visible fieldset:first-of-type select:has(option[value="11"]:checked)').waitFor()
    const source = page.locator('#compare fieldset').first()
    assert.equal(await source.locator('select').first().inputValue(),'11')
    assert.equal(await source.locator('select').last().inputValue(),'2')
    await page.goBack()
    await page.locator('#catalog h1').waitFor()
    assert.deepEqual(errors,[])
    console.log('Offline restart, navigation, compare handoff and responsive layouts passed.')
  } finally {await browser.close()}
}
testNavigation().catch(error=>{console.error(error);process.exitCode=1})
