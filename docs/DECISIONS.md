# Decision log

Append-only. Newest on top. One entry per meaningful decision (stack choice,
scope cut, pivot, advance/iterate/kill gate). Keep it short — the point is a
traceable "why", not a novel.

## Format

```
## YYYY-MM-DD — <decision title>
- Context: what prompted this
- Decision: what we chose
- Alternatives: what we rejected and why
- Consequence / next: what this commits us to
```

---

## 2026-07-10 — Launched exp #2 v0 publicly
- Context: pick gate approved (LAB-10, interaction `37378964` → `squish`); built
  v0 from the studio template.
- Decision: dead-simple single-screen compressor — drop/click → quality + format
  (JPEG/WebP/PNG) → before/after size + %saved → download. Longest edge capped at
  2560px. All on-device (`createImageBitmap` → canvas → `toBlob`); no backend.
- Alternatives rejected: (a) multi-file batch UI — deferred, adds scope without
  testing the riskiest assumption; (b) WebCodecs/AVIF — heavier, patchy support,
  not needed for v0; (c) a share-artifact loop — no natural one, so acquisition
  is SEO + privacy-angle led (accepted as the known weak spot).
- Consequence / next: live at https://bobobowis.github.io/squish-image-compressor/
  with Umami wired. Measure against EXPERIMENT.md criteria; 07-24 iterate/kill
  review as a separate follow-up.

## 2026-07-10 — Reused the shared studio Umami site (not a new one)
- Context: analytics needs a website id at build time.
- Decision: reuse studio Umami website `b17d1e92…` / domain `bobobowis.github.io`
  (same as lab-demo + exp #1), segmenting by URL path `/squish-image-compressor/`.
- Alternatives: a dedicated Umami website per experiment — cleaner separation but
  needs dashboard/credential access I don't hold, and path-segmentation is the
  established LAB-7 convention.
- Consequence / next: read exp-#2 numbers filtered to the `/squish-image-compressor/`
  path. NB: launch-day verification traffic (1 pageview + 1 `compress_done`) was
  sent via the collect API to prove the pipeline — discount it when reading totals.

## 2026-07-10 — Scaffolded from studio template
- Context: new experiment created from 00-lab template.
- Decision: Vite + React + TS, GitHub Pages deploy, analytics wired by default.
- Alternatives: —
- Consequence / next: fill in EXPERIMENT.md before Build.
