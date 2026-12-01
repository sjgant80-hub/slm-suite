#!/usr/bin/env node
// tools/inherit-eval.mjs — SEAL 3's judgement (glue). Refuses to run unless data/prereg-inherit.json names the test
// file, the memory file and the adapter by their SHA-256, so the bars were fixed against exactly these. Scores the two
// sets of drafts with stack/inherit.mjs and writes data/inherit-record.json; `--check` re-derives it byte for byte.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import G from '../stack/gate.mjs';
import V from '../verticals/legal/vertical.mjs';
import I from '../stack/inherit.mjs';

const ROOT = new URL('../', import.meta.url);
const raw = (p) => readFileSync(new URL(p, ROOT));
const read = (p) => raw(p).toString('utf8');
const sha = (p) => createHash('sha256').update(raw(p)).digest('hex');
const stop = (why) => { console.error('inherit-eval: ' + why); process.exit(1); };
if (!existsSync(new URL('data/prereg-inherit.json', ROOT))) stop('no data/prereg-inherit.json: no bar was fixed, so nothing may be judged');
const pre = JSON.parse(read('data/prereg-inherit.json'));
for (const f of ['data/inherit-test.jsonl', 'data/inherit-memory.jsonl', 'adapter/legal/adapter_model.safetensors', 'stack/inherit.mjs', 'stack/gate.mjs'])
  if (pre.sha256[f] !== sha(f)) stop(f + ' is not the file the bars were fixed against');
const jl = (p) => read(p).trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
const rows = jl('data/inherit-test.jsonl');
const by = (p) => { const m = new Map(jl(p).map((d) => [d.id, d.output])); if (m.size !== rows.length) stop(p + ' has ' + m.size + ' drafts for ' + rows.length + ' complaints'); return m; };
const facts = (text) => G.readFacts(text, V.SCHEMA);
const plain = I.tally(rows, by('data/inherit-drafts-plain.jsonl'), V.FACT_KEYS, facts), memory = I.tally(rows, by('data/inherit-drafts-memory.jsonl'), V.FACT_KEYS, facts);
const metaP = JSON.parse(read('data/inherit-drafts-plain.jsonl.meta.json')), metaM = JSON.parse(read('data/inherit-drafts-memory.jsonl.meta.json'));
const out = JSON.stringify({ build: 'slm-suite/seal-3-inherit', n: rows.length, k: pre.setup.k, plain, memory, verdicts: I.verdicts(plain, memory, rows.length),
  local: { networkDisabled: metaP.networkDisabled === true && metaM.networkDisabled === true && metaP.blockedConnects === 0 && metaM.blockedConnects === 0, sameAdapter: metaP.adapterSha256 === metaM.adapterSha256 && metaP.adapterSha256 === pre.sha256['adapter/legal/adapter_model.safetensors'] } }, null, 1) + '\n';
if (process.argv.includes('--check')) {
  const same = read('data/inherit-record.json') === out;
  console.log(same ? 'SEAL 3 RECORD REPRODUCED' : 'SEAL 3 RECORD DIFFERS'); process.exit(same ? 0 : 1);
}
writeFileSync(new URL('data/inherit-record.json', ROOT), out);
const v = JSON.parse(out).verdicts;
for (const [id, x] of Object.entries(v)) console.log(id, x.pass ? 'MET   ' : 'MISSED', x.got, '· bar:', x.bar);
