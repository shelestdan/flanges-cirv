import test from 'node:test'
import assert from 'node:assert/strict'
import {nodes,span} from './cirv-node.mjs'
import {sheets} from './cirv-text.mjs'

test('sheet 16 lengths: Ду 50 meter, 3 mm gaskets', () => {
  const dims = sheets[17].tables[0].rows.find(r => r[0] === '50')
  const chain = nodes[16].chain
  // 125+180+(200…230)+295+185+180+230 + 7 gaskets × 3
  assert.deepEqual(span(chain, 2, 9, dims), {lo: 1416, hi: 1446, unknown: true})
  // Flange to flange between the valves: (200…230)+295+300+185 + 5 gaskets (both valve joints included)
  assert.deepEqual(span(chain, 4, 7, dims, 300, 2), {lo: 995, hi: 1025, unknown: false})
})
