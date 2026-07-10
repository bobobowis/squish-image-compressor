# Experiment charter — squish-image-compressor

> 00-lab experiment #2. Filled in **before** Build, per studio validation discipline.
> Pick approved by the Lab Director on 2026-07-10 (LAB-10 pick gate, interaction
> `37378964`, option `squish`).

## Hypothesis

We believe that **people who hit an image size limit** (job applicants with an
8 MB CV photo, someone attaching receipts to an expense form, sellers resizing
product shots) have the problem that **"compress image online" tools upload their
file to a server** — slow, sometimes paywalled/limited, and uncomfortable for a
personal photo. We believe that **a dead-simple, 100%-in-browser compressor**
solves it well enough that they will **complete a compression and download the
result**, and that the **"nothing leaves your device"** wedge earns qualitative
demand signal (shares, comments, repeat use).

## Riskiest assumption

That the **no-upload / privacy angle is enough of a wedge** to pull users away
from established, well-ranked incumbents (TinyPNG, iLoveIMG, Squoosh) — i.e. that
people *notice and value* client-side processing rather than clicking the first
search result. Acquisition is SEO-led; there is no built-in share loop.

## Success criteria (advance / iterate)

Measured over the **14-day window 2026-07-10 → 2026-07-24** (mirrors exp #1's
window length):

- ≥ **150** unique visitors, AND
- ≥ **40%** of visitors fire `compress_done` (the core action completes), AND
- a qualitative demand signal: ≥ **1** inbound comment/share/repeat-visitor
  cluster, OR ≥ **25%** of `compress_done` users also fire `download`.

## Kill criteria (stop)

If by **2026-07-24** we see:

- < **60** unique visitors, OR
- < **20%** `compress_done` activation, OR
- no qualitative signal of demand

→ stop, log the learning in `docs/LEARNINGS.md`, and mark the idea Killed/Parked.

## Measurement

- **Primary metric:** activation = `compress_done` / unique visitors.
- **Instrumented events** (`src/lib/analytics.ts` → Umami):
  - `image_added` — a file was accepted (funnel top).
  - `compress_done` — **primary**; a compression completed on-device (props: `format`, `saved_pct`).
  - `download` — the user saved the result (intent-to-use / value proof).
  - `pro_interest` — **Phase 0 monetization probe** (LAB-14): "Pro — notify me"
    clicked after a successful compress. No backend; the click is the signal.
  - `tip_click` — willingness-to-pay probe; "Support this tool" link (GitHub
    Sponsors, free/no-card).
  - `crosspromo_click` — "More tools by 00-lab" studio cross-promo link.

## Monetization probe (Phase 0 — LAB-14)

Board approved **Phase 0 only** (validation-cheap, zero spend, no backend/auth/
billing). Strategy doc: LAB-13. Three no-backend intent signals shipped into the
live site: tip link, studio cross-promo, and a post-compress "Pro — notify me"
button (fires `pro_interest`, shows a thanks confirmation — event fire is the
signal, no email captured).

**Week-8 gate (owned by Lab Director):**
- Build Pro tier if ≥ **40** `pro_interest` **and** ≥ **3,000** monthly `compress_done`.
- Kill monetization (keep free as funnel) if < **10** intent **and** < **500/mo**
  after 60 days.
- **Analytics provider / dashboard:** Umami (studio default, EU region) —
  https://eu.umami.is · website `bobobowis.github.io` (id `b17d1e92…`, shared
  studio site; segment by path `/squish-image-compressor/`, per LAB-7 convention).

## Decision log

Record the advance / iterate / kill decision (with the numbers) in
[`docs/DECISIONS.md`](./docs/DECISIONS.md), and what you learned in
[`docs/LEARNINGS.md`](./docs/LEARNINGS.md). The 07-24 review is a separate
follow-up issue opened near window close (no polling).
