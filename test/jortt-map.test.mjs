import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePL } from '../lib/jortt-map.mjs';

test('creditpost binnen de kosten telt negatief, zodat de groepen optellen tot het totaal', () => {
  const r = parsePL({
    total_opbrengsten: '0', total_kosten: '-2211.02', possible_profit: '-2211.02',
    kosten: [
      { ledger_account_id: 1, name: 'Overige kosten', depth: 1, total: '-2069.16' },
      { ledger_account_id: 2, name: 'Inkoopkosten', depth: 1, total: '-259' },
      { ledger_account_id: 3, name: 'Financiële kosten', depth: 1, total: '117.14' },
    ],
  });
  assert.equal(r.kosten, 2211.02);
  assert.deepEqual(r.cost_groups.map((g) => g.amount), [2069.16, 259, -117.14]);
  assert.equal(Math.round(r.cost_groups.reduce((s, g) => s + g.amount, 0) * 100) / 100, r.kosten);
});
