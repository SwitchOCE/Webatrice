# W3 prompt — Cockatrice long-tail capability inventory

## Exact scope

Start from Cockatrice's menus, tabs, dialogs, settings pages, replay subsystem, and admin/moderation surfaces. Inventory replay loading/playback/export and game-log history; local/offline games; settings and per-feature preferences; keyboard/accessibility affordances; localization; account-management edge flows not central to basic login; server administration and moderation; ignore/buddy and user management; card database/update/download tooling; themes/sounds/notifications; plugins/update checks; and other desktop capabilities not clearly owned by W1 or W2. For every discovered capability, search Webatrice for the corresponding implementation.

Use Servatrice only where a capability is server-controlled or protocol evidence is necessary.

## Exclusions

Do not redo Webatrice architecture/networking analysis (W1) or detailed deck/live-game action analysis (W2). Do not score mobile/tablet/touch/responsive behavior. Do not implement production code or edit public deliverables, prompts, or the plan.

## Repositories and inputs

- Webatrice root: `C:/Users/keech/Documents/Webatrice/Webatrice` at `cfdf276368f6663db71a952665fafb0adee307ec`.
- Cockatrice/Servatrice root: `C:/Users/keech/Documents/Webatrice/Cockatrice-audit` at `a571a9aa04796915db172e2e60280ecbd5ec8926`.
- Inspect Cockatrice application menus/actions, dialogs, widgets, settings/cache/card-database classes, replay code/tests, protocol commands, and Servatrice handlers as needed; then inspect all plausible Webatrice routes, features, handlers, state, commands/events, tests and flags.

## Required evidence and method

- Cite repository-relative paths plus exact class/function/action/test/config names.
- Do not infer a feature from a label alone; establish the workflow through handlers and state/protocol where practical.
- Do not call a feature missing until plausible Webatrice UI, state, transport, tests, flags, and alternate workflows have been searched.
- Mark behavior as observed, tested, statically established, inferred, or unverified.
- Separate specialized/administrative P3 gaps from normal-user P1/P2 gaps and explain impact.

## Output schema

Write only `.agents/webatrice-audit/findings/cockatrice-long-tail.md` with:

1. Baseline and methods.
2. Cockatrice menu/surface inventory.
3. Replay/log and local/offline findings.
4. Settings/accessibility/localization findings.
5. Admin/moderation/account/tooling findings.
6. Candidate parity rows as a Markdown table with provisional IDs `LONG-###` and columns: area; capability; Cockatrice behavior; Webatrice behavior; status; Webatrice evidence; Cockatrice evidence; impact; priority; blockers; next increment; acceptance criteria; notes/confidence.
7. UI/UX opportunities that preserve parity.
8. Unresolved questions and limitations.

Use only the statuses `Complete`, `Partial`, `Missing`, `Divergent`, `Unverified` and priorities `P0`-`P3` from the main brief.

## Completion criteria and file ownership

Cover every long-tail Cockatrice functional family discovered and give actionable, evidenced rows for each Webatrice counterpart. You may create or modify only `.agents/webatrice-audit/findings/cockatrice-long-tail.md`.

