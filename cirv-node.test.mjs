import test from 'node:test'
import assert from 'node:assert/strict'
import {nodes,span} from './cirv-node.mjs'
import {sheets} from './cirv-text.mjs'

const dims = (page, dn) => sheets[page].tables[0].rows.find(r => r[0] === String(dn))
// Drawing-only tokens ('@U', '@125') are not part of the chain's lengths.
const real = list => list.filter(s => typeof s === 'string' && s[0] !== '@')
const resolver = (d, L, A) => len => ({L1: d[1], L2: d[2], L, A})[len] ?? null

test('sheet 16 lengths: Ду 50 meter, 3 mm gaskets', () => {
  const chain = real(nodes[16].chain), v = resolver(dims(17, 50), 300)
  // 125+180+(200…230)+295+300+185+180+230 + 7 gaskets × 3
  assert.deepEqual(span(chain, 2, 9, v), {lo: 1716, hi: 1746, unknown: false})
  // Flange to flange between the valves: (200…230)+295+300+185 + 5 gaskets (both valve joints included)
  assert.deepEqual(span(chain, 4, 7, v, 2), {lo: 995, hi: 1025, unknown: false})
  assert.equal(span(chain, 4, 7, resolver(dims(17, 50)), 2).unknown, true)
})

test('sheet 20: A makes the fire line match the domestic line; drawing 1650/985 agree', () => {
  const [fire, home] = Object.values(nodes[20].chain.find(s => typeof s !== 'string')).map(real)
  // Any meters: the drawing's own numbers must be consistent. Domestic axis-to-axis is 1650**,
  // so the fire line's L₁+L+L₂+A = 1650 − (125+180+230+125) − 7×3 = 969, and 985** = 969 + 5 gaskets ≈ 984.
  const known = span(fire, 0, 7, len => (len === 'L1' ? 969 : len === 'L2' || len === 'L' || len === 'A' ? 0 : null))
  assert.equal(known.lo, 1650)
  assert.equal(span(fire, 2, 5, len => (len === 'L1' ? 969 : 0), 2).lo, 984)
  // Domestic Ду 40 L=200: 125+180+(200…230)+295+200+185+180+125+21 = 1511…1541.
  // Fire Ду 50 L=300: 125+180+295+300+185+230+125+21 = 1461 → A = 50…80.
  const h = span(home, 0, 7, resolver(dims(21, 40), 200))
  const f = span(fire, 0, 7, resolver(dims(21, 50), 300, 0))
  assert.deepEqual([h.lo - f.lo, h.hi - f.hi], [50, 80])
})
