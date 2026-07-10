# Learnings log

What we learned by shipping this — validated, invalidated, or surprising.
Newest on top. These feed the studio-level learnings so experiment N+1 is
smarter than N.

## Format

```
## YYYY-MM-DD — <what we learned>
- Signal: the data/observation (with numbers where possible)
- Interpretation: what we think it means
- Action: what changes because of it
```

---

## 2026-07-10 — Second experiment reused the template with near-zero friction
- Signal: idea-card pick → scaffold → real v0 (compression lib + tested UI) →
  public Pages launch with analytics verified, all in one build session. No infra
  authored — only product code (`compress.ts`, `App.tsx`) + charter/docs.
- Interpretation: the LAB-2 template + LAB-7 analytics defaults are paying off —
  experiment N+1 really is cheaper than N (the studio's #1 goal). The only reusable
  gap hit: repo Variables must exist *before* the first deploy or the initial build
  ships without analytics; had to re-dispatch Deploy after `gh variable set`.
- Action: worth a template note / script step — set analytics Variables at
  `gh repo create` time (or have the deploy no-op cleanly and re-run). Logged to
  studio LEARNINGS for the next experiment.

_First measurement-window learnings land after the 07-24 review._
