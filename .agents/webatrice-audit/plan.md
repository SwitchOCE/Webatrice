# Webatrice point-in-time audit plan

Audit date: 2026-08-24 (Australia/Sydney)

## Verified repository baselines

- Webatrice: `C:/Users/keech/Documents/Webatrice/Webatrice`, canonical remote `https://github.com/Cockatrice/Webatrice`, remote default branch `master`, baseline `cfdf276368f6663db71a952665fafb0adee307ec`.
- Cockatrice and Servatrice: `C:/Users/keech/Documents/Webatrice/Cockatrice-audit`, canonical remote `https://github.com/Cockatrice/Cockatrice.git`, remote default branch `master`, baseline `a571a9aa04796915db172e2e60280ecbd5ec8926`. Servatrice is the `servatrice/` subtree of this repository.

Both roots were resolved explicitly before mutation. Each checkout is on its remotely reported default branch, clean, and fast-forwarded to the recorded commit. The separate Cockatrice checkout is shallow and exists outside the Webatrice Git root.

## Workstreams and ownership

### W1 — Webatrice platform and non-game feature surface

- Prompt: `prompts/webatrice-platform.md`
- Scope: repository/toolchain, architecture, routes, state/data flow, protocol/transport, reconnect/error behavior, persistence, authentication/account, server/rooms/chat/users, UI system, browser constraints, and test inventory.
- Evidence roots: Webatrice; Cockatrice and Servatrice only for the corresponding behaviors.
- Owns only: `.agents/webatrice-audit/findings/webatrice-platform.md`.
- Dependencies: repository baselines above; no dependency on W2 or W3.

### W2 — Decks and gameplay parity

- Prompt: `prompts/decks-gameplay.md`
- Scope: deck workflows, game creation/join/spectate/lifecycle, all gameplay actions and zones, shortcuts, counters/tokens/annotations, and game logs where coupled to live play.
- Evidence roots: Webatrice and Cockatrice; Servatrice only to resolve protocol/server-controlled behavior.
- Owns only: `.agents/webatrice-audit/findings/decks-gameplay.md`.
- Dependencies: repository baselines above; no dependency on W1 or W3.

### W3 — Cockatrice long-tail inventory

- Prompt: `prompts/cockatrice-long-tail.md`
- Scope: replay, offline/local game, settings, accessibility, localization, administrative/moderation, account edge flows, update/plugin/theme/card-database tooling, and any desktop capability not covered by W1/W2.
- Evidence roots: primarily Cockatrice, then Webatrice searches for each corresponding surface; Servatrice only where server control matters.
- Owns only: `.agents/webatrice-audit/findings/cockatrice-long-tail.md`.
- Dependencies: repository baselines above; no dependency on W1 or W2.

### Primary-agent integration and validation

- Owns: this plan, all prompts, `docs/current-state.md`, `docs/cockatrice-parity-matrix.md`, `docs/agent-onboarding.md`, `docs/audit-limitations.md`, and any documentation-index update.
- Independently verifies high-impact P0/P1 conclusions and reconciles duplicated or conflicting findings.
- Runs install/build, lint, typecheck, unit, integration, e2e, startup, and link/format checks where practical; records commands and exact outcomes without turning inference into observation.
- Ensures every final parity row has a stable ID, allowed status/priority, evidence in both codebases, impact, dependencies, a next increment, testable acceptance criteria, and uncertainty notes.
- Ensures only documentation and audit-planning files change in the Webatrice Git worktree.

## Evidence standard

Every claim must identify the repository-relative path and a symbol, component, handler, test, command, protocol message, or configuration key. Runtime claims must state whether they were observed, established by an automated test, established by static inspection, inferred, or unverified. A missing classification requires searches across UI entry points, state logic, protocol handlers, tests, flags, and alternate workflows.

## Integration sequence

1. Establish and record clean repository baselines.
2. Run W1-W3 concurrently with non-overlapping findings-file ownership.
3. Inspect the source locally while validation commands run.
4. Reconcile agent findings against direct source checks, especially P0/P1 and all `Missing`, `Partial`, or `Divergent` rows.
5. Draft and cross-link the four deliverables; update the existing README documentation index.
6. Check Markdown links, matrix schema/statuses/priorities, command accuracy, and Git diff scope.
7. Record limitations, failed validation, inference, desktop-browser scope, and excluded mobile/touch work.

