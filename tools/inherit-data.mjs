#!/usr/bin/env node
// tools/inherit-data.mjs — SEAL 3 data (glue). A FRESH set of 80 complaints from the held-out bank, seed 31. The 80
// complaints of seal 2 (seed 23) are not used: both readers have read those already.
//   the first 40 are THE MEMORY: complaints whose facts a reviewer has confirmed. Here that is the facts each was
//     written from, which is what a careful reviewer would correct the reader's draft to.
//   the last 40 are THE TEST. Each is asked twice: plain (the seal 2 prompt), and with the K = 3 remembered complaints
//     that share the most words with it laid out first as question and answer. Code picks them (stack/inherit.mjs).
// The memory and the test use the same six held-out phrasings. That is the claim being tested: once a reviewer has
// confirmed a few complaints, later ones worded the same way are read right. It is not a claim about new wording.
// `--check` re-derives both files byte for byte.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import S from '../verticals/legal/scenarios.mjs';
import V from '../verticals/legal/vertical.mjs';
import { recall } from '../stack/inherit.mjs';

export const FRESH = { n: 80, seed: 31, memory: 40, k: 3 };
const OUT = new URL('../data/', import.meta.url);
const sha = (s) => createHash('sha256').update(s).digest('hex');
const lines = (rows) => rows.map((r) => JSON.stringify(r)).join('\n') + '\n';

const all = S.make(FRESH.n, FRESH.seed, 'held', V.TODAY).map((x, i) => ({ ...x, id: 'fresh-' + i }));
const seal2 = new Set(S.make(80, 23, 'held', V.TODAY).map((x) => x.text));
const mem = all.slice(0, FRESH.memory), tests = all.slice(FRESH.memory);
const memory = lines(mem.map((x) => ({ id: x.id, today: x.today, text: x.text, facts: x.facts, summary: x.summary })));
const test = lines(tests.map((x) => ({
  id: x.id, today: x.today, prompt: V.slmPrompt(x.text, x.today),
  turns: recall(mem, x.text, FRESH.k).map((m) => ({ from: m.id, user: V.slmPrompt(m.text, m.today), assistant: V.slmTarget(m.facts, m.summary) })),
  text: x.text, facts: x.facts, summary: x.summary,
})));
const sameAsSeal2 = all.filter((x) => seal2.has(x.text)).length, sameAsMemory = tests.filter((x) => mem.some((m) => m.text === x.text)).length;

if (process.argv.includes('--check')) {
  const same = readFileSync(new URL('inherit-memory.jsonl', OUT), 'utf8') === memory && readFileSync(new URL('inherit-test.jsonl', OUT), 'utf8') === test;
  console.log(same ? 'SEAL 3 DATA REPRODUCED · memory ' + sha(memory).slice(0, 12) + ' · test ' + sha(test).slice(0, 12) : 'SEAL 3 DATA DIFFERS');
  process.exit(same ? 0 : 1);
}
writeFileSync(new URL('inherit-memory.jsonl', OUT), memory);
writeFileSync(new URL('inherit-test.jsonl', OUT), test);
const count = (rows) => rows.reduce((a, x) => { a[x.facts.channel] = (a[x.facts.channel] || 0) + 1; return a; }, {});
console.log('memory ' + mem.length + ' (sha ' + sha(memory) + ') channels ' + JSON.stringify(count(mem)));
console.log('test ' + tests.length + ' (sha ' + sha(test) + ') channels ' + JSON.stringify(count(tests)));
console.log('texts also in the seal 2 set: ' + sameAsSeal2 + ' · test texts also in the memory: ' + sameAsMemory);
