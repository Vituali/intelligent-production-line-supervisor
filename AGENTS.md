# AGENTS.md — linha-producao-tcc

## Commands

```bash
npm run dev      # Vite dev server
npm run build    # tsc -b && vite build (MUST pass both)
npm run lint     # oxlint (no --fix flag available)
```

## Project structure

- `src/simulation/engine.ts` — pure-function game loop: `tickSimulation(state, deltaMs)` returns new state. No side effects. Core logic: product creation, queue/buffer system, per-station defect rates, fault injection, wear/temp/energy.
- `src/store/` — Zustand stores: `factory-store` (simulation state + controls), `metrics-store` (OEE/history), `alert-store`, `station-history-store` (audit trail).
- `src/hooks/useSimulation.ts` — `requestAnimationFrame` loop + alert detection (wear thresholds, overdue maintenance, state transitions). Drives the tick.
- `src/components/controls/StationConfigPanel.tsx` — modal report for a station with all metrics, cycle slider, maintenance button, and event timeline.
- `src/components/factory-view/FactoryView2D.tsx` — Canvas 2D rendering, 800×340px, DPR-scaled.

## Architecture constraints

- **Simulation runs on Zustand, not React state.** `tickSimulation` is pure — it takes `SimulationState` and returns a new copy. The `factory-store` calls it inside `set()`.
- **Products have no `quality` field.** Each station rolls its own defect rate per cycle. Failed products are removed from the line. `goodParts` at palletizing = "produzidos".
- **Buffers are capped at 3.** Blocking cascades when next station is full/faulted/stopped.
- **Wear:** 0.5–1.0 per cycle, max 100%. Maintenance reduces by 60. Defect rate = baseRate + (wear / 100 × 0.03).

## Key conventions

- **No emojis anywhere** — use Lucide React icons.
- **Event timestamps in `station-history-store`** use `Date.now()` for ordering but `elapsedAt` (simulation ms) for duration calculations.
- **Alert dedup** via `firedAlertsRef` Set in `useSimulation`. Each threshold crossing fires once until cleared.
- **State machine per station:** `idle → running → (fault | blocked | stopped) → running/idle`
- **Produzidos = palletizing.goodParts** (not productsProcessed). Defeitos = sum of all stations' rejectedParts.

## Testing & quality

- No test framework installed. Manual verification via `npm run build` (tsc + vite).
- Build output: `dist/` deployed to Firebase Hosting.

## Deployment

- `firebase.json` hosts `dist/` with SPA rewrites.
- Firebase persistence is optional: populate `.env` from `.env.example`.
- `firebase deploy` to publish.
