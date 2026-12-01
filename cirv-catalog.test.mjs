import test from 'node:test'
import assert from 'node:assert/strict'
import { schemes, findSchemes, schemeForPage, billText } from './cirv-catalog.mjs'
test('finds both configurations for a 50 mm inlet and 50 mm meter', () => {
  assert.deepEqual(findSchemes({inlet:50, meter:50, layout:'single'}).filter(s=>s.page<=127).map(s=>s.page),[16,18])
})
test('keeps drinking and fire meter diameters separate', () => {
  assert.ok(findSchemes({inlet:100,meter:80,fire:100,layout:'dual'}).some(s=>s.page===56))
  assert.ok(!findSchemes({inlet:100,meter:100,fire:80,layout:'dual'}).some(s=>s.page===56))
})
test('both PDF pages resolve to the same drawing with the correct printed numbers', () => {
  for(const s of schemes) {
    assert.equal(schemeForPage(s.page),s)
    assert.equal(schemeForPage(s.specPage),s)
    assert.ok(s.specPage<=433)
  }
  assert.equal(schemeForPage(433).specSheet,441)
  assert.equal(schemeForPage(1),undefined)
})
test('purchase row export retains document, sheet, item and quantity', () => {
  assert.match(billText([{sheet:17,pos:'4',name:'Задвижка',qty:2}]),/17.*4.*Задвижка.*2/)
})
