# Webatrice

The Cockatrice web client — a React/TypeScript SPA that connects to a Servatrice server over a WebSocket.

## Application Architecture

![Application Architecture](architecture/simple.png?raw=true "Application Architecture")

For the full set of diagrams (detailed layer map + command/response/event sequence) and the `npm run diagram` scripts that regenerate them, see [architecture/](architecture/). For prose — WebSocket layering, Redux store shape, and test conventions — start with [.github/instructions/webatrice.instructions.md](.github/instructions/webatrice.instructions.md), then use the scoped Sockatrice, Datatrice, store, game, transport, and testing files in the same directory.

## Stack

React 19 + TypeScript, built with [Vite](https://vite.dev/) 8. State via Redux Toolkit + RxJS, UI via MUI v9, tests via Vitest. Protobuf bindings come pre-built from the [`sockatrice`](https://github.com/seavor/Sockatrice) npm package as `sockatrice/generated`.

## Prerequisites

- Node.js and npm

## Getting started

```bash
npm install
npm start
```

`npm install` initializes the `vendor/cockatrice` git submodule (sparse-checked-out to `libcockatrice_protocol/` for Sockatrice's proto generation) via the `prepare` hook. `servatrice.sql` no longer lives in the submodule — the e2e stack extracts it from the pinned `ghcr.io/cockatrice/servatrice` image at compose time. `npm start` runs Turborepo (`turbo run dev`), which builds the `@cockatrice/*` packages in dependency order, then boots the Vite dev server and opens a browser tab at [http://localhost:5173](http://localhost:5173) automatically (configured via `server.open` in `vite.config.ts`). The first start runs `prebuild.js` via webatrice's `predev` hook to merge i18n catalogs, so give it a moment.

## Scripts

### Dev & build

- `npm start` — build packages in dependency order + start the Vite dev server via Turborepo (`turbo run dev`; runs `prebuild.js` first via `predev`)
- `npm run build` — production build into `build/` (also runs the prebuild hooks)
- `npm run preview` — serve the built `build/` output locally to smoke-test a production build

### Tests

- `npm test` — one-shot Vitest run (unit specs)
- `npm run -w @cockatrice/webatrice test:watch` — Webatrice Vitest in watch mode
- `npm run test:integration` — integration specs via `vitest.integration.config.ts`
- `npm run -w @cockatrice/webatrice test:coverage` / `npm run -w @cockatrice/webatrice test:integration:coverage` — Webatrice unit/integration suites with v8 coverage
- `npm run test:e2e` — build the workspaces and run Sockatrice plus Webatrice's real-Servatrice e2e suites (requires Docker; Webatrice also installs/uses Playwright Chromium)

End-to-end tests live in `packages/sockatrice/e2e/` and `packages/webatrice/e2e/`. They use the shared Docker stack under `docker/servatrice/`; Webatrice Playwright tests drive a production preview on `:4173`.

### Quality

- `npm run lint` / `npm run lint:fix` — ESLint over `src/`
- `npm run golden` — `lint` + `test` + `test:integration`; the fast CI-equivalent gate to run before declaring work done

### i18n

- `npm run translate` — re-run the i18n merge only (`prebuild.js -i18nOnly`)

## Generated files

Produced by `prebuild.js` on every `npm start` / `npm run build`. Don't edit them by hand:

| File | Tracked? | Notes |
|---|---|---|
| `src/server-props.json` | Gitignored | Build metadata including the current git SHA. Written by `prebuild.js`; only appears after a first local run. |
| `src/images/countries/*.svg` | Gitignored | Country flag SVGs copied from `vendor/cockatrice/cockatrice/resources/countries/` (sparse-checkout from the Cockatrice submodule). Materialized by `prebuild.js`. |
| `src/i18n-default.json` | **Committed** | Merged i18n catalog. Regenerate with `npm run translate` and commit whenever it changes. |

## Further reading

- [.github/instructions/webatrice.instructions.md](.github/instructions/webatrice.instructions.md) — app architecture, conventions, and domain invariants; follow its links to the scoped package instructions
- [docs/current-state.md](docs/current-state.md) — point-in-time architecture, validation, constraints, and technical-debt assessment
- [docs/cockatrice-parity-matrix.md](docs/cockatrice-parity-matrix.md) — itemized Cockatrice functional-parity plan
- [docs/agent-onboarding.md](docs/agent-onboarding.md) — verified setup, development, debugging, and validation guide
- [docs/audit-limitations.md](docs/audit-limitations.md) — evidence boundaries, unresolved questions, and out-of-scope items
- Desktop HTML reports: [current state](docs/html/current-state.html) · [parity matrix](docs/html/cockatrice-parity-matrix.html) · [agent onboarding](docs/html/agent-onboarding.html) · [audit limitations](docs/html/audit-limitations.html) (regenerate with `./docs/generate-html.ps1`)
- [Vite docs](https://vite.dev/guide/) · [React docs](https://react.dev/) · [Vitest docs](https://vitest.dev/)
