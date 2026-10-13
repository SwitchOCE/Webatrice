# W1 prompt — Webatrice platform and non-game feature surface

## Exact scope

Audit Webatrice's repository map and toolchain; package architecture; routes/navigation; Redux/Datatrice data flow; Sockatrice protobuf/WebSocket integration; errors, keepalive, reconnect and command correlation; Dexie/local storage; application shell and UI system; authentication and account flows; server/room/chat/user-list behavior; current-desktop-browser constraints; and automated-test organization.

Compare the corresponding Cockatrice behavior for every assessed functional surface. Consult Servatrice only for protocol contracts or server-controlled behavior.

## Exclusions

Do not deeply audit deck editing or live gameplay actions (W2 owns those). Do not inventory replay, settings, accessibility, localization, or administrative long-tail features beyond identifying their routes/absence (W3 owns those). Do not implement or refactor production code. Do not edit public deliverables, this prompt, or the plan.

## Repositories and inputs

- Webatrice root: `C:/Users/keech/Documents/Webatrice/Webatrice` at `cfdf276368f6663db71a952665fafb0adee307ec`.
- Cockatrice/Servatrice root: `C:/Users/keech/Documents/Webatrice/Cockatrice-audit` at `a571a9aa04796915db172e2e60280ecbd5ec8926`.
- Read relevant `.github/instructions/*.instructions.md`, package manifests, build/test configs, source, specs, and generated protocol definitions.

## Required evidence and method

- Cite repository-relative paths plus symbols/components/handlers/tests/config keys.
- For apparent gaps, search UI entry points, state selectors/listeners/reducers, protocol handlers, tests, feature flags, and alternate workflows before classifying `Missing`.
- Mark each behavior as observed, tested, statically established, inferred, or unverified.
- Note intentional browser UI differences that preserve or improve full capability without calling them gaps.
- Keep mobile/tablet/touch/responsive findings out of parity classifications.

## Output schema

Write only `.agents/webatrice-audit/findings/webatrice-platform.md` with:

1. Baseline and methods.
2. Verified repository/toolchain map.
3. Architecture/data-flow/networking/persistence findings.
4. UI/auth/server/room/chat/user findings.
5. Test inventory and constraints/debt.
6. Candidate parity rows as a Markdown table with provisional IDs `PLAT-###` and columns: area; capability; Cockatrice behavior; Webatrice behavior; status; Webatrice evidence; Cockatrice evidence; impact; priority; blockers; next increment; acceptance criteria; notes/confidence.
7. UI/UX opportunities that preserve parity.
8. Unresolved questions and limitations.

Use only the statuses `Complete`, `Partial`, `Missing`, `Divergent`, `Unverified` and priorities `P0`-`P3` from the main brief.

## Completion criteria and file ownership

The output covers every in-scope functional surface, provides both-codebase evidence for every parity row, and avoids unsupported missing claims. You may create or modify only `.agents/webatrice-audit/findings/webatrice-platform.md`.

