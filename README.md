# slm-suite

**Live:** https://sjgant80-hub.github.io/slm-suite/

Industry-tuned small models on one shared stack. Vertical #1 is **a virtual associate for UK consumer-claim triage**:
the first screen a solicitor or claims handler does on a consumer's complaint about goods, a service or a distance
purchase. It reads the complaint, works out which rights apply and the deadlines that matter, proposes an angle a busy
reader might miss, and says plainly when it cannot tell. **It assists: a qualified human reviews, owns and is
accountable for every output. It does not advise, decide, file or send.**

## The scorecard — SYNTHETIC DATA

Measured once on 80 held-out **synthetic** complaints, after the seal. **No real client matter has been run.**
Every figure below is read live from `data/record.json` and rendered on the page; this table states the verdicts, not
the numbers, so it can never drift from the record. A claim that misses its bar is kept and published as **FAILED**.

| Claim | What it tests | Verdict |
| --- | --- | --- |
| **S1 · tuning works** | tuned model reads every fact exactly right (bar: ≥ 0.80) | **FAILED** — the tuned 0.5B's exact-facts share is below the 0.80 bar; reading the facts is the weak link, which is why a human reviews every memo. (The tuned-minus-base lower bound is above 0 — tuning does help, just not to the bar.) |
| **S2 · the stack beats the raw bigger model** | exactly right or rightly abstained, vs qwen2.5:7b | **PASSED** |
| **S3 · no invented facts** | zero provisions or dates the library did not give | **PASSED** |
| **S4 · it says when it cannot tell** | abstains on ≥ 90% of complaints missing a critical fact, ≤ 10% of complete ones | **FAILED** — it abstained on most but not ≥ 90% of the incomplete complaints (the complete-side ≤ 10% bar is met). |
| **S5 · the angle** | proposes s. 75 on ≥ 95% where it applies, and on none where it does not | **FAILED** — it proposed the angle on nearly all but not ≥ 95% where it applies, and once where it did not. |
| **S6 · the human contract** | every output carries the review label | **PASSED** |
| **S7 · local** | trained and run on this laptop's CPU, network off, adapter ≤ 50 MB | **PASSED** |
| S8–S10, G | deterministic re-derivation · no typed numbers · licences · the gate on the code | checked in CI |

Four of the seven measured claims passed; S1, S4 and S5 failed and are kept on the record and the page. The exact
figures are at [the live scorecard](https://sjgant80-hub.github.io/slm-suite/#result).

## How it is built

- **The small model reads.** Qwen2.5-0.5B-Instruct (Apache-2.0) with a LoRA adapter trained on a laptop CPU
  (`adapter/legal/`, its licence beside it). From the complaint it extracts the facts and writes one sentence.
- **A verified library reasons.** `verticals/legal/library.mjs` is a deterministic rule engine over UK legislation
  (Consumer Rights Act 2015, Consumer Contracts Regulations 2013, Consumer Credit Act 1974 s. 75, Limitation Act 1980).
  Every provision in `verticals/legal/law.json` carries its legislation.gov.uk address, under the Open Government Licence.
- **A gate never invents the law.** `stack/gate.mjs`: a cited provision survives only if it is in the verified table and the
  library says it applies; every date must equal the library's; a missing critical fact means abstain and flag a human.
  One line is not grounded: the model's one-sentence summary of the complaint (withheld only if it mentions law or
  dates). After the seal, `tools/summary-audit.mjs` found it naming an item the client never mentioned in 30 of the 79
  memos that show it: every time the complaint left the item out. The page flags it on every memo.
- **The memo keeps the human contract.** `stack/memo.mjs`: the review label on every output; angles are proposals.

## Proof

- **The claims came first:** `CLAIMS.md` (seal 1) fixed every claim and its bar before any code.
- **Seal 2 froze everything** (`SEAL2.md`): the adapter, the data and the code, by the SHA-256 of what git stores,
  before any model read a held-out complaint. `tools/eval.mjs` refuses to run unless the files match it.
- **The held-out judgement** is `data/record.json`, scored by `stack/score.mjs` from the three committed sets of drafts:
  the tuned model inside the stack, the same model untuned inside the stack, and qwen2.5:7b on its own. CI re-derives it
  byte for byte from the drafts. A claim that misses its bar is kept and shown as failed.
- **Measured after the seal, by tools outside both seals** (they change no sealed number; each re-derives in CI):
  `tools/summary-audit.mjs` + `audit/summary.mjs` (the summary line, mutation-gated, receipt `data/witness-audit.json`);
  `tools/raw-fair.mjs` (two fairer goes for qwen2.5:7b: JSON grammar off, and the verified law handed to it), committed
  before any of its results existed.
- **The raw model's empty answers** are explained, not hidden: `tools/raw-probe.mjs` (written after the raw pass,
  outside both seals) re-asks qwen2.5:7b exactly the complaints whose answer came back empty, with the same request,
  and records what Ollama said (`data/raw-probe.json`). It changes no draft; the record does not read it.
- **The gate on the code:** witness v0.6 kills every mutant of every JavaScript kernel, nothing baselined
  (`data/witness.json`); CI re-runs it on every push and must get the same counts.

The results are on the live page, read from the record. None are typed into this file.

## Run it

    node --test test/suite.test.mjs test/page.test.mjs
    node tools/data.mjs --check     # the complaints, re-derived from the generator
    node tools/eval.mjs --check     # the record, re-derived from the committed drafts

Training and inference (`tools/train.py`, `tools/infer.py`) need Python with torch, transformers and peft, on CPU;
inference runs with the network disabled. The raw baseline (`tools/raw.mjs`) needs a local Ollama with qwen2.5:7b.

## What this is not

Not legal advice. Not a solicitor. One narrow area of English and Welsh consumer law, synthetic complaints, a 0.5B
model trained on a laptop CPU, and a local 7B standing in for the rented black box.

Supplied by AI Native Solutions. Powered by the Konomi architecture, created by Thomas Frumkin. MIT (see `LICENSE`);
the base model is Apache-2.0 (`adapter/legal/LICENSE-Qwen2.5`).
