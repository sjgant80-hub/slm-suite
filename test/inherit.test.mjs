// test/inherit.test.mjs — seal 3's pure part. Run: node --test test/inherit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import I, { recall, tally, verdicts, BARS } from '../stack/inherit.mjs';

const mem = (text) => ({ text });
test('recall: most shared words first, memory order between ties, never the same text, stops at k', () => {
  const m = [mem('paid by card online'), mem('bought over the counter in town'), mem('ordered by phone'), mem('bought over the counter')];
  assert.deepEqual(recall(m, 'I bought it over the counter', 2).map((x) => x.text), ['bought over the counter in town', 'bought over the counter']);
  assert.deepEqual(I.recall([mem('a b'), mem('a b c'), mem('a')], 'a b c d', 3).map((x) => x.text), ['a b c', 'a b', 'a']);
  assert.equal(recall(m, 'bought over the counter', 9).map((x) => x.text).includes('bought over the counter'), false);
  assert.equal(recall(m, 'bought over the counter', 9).length, 3);
  assert.deepEqual(recall(m, 'zzz', 1), [m[0]], 'no shared word: the memory in its own order');
  assert.deepEqual(recall(m, 'zzz', 0), []);
  assert.equal(recall(m, 'BOUGHT OVER THE COUNTER 99!', 1)[0], m[1], 'case and digits do not count; the remembered row itself comes back');
  assert.deepEqual(recall([mem('cat bird'), mem('cat cat cat dog'), mem('cat fish bird')], 'cat bird', 1).map((x) => x.text), ['cat fish bird'], 'the same text is skipped, and a word said three times counts once');
});

test('recall: skips what is not a remembered complaint, and never throws', () => {
  const good = mem('over the counter');
  assert.deepEqual(recall([null, 7, 'x', {}, { text: 5 }, good], 'counter', 9), [good]);
  for (const bad of [null, undefined, 7, 'm', {}]) assert.deepEqual(recall(bad, 'counter', 3), []);
  assert.deepEqual(recall([good], null, 3), [good]);
});

const KEYS = ['kind', 'channel', 'price'];
const rows = [{ id: 'a', facts: { kind: 'goods', channel: 'shop', price: 5 } }, { id: 'b', facts: { kind: 'service', channel: 'phone', price: 9 } }, { id: 'c', facts: { kind: 'goods', channel: 'online', price: 1 } }];
const read = (t) => (t === undefined ? null : JSON.parse(t));

test('tally: counts each fact, and the complaints with every fact right', () => {
  const d = new Map([['a', '{"kind":"goods","channel":"shop","price":5}'], ['b', '{"kind":"service","channel":"online","price":9}'], ['c', '{"kind":"service","channel":"online","price":2}']]);
  assert.deepEqual(tally(rows, d, KEYS, read), { n: 3, allExact: 1, unreadable: 0, exactIds: ['a'], facts: { kind: 2, channel: 2, price: 2 } });
  assert.deepEqual(I.tally(rows, d, KEYS, read), tally(rows, d, KEYS, read));
});

test('tally: an unreadable or missing draft counts as wrong on every fact, and nothing throws', () => {
  const d = new Map([['a', '{"kind":"goods","channel":"shop","price":5}'], ['b', 'not json']]);
  assert.deepEqual(tally(rows, d, KEYS, read), { n: 3, allExact: 1, unreadable: 2, exactIds: ['a'], facts: { kind: 1, channel: 1, price: 1 } });
  assert.deepEqual(tally(rows, null, KEYS, read), { n: 3, allExact: 0, unreadable: 3, exactIds: [], facts: { kind: 0, channel: 0, price: 0 } });
  assert.deepEqual(tally(null, d, KEYS, read), { n: 0, allExact: 0, unreadable: 0, exactIds: [], facts: { kind: 0, channel: 0, price: 0 } });
  assert.deepEqual(tally(rows, d, null, read), { n: 3, allExact: 1, unreadable: 2, exactIds: ['a'], facts: {} }, 'with no fact to check, a readable draft has nothing wrong');
});

const T = (allExact, channel, kind, price) => ({ n: 40, allExact, facts: { channel, kind, price } });
test('verdicts: the four bars, each at its edge', () => {
  assert.deepEqual(BARS, { channel: 0.8, allExact: 0.8, lift: 10 });
  const v = verdicts(T(20, 21, 38, 39), T(32, 32, 38, 39), 40);
  assert.deepEqual(v.N1, { pass: true, got: '32 of 40 (without the memory 21)', bar: 'at least 32 of 40' });
  assert.deepEqual(v.N2, { pass: true, got: '32 of 40 (without the memory 20)', bar: 'at least 32 of 40' });
  assert.deepEqual(v.N3, { pass: true, got: '77 against 77', bar: 'the other eight facts are right at least as often with the memory as without' });
  assert.deepEqual(v.N4, { pass: true, got: '+12', bar: 'at least 10 more complaints with every fact right' });
  const w = I.verdicts(T(22, 21, 38, 39), T(31, 31, 38, 38), 40);
  assert.equal(w.N1.pass, false); assert.equal(w.N2.pass, false); assert.equal(w.N3.pass, false); assert.equal(w.N4.pass, false);
  assert.equal(w.N3.got, '76 against 77'); assert.equal(w.N4.got, '+9');
  assert.equal(verdicts(T(22, 21, 38, 39), T(32, 40, 38, 39), 40).N4.pass, true, 'a lift of exactly 10 meets the bar');
  assert.equal(verdicts(T(30, 21, 38, 39), T(25, 21, 39, 39), 40).N4.got, '-5');
  assert.equal(verdicts(T(25, 21, 38, 39), T(25, 21, 39, 39), 40).N4.got, '+0', 'no change is written +0');
  assert.equal(verdicts(T(1, 1, 1, 1), T(4, 4, 1, 1), 5).N1.bar, 'at least 4 of 5');
  assert.equal(verdicts(T(1, 1, 1, 1), T(4, 4, 1, 1), 6).N2.bar, 'at least 5 of 6', '0.8 of 6 is 4.8, so 5 are needed');
  assert.equal(verdicts(T(0, 0, 3, 1), T(0, 9, 1, 3), 40).N3.pass, true, 'channel itself is left out of the other facts');
  assert.equal(verdicts(T(0, 9, 3, 1), T(0, 0, 1, 3), 40).N3.got, '4 against 4');
  assert.equal(verdicts(T(0, 9, 3, 2), T(0, 0, 1, 3), 40).N3.pass, false, '4 against 5');
});
