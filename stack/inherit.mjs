// stack/inherit.mjs — SEAL 3, the pure part. A reader that is shown complaints a reviewer has already checked.
//   recall(memory, text, k)   the k remembered complaints that share the most words with this one. Code picks them;
//                             no model does. The very same text is never used. Ties keep the memory's own order.
//   tally(rows, drafts, keys, readFacts)   how many complaints had every fact right, and each fact's own count
//   verdicts(plain, memory, n)             the four bars of data/prereg-inherit.json, judged from two tallies
// Pure and total: what is not a list is an empty list, an unreadable draft counts as wrong, and nothing throws.
const wordsOf = (s) => new Set(String(s).toLowerCase().match(/[a-z]+/g));

export function recall(memory, text, k) {
  const list = Array.isArray(memory) ? memory.filter((m) => m && typeof m.text === 'string') : [];
  const w = wordsOf(text);
  return list
    .filter((m) => m.text !== text)
    .map((m) => ({ m, score: [...wordsOf(m.text)].filter((x) => w.has(x)).length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k).map((x) => x.m);
}

export function tally(rows, drafts, keys, readFacts) {
  const list = Array.isArray(rows) ? rows : [], ks = Array.isArray(keys) ? keys : [];
  const out = { n: list.length, allExact: 0, unreadable: 0, exactIds: [], facts: Object.fromEntries(ks.map((k) => [k, 0])) };
  for (const r of list) {
    let got = null;
    try { got = readFacts(drafts instanceof Map ? drafts.get(r.id) : undefined); } catch { got = null; }
    if (!got) { out.unreadable++; continue; }
    let all = true;
    for (const k of ks) { if (got[k] === r.facts[k]) out.facts[k]++; else all = false; }
    if (all) { out.allExact++; out.exactIds.push(r.id); }
  }
  return out;
}

export const BARS = { channel: 0.8, allExact: 0.8, lift: 10 };
export function verdicts(plain, memory, n) {
  const others = (t) => Object.entries(t.facts).filter(([k]) => k !== 'channel').reduce((s, [, v]) => s + v, 0);
  const need = Math.ceil(n * BARS.channel), needAll = Math.ceil(n * BARS.allExact), lift = memory.allExact - plain.allExact;
  return {
    N1: { pass: memory.facts.channel >= need, got: `${memory.facts.channel} of ${n} (without the memory ${plain.facts.channel})`, bar: `at least ${need} of ${n}` },
    N2: { pass: memory.allExact >= needAll, got: `${memory.allExact} of ${n} (without the memory ${plain.allExact})`, bar: `at least ${needAll} of ${n}` },
    N3: { pass: others(memory) >= others(plain), got: `${others(memory)} against ${others(plain)}`, bar: 'the other eight facts are right at least as often with the memory as without' },
    N4: { pass: lift >= BARS.lift, got: `${lift >= 0 ? '+' : ''}${lift}`, bar: `at least ${BARS.lift} more complaints with every fact right` },
  };
}

export default { recall, tally, verdicts, BARS };
