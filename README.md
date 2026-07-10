# Squish — in-browser image compressor

> Drag an image in, get a smaller file out — **100% in your browser, nothing
> ever uploaded.** No sign-up, no size limits.

00-lab experiment #2, scaffolded from the [studio template](../../README.md).
Pure client-side: `createImageBitmap` → canvas → `canvas.toBlob`. Zero backend.

## Status

`Idea → Research → Validation → Prototype → Build → Launch → Measure → Iterate/Kill/Scale`

Current stage: **Launch**

- Charter & kill criteria: [`EXPERIMENT.md`](./EXPERIMENT.md)
- Decisions: [`docs/DECISIONS.md`](./docs/DECISIONS.md)
- Learnings: [`docs/LEARNINGS.md`](./docs/LEARNINGS.md)
- Live URL: https://bobobowis.github.io/squish-image-compressor/

## Develop

```bash
npm install
cp .env.example .env   # optional: pick an analytics provider
npm run dev
```

## Verify

```bash
npm run typecheck   # tsc --noEmit
npm test            # vitest
npm run build       # production build
```

## Deploy

Pushing to `main` runs CI, then publishes to GitHub Pages via
`.github/workflows/deploy.yml`. Enable Pages once under
**Settings → Pages → Source: GitHub Actions** (the studio's
`new-experiment.sh` does this automatically).

## Analytics

Usage tracking is wired in via `src/lib/analytics.ts`. The 00-lab default
provider is **Umami** (Umami Cloud free tier — cookieless, custom events; see
`docs/DECISIONS.md`, LAB-7). To go live, set repo **Settings → Variables**:

```
VITE_ANALYTICS_PROVIDER=umami
VITE_ANALYTICS_WEBSITE_ID=<your umami website id>
# EU is the default; set only for US-region / self-hosted:
# VITE_ANALYTICS_SRC=https://cloud.umami.is/script.js
```

Dashboard: `https://eu.umami.is` (studio account, EU region). Track custom events with:

```ts
import { track } from "./lib/analytics";
track("signup", { plan: "free" });
```
