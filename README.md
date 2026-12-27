# Demo3D · Interactive 3D Exercise Studio (Next.js)

A Next.js + Three.js web studio running all **680 3D exercises** from [`cihataykas/talktofit-3d-exercises`](https://github.com/cihataykas/talktofit-3d-exercises) on both male and female body models.

## Features

- **Smart Multi-Field Search**: Ranked search across exercise names, slugs, primary/secondary muscles, categories, equipment, common mistake labels/regions, and common gym aliases (`db`, `bb`, `kb`, `bw`, `rdl`, `ohp`, `abs`, `pecs`, `tris`, `bis`, `quads`, `hams`, `delts`, `trx`, `pool`, etc.) with match highlighting.
- **Command Palette (`Ctrl+K` / `⌘K` / `/`)**: Jump to any exercise or quick filter instantly from anywhere.
- **Multi-Facet Filtering & Sorting**: Filter by **Muscle** (with *Any role* vs *Primary only*), **Movement Category** (17 groups), **Equipment** (26 tags detected from clip headers & names), **Form Mistake Region**, and **Saved/Favorites**. Sort by relevance, name, primary muscle, mistake count, or loop duration.
- **Interactive 3D Viewport**: Powered by the upstream Three.js dual-quaternion skinning player (`src/lib/player/`). Orbit, zoom, click muscles directly on the 3D body to isolate them, switch Male/Female models, toggle muscle highlights, toggle auto-rotate, reset camera (`R`), and toggle Light/Dark studio themes.
- **Form Comparison**: Switch between **Correct form** and **Wrong form** for every exercise's common mistakes with automatic camera framing and anatomical spot highlighting.
- **Frame-by-Frame Transport**: Play/pause (`Space`), step frames (`←`/`→`), jump between filtered exercises (`[`/`]`), scrub along phase step ticks, and adjust speed (`0.25×` to `2×`).
- **Details & Related Drawer**: Relative muscle activation share bars, equipment tags, mistake checks, and related exercise recommendations.
- **Shareable Dynamic Routes & REST API**: Direct SSR pages at `/exercises/[id]` (with `?sex=`, `?mistake=`, `?form=`) and JSON endpoints at `/api/exercises` and `/api/exercises/[id]`.

## Getting Started

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build for production
- `npm run start` — Serve the production build
- `npm run typecheck` — Run TypeScript type checking
- `npm run lint` — Run ESLint
- `npm run build:index` — Regenerate `src/data/exercises-index.json` from `public/data/`

## Attribution & Licenses

- **Exercise data, rigs, skins, catalog, and Three.js player**: [`cihataykas/talktofit-3d-exercises`](https://github.com/cihataykas/talktofit-3d-exercises) — MIT License, © 2026 Mustafa Cihat Aykaş ([THIRD_PARTY_LICENSE.txt](THIRD_PARTY_LICENSE.txt)).
- **Gym machines and benches (`public/data/equipment/gym-*`)**: [`devteamdrew/gym3d`](https://github.com/devteamdrew/gym3d) — MIT License, © 2026 devteamdrew ([public/data/equipment/gym3d-LICENSE.txt](public/data/equipment/gym3d-LICENSE.txt)).
- The TalktoFit name and logo are not part of the MIT license and are not used in this app.
