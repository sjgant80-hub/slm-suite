// The page and the files, held to CLAIMS.md: S9 (no measured number typed into the page), S10 (licences: every provision
// with its legislation.gov.uk address and the OGL; the base model's Apache-2.0 licence beside the adapter), the pins, seal
// 2 naming what the held-out set was read with, the human contract on the page, and the credits.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import M from '../stack/memo.mjs';

const ROOT = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), 'utf8');
const sha = (p) => createHash('sha256').update(readFileSync(new URL(p, ROOT))).digest('hex');
const html = read('index.html'), app = read('app.mjs');

test('S10: every provision carries its legislation.gov.uk address and the OGL; the base model\'s licence ships with the adapter', () => {
  const law = JSON.parse(read('verticals/legal/law.json'));
  assert.match(law.licence, /Open Government Licence v3\.0/);
  assert.equal(law.verified, '2026-11-09');
  for (const p of law.provisions) { assert.match(p.url, /^https:\/\/www\.legislation\.gov\.uk\/(ukpga|uksi)\/\d{4}\/\d+\/(section|regulation)\/\d+$/, p.id); assert.ok(p.cite && p.says, p.id); }
  assert.equal(new Set(law.provisions.map((p) => p.id)).size, law.provisions.length);
  assert.match(read('adapter/legal/LICENSE-Qwen2.5'), /Apache License\s+Version 2\.0/);
  assert.match(html, /Open Government Licence v3\.0/);
  assert.match(html, /Qwen2\.5-0\.5B-Instruct, the Qwen team, Apache-2\.0/);
});
test('the pins: every vendored file is the bytes it came as', () => {
  const pinned = new Map();
  for (const s of JSON.parse(read('vendor/SOURCES.json')).sources) for (const f of s.files) pinned.set(f.path, f.sha256);
  const files = [];
  (function walk(d) { for (const n of readdirSync(new URL(d, ROOT))) { const p = d + '/' + n; if (statSync(new URL(p, ROOT)).isDirectory()) walk(p); else files.push(p); } })('vendor');
  for (const f of files.filter((x) => x !== 'vendor/SOURCES.json')) { assert.ok(pinned.has(f), f + ' is not pinned'); assert.equal(sha(f), pinned.get(f), f + ' changed'); }
});
test('seal 2 names the adapter, the data and the code the held-out set was read with', () => {
  const seal = read('SEAL2.md');
  for (const f of ['adapter/legal/adapter_model.safetensors', 'data/train.jsonl', 'data/held.jsonl', 'stack/gate.mjs', 'stack/memo.mjs', 'stack/score.mjs', 'verticals/legal/library.mjs', 'verticals/legal/vertical.mjs', 'verticals/legal/law.json', 'tools/infer.py'])
    assert.ok(seal.includes(sha(f)), f);
});
test('S9: no measured number is typed into the page', () => {
  const r = JSON.parse(read('data/record.json')).record, forms = new Set();
  const pct = (a, n) => Math.round((1000 * a) / n) / 10 + '%';
  for (const [a, n] of [[r.correct.stack, r.n], [r.correct.raw, r.n], [r.correct.baseStack, r.n], [r.facts.tuned, r.n], [r.facts.base, r.n]]) if (a > 0 && a < n) forms.add(pct(a, n));
  for (const [a, n] of [[r.abstain.abstainedOnIncomplete, r.abstain.incomplete], [r.s75.proposedWhereApplies, r.s75.applies]]) if (a > 9) forms.add(a + ' of the ' + n);
  const visible = html.replace(/<style>[\s\S]*?<\/style>/, '').replace(/style="[^"]*"/g, '');
  for (const s of forms) assert.equal(visible.includes(s), false, 'the page has "' + s + '" typed in; it must come from the record');
  assert.match(app, /pct\(r\.correct\.stack, r\.n\)/);
});
test('the page explains itself, keeps the human contract, talks only to itself, and carries its credits', () => {
  for (const id of ['result', 'watch', 'try', 'what', 'words', 'start', 'how', 'blueprint', 'contract', 'adoption', 'paper', 'business']) assert.match(html, new RegExp('<section id="' + id + '"'), id);
  assert.match(html, /It does not give legal advice, decide anything, file anything or send anything\./);
  assert.match(html, /A claim that misses its bar is kept and shown as failed\./);
  assert.match(app, /pass \? 'PASSED' : 'FAILED'/);
  assert.match(M.LABEL, /^ASSISTS ONLY\. A qualified human must review this/);
  assert.match(html, /connect-src 'self'/);
  assert.match(html, /Powered by the Konomi architecture, created by Thomas Frumkin/);
  assert.equal(/£\s?\d|\$\s?\d|per seat|\/mo\b/i.test(html), false, 'no price of ours on the page');
  assert.equal(/my-estate-graph/.test(html + app), false);
  for (const f of ['CLAIMS.md', 'SEAL2.md', 'LICENSE', 'NOTICE', 'verticals/legal/law.json']) assert.ok(existsSync(new URL(f, ROOT)), f);
});

test('the raw model\'s empty answers: the probe re-asked exactly the empty ones, and the page reads it', () => {
  const app = readFileSync(new URL('app.mjs', ROOT), 'utf8');
  assert.match(app, /json\('data\/raw-probe\.json'\)/);
  assert.match(app, /PROBE\.empty === empties\.length/, 'the reason is shown only when the probe covers every empty answer');
  if (!existsSync(new URL('data/drafts-raw.jsonl', ROOT))) return;
  const empty = readFileSync(new URL('data/drafts-raw.jsonl', ROOT), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((d) => d.output === '').map((d) => d.id);
  if (!empty.length) return;
  const probe = JSON.parse(readFileSync(new URL('data/raw-probe.json', ROOT), 'utf8'));
  assert.equal(probe.empty, empty.length);
  assert.deepEqual(probe.probes.map((p) => p.id), empty);
  assert.equal(Object.values(probe.errors).reduce((a, b) => a + b, 0), empty.length);
});

// ── added 2026-11-16, after a cold buyer walk: what the page says must be what the code does ──
test('no id is used twice on the page (a duplicate sent the memo timing into the Try-it box)', () => {
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  assert.deepEqual(dup, [], 'duplicate ids: ' + dup.join(', '));
  for (const m of app.matchAll(/\$\('([^']+)'\)/g)) assert.ok(ids.includes(m[1]), 'app.mjs writes #' + m[1] + ', which the page does not have');
});

test('the page does not claim more than the gate does: the summary line is the model\'s own words, and says so', () => {
  assert.equal(/Nothing reaches the memo unless the library gave it/.test(html), false, 'the summary line reaches the memo ungrounded');
  assert.equal(/nothing ungrounded reaches the memo/i.test(html), false);
  assert.equal(/<li>It does not guess a missing fact\. It abstains/.test(html), false, 'it guesses the item when the complaint leaves it out');
  assert.match(html, /No provision, remedy or date reaches the memo unless the library gave it/);
  assert.match(html, /One line is the model's own words/);
  assert.match(app, /from '\.\/audit\/summary\.mjs'/, 'the page checks each summary live');
  const after = JSON.parse(readFileSync(new URL('data/after-seal.json', ROOT), 'utf8'));
  assert.equal(after.summaryAudit, 'data/summary-audit.json');
  for (const k of ['summaryAudit', 'rawFair']) if (after[k] !== null) assert.ok(existsSync(new URL(after[k], ROOT)), after[k] + ' is listed but missing');
  assert.match(app, /json\('data\/after-seal\.json'\)/, 'the page reads which post-seal records exist, so it never fetches a missing one');
});

test('the summary audit is the rule on the page, and its record matches the committed drafts', async () => {
  const A = (await import('../audit/summary.mjs')).default;
  const a = JSON.parse(readFileSync(new URL('data/summary-audit.json', ROOT), 'utf8'));
  assert.equal(a.n, 80); assert.equal(a.rows.length, 80);
  const held = new Map(readFileSync(new URL('data/held.jsonl', ROOT), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).map((r) => [r.id, r]));
  for (const x of a.rows) assert.equal(A.checkSummary(held.get(x.id).text, x.summary).invented, x.invented, x.id);
  assert.equal(a.invented, a.rows.filter((x) => x.invented).length);
  // the rule catches the example a buyer sees first, and passes a faithful one
  assert.equal(A.checkSummary('Bought over the counter. Work completed. The finish is shoddy.', 'The client says a boiler service by X was done badly.').invented, true);
  assert.equal(A.checkSummary('A dispute with X over a winter coat. It developed a crack.', 'The client says a winter coat from X developed a crack.').invented, false);
  assert.equal(A.checkSummary('over a air fryer', 'The client says a pair of air fryers from X kept freezing.').invented, true);
  assert.doesNotThrow(() => A.checkSummary(undefined, 42));
});

test('the post-seal audit kernel\'s witness receipt is for the kernel and tests as they are now', () => {
  const w = JSON.parse(readFileSync(new URL('data/witness-audit.json', ROOT), 'utf8'));
  assert.equal(w.sha256, sha('audit/summary.mjs'), 'audit/summary.mjs changed since its gate ran: re-run witness and update the receipt');
  assert.equal(w.tests.sha256, sha('test/audit.test.mjs'), 'test/audit.test.mjs changed since the gate ran');
  assert.equal(w.killed, w.total); assert.equal(w.survived, 0);
});

// ---- the house standard (tools/build-house.mjs): the page holds to it and cannot drift back ------------------------
// The seven-rule ship gate and the reading check, vendored byte for byte from the house standard (pinned above); index.html
// is exactly what tools/build-house.mjs builds from page/legacy.html and the records; nothing the old page said is lost;
// app.mjs is loaded as before; and the policy still allows scripts and requests from this site only.
import STANDARD from '../vendor/house/standard.mjs';
import { check as plain } from '../vendor/house/plain.mjs';
import { build } from '../tools/build-house.mjs';
const flat = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();

test('house: the page passes all seven house-standard rules and the reading check', () => {
  const r = STANDARD.check(html), p = plain(html);
  assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join('\n'));
  assert.equal(p.pass, true, p.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join('\n'));
});
test('house: index.html is exactly what tools/build-house.mjs builds', () => {
  assert.equal(html.split('\r\n').join('\n'), build(), 'run node tools/build-house.mjs');
});
test('house: nothing the old page said is lost, and app.mjs still runs the page', () => {
  const legacy = read('page/legacy.html'), have = flat(html);
  const lost = [...new Set(flat(legacy.slice(legacy.indexOf('<body'))).split(' ').filter((w) => w.length > 3 && !have.includes(w)))];
  assert.deepEqual(lost, [], 'the old page lost words');
  assert.match(html, /<script type="module" src="app\.mjs"><\/script>/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/, 'no inline script: the policy allows this site\'s files only');
  assert.match(html, /script-src 'self';/);
  assert.doesNotMatch(html, /<(img|script|iframe|link)\b[^>]*\b(src|href)="https?:/i, 'nothing loaded from another site');
});
test('house: the credit line, the supplier, support terms and the name Kar are on the page', () => {
  const t = flat(html);
  for (const s of ['Powered by the Konomi architecture, created by Thomas Frumkin.', 'AI Native Solutions', 'Built by Kar', 'Support is agreed per deployment']) assert.ok(t.includes(s), s);
});
test('house: every failed sealed claim is named before any fold, in an element the page marks as failed', () => {
  const failed = JSON.parse(read('claims.json')).claims.filter((c) => c.pass === false).map((c) => c.id);
  let open = html.slice(html.indexOf('<body')); for (;;) { const t = open.replace(/<details\b(?:(?!<details\b)[\s\S])*?<\/details>/g, ' '); if (t === open) break; open = t; }
  assert.ok(failed.length > 0, 'the record has failed claims, so this test must see them');
  const row = (id) => { const at = open.indexOf(`data-claim="${id}"`); if (at < 0) return ''; const start = open.lastIndexOf('<div', at); return open.slice(start, open.indexOf('</div></div>', at)); };
  for (const id of failed) {
    const r = row(id);
    assert.ok(r.startsWith('<div class="srow red"'), `failed claim ${id} is not in a red row before any fold`);
    assert.ok(r.includes('<span class="tag rd">FAILED</span>'), `failed claim ${id} is not marked FAILED`);
  }
  for (const c of JSON.parse(read('claims.json')).claims.filter((x) => x.pass)) assert.ok(row(c.id).includes('HELD'), c.id);
});
