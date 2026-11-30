import { num } from './contract.mjs';

// Bedrag van een regel in de richting van zijn totaal: een kostenpost is positief, een creditpost binnen de kosten
// (bijv. ontvangen rente) negatief. Zo tellen de regels op tot het totaal. Is het totaal nul, dan het absolute bedrag.
const signed = (total, groupTotal) => (num(groupTotal) === 0 ? Math.abs(num(total)) : num(total) * Math.sign(num(groupTotal)));

export function parsePL(j) {
  const rev = j.opbrengsten || [], cost = j.kosten || [];
  const parents = new Set([...rev, ...cost].map((n) => n.parent_ledger_account_id).filter(Boolean));
  const leaves = (list, groupTotal) => list.filter((n) => !parents.has(n.ledger_account_id))
    .map((n) => ({ name: n.name, amount: signed(n.total, groupTotal) })).filter((c) => c.amount !== 0).sort((a, b) => b.amount - a.amount);
  const tax = (j.winstbelasting || []).reduce((s, n) => (/vennootschapsbelasting/i.test(n.name) ? s + Math.abs(num(n.total)) : s), 0);
  return {
    opbrengsten: Math.abs(num(j.total_opbrengsten)),
    kosten: Math.abs(num(j.total_kosten)),
    winst: num(j.profit_before_tax ?? j.possible_profit),
    winstbelasting: tax,
    winst_na_belasting: num(j.grand_total_profit ?? j.profit_before_tax),
    revenue: leaves(rev, j.total_opbrengsten),
    cost_groups: cost.filter((n) => n.depth === 1).map((n) => ({ name: n.name, amount: signed(n.total, j.total_kosten) })),
    cost_leaves: leaves(cost, j.total_kosten),
    months: (j.profit_loss_for_graph || []).map((g) => ({
      month: (g.period?.start_date || '').slice(0, 7),
      omzet: Math.abs(num(g.total_opbrengsten)), kosten: Math.abs(num(g.total_kosten)), winst: num(g.possible_profit),
    })).filter((m) => m.month),
  };
}
