// page/house.mjs — the house layer: the crystal, the receipts and the fold-opener. It loads after app.mjs and changes
// nothing app.mjs does. Its numbers come from data/record.json and data/witness.json when the page opens (claim S9: no
// measured number is typed into the page); the percentages use app.mjs's own rule.
import CRYSTAL from '../vendor/house/crystal.js';
import { reveal, light, bindScroll } from '../vendor/house/house.js';

const $ = (id) => document.getElementById(id);
const get = (u) => fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
const pct = (a, n) => (n ? Math.round((1000 * a) / n) / 10 + '%' : '—');

const [rec, wit] = await Promise.all([get('data/record.json'), get('data/witness.json')]);
const faces = [], labels = [];
if (rec) {
  const r = rec.record, v = rec.verdicts, held = v.filter((x) => x.pass).length;
  const fill = { stack: pct(r.correct.stack, r.n), raw: pct(r.correct.raw, r.n), held: String(held), claims: String(v.length) };
  document.querySelectorAll('[data-rec]').forEach((e) => { const k = e.getAttribute('data-rec'); if (k in fill) e.textContent = fill[k]; });
  for (const x of v) { faces.push(x.pass === true); labels.push(x.id + ' · ' + x.what + ' · ' + (x.pass ? 'held' : 'failed, kept in view')); }
  $('facet').textContent = held + ' of ' + v.length + ' sealed claims held · the failures stay in view · point at the crystal';
}
if (wit) for (const k of wit.kernels) { faces.push(k.survived === 0); labels.push(k.file + ' · ' + k.killed + ' of ' + k.total + ' breaks caught'); }
const crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
if (crystal && faces.length) {
  crystal.setFaces(Array.from({ length: CRYSTAL.FACES }, (_, i) => (faces[i % faces.length] ? 1 : 3)));
  crystal.onHover((i) => { $('facet').textContent = labels[i % labels.length]; });
  bindScroll(crystal, 0.9);
}
const openTo = (id) => { const t = document.getElementById(id); if (!t) return false; for (let e = t; e; e = e.parentElement) if (e.tagName === 'DETAILS') e.open = true; t.scrollIntoView({ block: 'start' }); return true; };
document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return; const id = decodeURIComponent(a.getAttribute('href').slice(1)); if (id && openTo(id)) { e.preventDefault(); history.replaceState(null, '', '#' + id); } });
if (location.hash) openTo(decodeURIComponent(location.hash.slice(1)));
reveal(document);
light(document);
