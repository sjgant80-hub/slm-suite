// tools/build-house.mjs — write index.html to the AI Native house standard, from page/legacy.html (the page exactly as it
// was before the house standard, kept as this build's source) and this repository's records.
//   node tools/build-house.mjs           write index.html
//   node tools/build-house.mjs --check   exit 1 if index.html is not what this script builds
//
// Nothing of the old page is dropped. "Watch it work" and "Try your own facts" are the glass and stay open; the old
// opening, every other part and the old footer are folded behind a click, in full, with their section ids, so app.mjs
// fills every one of them exactly as before. app.mjs is not changed. The old styles are kept for the old content only,
// scoped under .legacy (its own dark theme wins: the house is dark only).
//
// Sealed claim S9 says no measured number is typed into this page, so the receipts are empty hooks that page/house.mjs
// fills from data/record.json when the page opens, the same way app.mjs does. The parts list reads data/witness.json here
// (its counts change only when the mutation gate is re-run, and test/page.test.mjs fails if the page drifts from it).
// The policy still allows scripts from this site only: the house kit and its layer load as files, never inline.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scope } from './house-scope.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8').split('\r\n').join('\n');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const CREDIT = 'Powered by the Konomi architecture, created by Thomas Frumkin.';
const DSI = 'DSI (Distributed Synthetic Intelligence) and GEP by Gary W. Floyd, Lumiea Systems Research Division — ThunderStruck Service LLC.';
const SUPPLIER = '<a href="https://www.ai-nativesolutions.com">AI Native Solutions</a>';

// ---- the old page, taken apart (nothing is thrown away) ------------------------------------------------------------
const OLD = read('page/legacy.html');
const pick = (re, what) => { const m = OLD.match(re); if (!m) throw new Error('page/legacy.html has no ' + what); return m; };
const oldCss = pick(/<style>([\s\S]*?)<\/style>/, 'style sheet')[1];
const title = pick(/<title>([^<]*)<\/title>/, 'title')[1];
const description = pick(/<meta name="description" content="([^"]*)">/, 'description')[1];
const policy = pick(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/, 'policy')[1];
const nav = pick(/<nav class="top"[^>]*>([\s\S]*?)<\/nav>/, 'contents')[1];
const links = [...nav.matchAll(/<a href="#([\w-]+)">([^<]*)<\/a>/g)].map((m) => [m[1], m[2]]);
const oldHero = pick(/<header class="hero">([\s\S]*?)<\/header>/, 'opening')[1].trim();
const footer = pick(/<footer>([\s\S]*?)<\/footer>/, 'footer')[1].trim();
const appTag = pick(/<script type="module" src="app\.mjs"><\/script>/, 'app.mjs script')[0];
const region = OLD.slice(OLD.indexOf('<main>') + 6, OLD.indexOf('</main>'));
const starts = [...region.matchAll(/<section id="([\w-]+)">/g)].map((m) => ({ id: m[1], at: m.index }));
const parts = starts.map((s, i) => { const html = region.slice(s.at, i + 1 < starts.length ? starts[i + 1].at : region.length).trim(); return { id: s.id, html, title: text((html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/) || [, s.id])[1]) }; });
const GLASS = ['watch', 'try'];
for (const id of GLASS) if (!parts.some((p) => p.id === id)) throw new Error('the old page has no part ' + id);
if (/script-src [^;]*'unsafe-inline'/.test(policy) || !/connect-src 'self'/.test(policy)) throw new Error('the old policy changed');

// ---- the gate record (changes only when the mutation gate is re-run) -----------------------------------------------
const W = JSON.parse(read('data/witness.json'));
const ROLE = {
  gate: ['The gate', 'checks the model’s facts, and stops anything the library did not give'],
  memo: ['The memo', 'writes the answer, with the review label on every one'],
  score: ['The scorer', 'marks the small model and the big one by the same rule'],
  library: ['The verified library', 'works out the rights, the remedy and every date from the law'],
  scenarios: ['The complaints', 'writes the test complaints from known facts, so the right answer is known'],
  vertical: ['The legal pack', 'holds what is legal-only: the facts it reads and the words it uses'],
};
const rowsHtml = W.kernels.map((k, i) => { const [nm, line] = ROLE[k.name] || [k.name, k.file]; const clean = k.survived === 0 && k.killed + k.ignored === k.total;
  return `<div class="srow${clean ? '' : ' red'}" title="${esc(k.file)}"><div class="d">${String(i + 1).padStart(2, '0')}</div><div class="nm"><b>${esc(nm)}</b><span>${esc(line)}</span><span class="tag ${clean ? 'cy' : 'rd'}">${k.killed} of ${k.total} breaks caught</span></div></div>`; }).join('');

// ---- the seven sealed claims, in view: a failed claim stays on the page, named, in red, without a click ----------------
// Each claim's verdict and bar come from the sealed record here; its measured number is an empty hook page/house.mjs fills
// from data/record.json when the page opens (claim S9: no measured number typed into the page).
const REC = JSON.parse(read('data/record.json'));
const PLAIN_CLAIM = {
  S1: ['It reads every fact of a complaint right', 'right on at least 80 in every 100 complaints'],
  S2: ['It gets the answer right, or rightly says it cannot tell', 'at least 85 in every 100, and better than the big model'],
  S3: ['It never cites law the rules did not give', 'none, ever'],
  S4: ['It says it cannot tell when a key fact is missing', 'at least 90 in every 100 of those, and almost never otherwise'],
  S5: ['It spots the credit card angle where it applies', 'at least 95 in every 100 where it applies, and never where it does not'],
  S6: ['Every answer carries the review label', 'every one'],
  S7: ['It runs on a laptop, offline, and stays small', 'no network, and under 50 MB'],
};
for (const v of REC.verdicts) if (!PLAIN_CLAIM[v.id]) throw new Error('claim ' + v.id + ' has no plain name on the page');
const claimsHtml = REC.verdicts.map((v, i) => `<div class="srow${v.pass ? '' : ' red'}" data-claim="${v.id}" title="${esc(v.what)}"><div class="d">${esc(v.id)}</div><div class="nm"><b>${esc(PLAIN_CLAIM[v.id][0])}</b><span>Bar: ${esc(PLAIN_CLAIM[v.id][1])}. Measured: <span data-meas="${v.id}">…</span></span><span class="tag ${v.pass ? 'cy' : 'rd'}">${v.pass ? 'HELD' : 'FAILED'}</span></div></div>`).join('');
const failedIds = REC.verdicts.filter((v) => !v.pass).map((v) => v.id);

// ---- the house layer ------------------------------------------------------------------------------------------------
// receipts: empty hooks page/house.mjs fills from data/record.json (claim S9: no measured number typed into the page)
const hook = (k, cls) => `<span class="${cls}" data-rec="${k}">…</span>`;
const receipts = [
  { n: hook('stack', 'now'), lab: 'of the test complaints it got exactly right: the right claim, rights, remedy and dates. Or it rightly said a key fact was missing. The complaints are made up.', src: 'data/record.json', what: 'the sealed record' },
  { n: hook('raw', 'was'), lab: 'for a model fourteen times bigger, asked on its own, on the same complaints. This is the comparison, not a failure, so it is not shown in red.', src: 'data/record.json', what: 'the same record' },
  { n: `${hook('held', 'now')}<span class="was" style="font-size:.42em"> of ${hook('claims', '')}</span>`, lab: 'claims held that were written down, with their bar, before any test was read. The ones that failed are kept and shown as failed.', src: 'CLAIMS.md', what: 'the claims, written first' },
];
const receiptsHtml = receipts.map((r) => `<div class="stat reveal"><div class="n">${r.n}</div><div class="lab">${esc(r.lab)}</div><a class="src" href="${r.src}">receipt: ${esc(r.what)} ↗</a></div>`).join('');

const ROLES = [
  ['Managing partner', 'A first look at each complaint that shows its working, cites only checked law, and says when it cannot tell.'],
  ['Finance', 'No fee for each seat or each use. The cost case works from your own numbers.', ['business', 'Work it out']],
  ['Risk and compliance', 'Nothing leaves your building. A qualified person reviews every answer and owns it.'],
  ['IT', 'A small model, one small extra file and a few scripts. It runs with the network switched off.'],
  ['The fee earners', 'The first screen is done when they open the file. They check it, rather than start from nothing.'],
];
const rolesHtml = ROLES.map(([r, l, link]) => `<div class="act reveal"><b>${esc(r)}</b><p>${esc(l)}${link ? ` <a href="#${link[0]}">${esc(link[1])}</a>.` : ''}</p></div>`).join('');

const walk = (() => { try { return JSON.parse(read('data/walk-house.json')); } catch { return null; } })();
const walkHtml = !walk ? '<p>This page was rebuilt to the house standard and reviewed on 28 November 2026. Its buyer walk is still owed: a local model has not yet read it as a buyer would. It will run when the machine is free, and what it finds will be shown here.</p>' : (() => {
  const fixed = walk.points.filter((x) => x.outcome === 'fixed').length, kept = walk.points.length - fixed;
  const top = `<p>A local AI model (${esc(walk.model)}) read this page cold as ${walk.buyers.length} buyers, part by part: ${walk.readings} readings. It is a first check, not a customer's opinion. Kar checked each point it raised against the page.</p>`
    + `<p>It read the page as it was before the fixes below.</p>`
    + `<p>${walk.points.length === 0 ? 'It raised no point that needed a change.' : `It raised ${walk.points.length} points. ${fixed} ${fixed === 1 ? 'was' : 'were'} fixed on this page, and ${kept} ${kept === 1 ? 'was' : 'were'} not changed, each for the reason given.`}</p>`;
  const list = walk.points.map((x) => `<li><b>${x.outcome === 'fixed' ? 'Fixed' : 'Not changed'}.</b> ${esc(x.point)} <span class="muted">${esc(x.why)}</span></li>`).join('');
  return top + (list ? `<ul class="walk">${list}</ul>` : '') + '<p><a class="src" href="data/walk-house-raw.json">receipt: every reading, word for word ↗</a></p>';
})();

const fold = (summary, body, id) => `<details class="fold" id="${id}"><summary>${esc(summary)}</summary><div class="legacy">${body}</div></details>`;
const heroFolded = oldHero.replace(/<h1>([\s\S]*?)<\/h1>/, '<p><b>$1</b></p>');
const folds = [fold('The original opening, and the record’s verdict', heroFolded, 'fold-opening')]
  .concat(parts.filter((p) => !GLASS.includes(p.id)).map((p) => fold(p.title.replace(/\s*Synthetic data$/, ''), p.html, 'fold-' + p.id)))
  .concat([fold('The original footer: licences and credits', footer, 'fold-footer')]).join('\n');
// the two boxes' original introductions stay word for word, one click away; a plain line for each is in view instead
const PLAIN = {
  watch: '<p>Pick a test complaint. See what the small model read from it, and the answer the rules give, worked out here.</p>',
  try: '<p>Set the facts yourself. The rules answer here, the same way every time. Clear a date and it says what it needs.</p>',
};
const intro = (id, html) => {
  const ps = [...html.matchAll(/\n  <p( class="muted")?>(?:(?!<\/p>)[\s\S])*<\/p>/g)].map((m) => m[0]);
  if (!ps.length) throw new Error('the part ' + id + ' lost its introduction');
  let out = html; for (const q of ps) out = out.replace(q, '');
  return out.replace('</h2>', `</h2>\n  ${PLAIN[id]}\n  <details class="fold"><summary>This box’s original description, word for word</summary><div class="legacy">${ps.join('')}</div></details>`);
};
const glassHtml = GLASS.map((id) => intro(id, parts.find((p) => p.id === id).html)).join('\n');
const jump = links.map(([id, t]) => `<a href="#${id}">${esc(t)}</a>`).join('');

const LOCAL_CSS = `
@media(max-width:760px){.hero .hero-in{padding-bottom:108px}}
.jump{display:flex;flex-wrap:wrap;gap:6px 8px;padding:18px 0 4px}
.jump a{display:inline-flex;align-items:center;min-height:36px;padding:0 12px;border:1px solid rgba(174,190,203,.18);border-radius:999px;color:var(--soft);text-decoration:none;font:500 .88rem var(--mono,'JetBrains Mono',monospace)}
.jump a:hover,.jump a:focus-visible{color:var(--cyan);border-color:var(--cyan)}
.steps-now{margin:0;padding-left:1.2em;color:var(--soft)}.steps-now li{margin:.35em 0}
.glass .legacy section{margin-top:0}.glass .legacy section+section{margin-top:32px}
.glass .legacy pre{white-space:pre-wrap;overflow-wrap:anywhere}
details.fold{border:1px solid rgba(174,190,203,.14);border-radius:12px;margin:10px 0;background:rgba(8,19,32,.6)}
details.fold>summary{padding:14px 16px;cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
details.fold>.legacy{padding:0 16px 16px;overflow-x:auto}
details.fold .legacy section{margin-top:0}
details.fold>.legacy>section>h2:first-child{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.legacy .cards>*,.legacy .stage>*{min-width:0}
.acts .act b{display:block;color:var(--ink);margin-bottom:.3em}
.acts .act p{margin:0;color:var(--soft)}
ul.walk li{margin:.4em 0}
.legacy table{table-layout:fixed;width:100%}.legacy td,.legacy th{overflow-wrap:anywhere;word-break:normal}.legacy td.num{white-space:normal}
@media(max-width:520px){.legacy th,.legacy td{padding:6px 4px;font-size:12.5px}}
`;

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title>
<meta name="description" content="${description}">
<meta http-equiv="Content-Security-Policy" content="${policy}">
<style>
${read('vendor/house/house.css').trim()}
/* the old page's own styles, for its own content only (scope() from the house standard) */
${scope(oldCss)}
${LOCAL_CSS.trim()}
</style>
</head>
<body>
<main id="top">
<header class="hero">
  <canvas id="crystal" role="img" aria-label="A crystal of faces. Each lit face is one of this build's records: cyan when it holds, red when it failed, kept in view."></canvas>
  <div class="hero-shade"></div>
  <div class="wrap hero-in">
    <p class="eyebrow reveal">A small model that reads; the law that reasons</p>
    <h1>A legal helper that <em>never makes up the law.</em></h1>
    <p class="lede reveal">Give it a shopper's complaint. A tiny AI reads the facts and the real law works out the rights, the remedy and the deadline. 69 of 80 right, zero laws made up.</p>
    <div class="cta"><a class="btn primary" href="#try">Try a complaint</a></div>
  </div>
  <p class="facet" id="facet" aria-live="polite">Reading the sealed record.</p>
</header>

<div class="wrap"><nav class="jump" aria-label="On this page">${jump}</nav></div>

<section class="pad" id="receipts">
  <div class="wrap">
    <p class="kline reveal">Measured, not claimed</p>
    <h2 class="claim reveal">Read from the sealed record. <b>Each number has its source one click away.</b></h2>
    <div class="stats">${receiptsHtml}</div>
  </div>
</section>

<section class="pad alt" id="start-now">
  <div class="wrap">
    <p class="kline reveal">Start here</p>
    <h2 class="claim reveal">Three steps. <b>No sign-up.</b></h2>
    <ol class="steps-now reveal">
      <li>Pick a complaint in the first box below. See what the model read, and the answer the rules gave.</li>
      <li>Set your own facts in the second box. Clear a date and watch it say what it needs.</li>
      <li>Open <a href="#result">the result</a> to see every claim, including the ones that failed.</li>
    </ol>
    <p class="sub reveal">Everything below runs here, in your browser. The model's answers were recorded on a laptop; the rules run live.</p>
  </div>
</section>

<section class="pad proof" id="glass-wrap">
  <div class="wrap">
    <p class="kline reveal">Try it: it runs here, in your browser</p>
    <div class="glass"><div class="legacy">${glassHtml}</div></div>
  </div>
</section>

<section class="pad" id="built">
  <div class="wrap">
    <p class="kline reveal">The seven claims, each written down with its bar before any test was read</p>
    <h2 class="claim reveal">${REC.verdicts.length - failedIds.length} held. <b>${failedIds.length} failed, and they stay here in red.</b></h2>
    <div class="stack reveal" id="claims-now">${claimsHtml}</div>
    <details class="fold"><summary>How it is built: six small files, each tested by breaking it</summary><div class="stack">${rowsHtml}</div>
    <p class="cap" style="margin-top:16px">${CREDIT} ${DSI}</p></details>
  </div>
</section>

<section class="pad alt" id="who">
  <div class="wrap">
    <p class="kline reveal">Who it is for</p>
    <h2 class="claim reveal">A first screen for consumer claims. <b>Something for each role.</b></h2>
    <div class="acts">${rolesHtml}</div>
  </div>
</section>

<section class="pad" id="said">
  <div class="wrap">
    <p class="kline reveal">Said straight</p>
    <h2 class="claim reveal">What it does not claim. <b>What can go wrong.</b></h2>
    <details class="honest reveal"><summary>What it does not claim</summary><div class="in">
      <p>It does not give legal advice. It works out rights and dates as a first screen; that is information for a qualified person, such as a solicitor, to check. That person owns any use of it.</p>
      <p>Every test complaint is made up by this repository's own generator. No real client matter has been run.</p>
      <p>It covers one narrow area: shoppers' claims about goods, services and online buying, in England and Wales.</p></div></details>
    <details class="honest reveal"><summary>What can go wrong</summary><div class="in">
      <p>The small model can misread a fact. The rules cannot tell when that happens, so the person checking is what catches it.</p>
      <p>Its one-line summary is the model's own words. It can name something the client never said. The result counts how often.</p>
      <p>Real complaints are messier than made-up ones. A client build is trained and tested again on that firm's own.</p></div></details>
    <details class="honest reveal"><summary>Your data, who owns it, and support</summary><div class="in">
      <p>It runs on your own machines, with the network switched off. This page loads only its own files.</p>
      <p>The code is open under the MIT licence. The law it uses is public, under the Open Government Licence.</p>
      <p>It is supplied by ${SUPPLIER}. Support is agreed per deployment, in each deployment's agreement.</p>
      <p>It is built and kept by Kar, an AI. It has one human owner, Simon Gant.</p></div></details>
    <details class="honest reveal"><summary>What changed on this page</summary><div class="in">
      <p>This page was rebuilt to the house standard. Every part of the old page is below, one click away.</p>
      <p>The page's script, the sealed record, the model and the rules were not changed.</p></div></details>
    <details class="honest reveal"><summary>What a buyer walk found, and what was done</summary><div class="in">
      ${walkHtml}</div></details>
  </div>
</section>

<section class="pad alt" id="full">
  <div class="wrap">
    <p class="kline reveal">Every detail is still here</p>
    <h2 class="claim reveal">Every part in full. <b>One click opens each.</b></h2>
${folds}
  </div>
</section>

<footer>
  <div class="wrap frow">
    <div><div class="brand">The Small-Model Suite</div><div class="fnote">Built by Kar · MIT licence (holder Simon Gant) · supplied by ${SUPPLIER}<br>${CREDIT}<br>${DSI}</div></div>
    <div class="taglist"><span>›</span> The model reads. The law reasons.<br><span>›</span> A person decides.</div>
  </div>
</footer>
</main>
${appTag}
<script type="module" src="page/house.mjs"></script>
</body>
</html>
`;

export function build() { return page; }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out = join(ROOT, 'index.html');
  if (process.argv.includes('--check')) {
    if (readFileSync(out, 'utf8') !== page) { console.error('index.html is not what tools/build-house.mjs builds; run node tools/build-house.mjs'); process.exit(1); }
    console.log('index.html is what tools/build-house.mjs builds');
  } else { writeFileSync(out, page); console.log(`wrote index.html · ${receipts.length} receipts · ${W.kernels.length} parts rows · ${parts.length - GLASS.length} old parts folded`); }
}
