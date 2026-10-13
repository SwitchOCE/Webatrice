# W2 prompt — decks and gameplay parity

## Exact scope

Audit deck creation, editing, validation, import/export and persistence; game creation/join/spectate and lifecycle; player/host/judge flows; battlefield, hand, library, graveyard, exile and sideboard interactions; card movement, tap/untap, transform/flip, face-down, peek/reveal/search/shuffle/draw/mulligan; counters, card counters, tokens, annotations, arrows/attachments, selection/drag-drop/context menus; phases/turns, concede/unconcede, undo, shortcuts; and the live game log/chat behavior tied to gameplay.

Compare Webatrice directly with Cockatrice. Consult Servatrice only to establish protocol or server-controlled semantics.

## Exclusions

Do not own general architecture, login, room chat/user lists, persistence architecture outside decks, or broad UI-system analysis (W1 owns those). Do not audit replay playback or long-tail settings/admin/localization features except where a setting directly changes live gameplay (W3 owns those). Do not implement production code or edit public deliverables, prompts, or the plan.

## Repositories and inputs

- Webatrice root: `C:/Users/keech/Documents/Webatrice/Webatrice` at `cfdf276368f6663db71a952665fafb0adee307ec`.
- Cockatrice/Servatrice root: `C:/Users/keech/Documents/Webatrice/Cockatrice-audit` at `a571a9aa04796915db172e2e60280ecbd5ec8926`.
- Inspect feature UI entry points, hooks, command builders, Datatrice listeners/reducers/selectors, Sockatrice events/commands, integration/e2e/unit specs, Cockatrice menus/actions/widgets, and relevant protocol/server handlers.

## Required evidence and method

- Cite repository-relative files and exact symbols, actions, handlers, tests, command/event names, or menu actions.
- Trace each gap through UI -> command -> response/event -> state -> rendered result where applicable.
- Before `Missing`, inspect UI entry points, hooks, state, transport commands/events, tests, feature flags, keyboard paths, and alternate context menus.
- State whether behavior is observed, tested, statically established, inferred, or unverified.
- Treat an equal-or-better browser interaction as complete when underlying capability and material behavior are preserved; document the intentional difference.

## Output schema

Write only `.agents/webatrice-audit/findings/decks-gameplay.md` with:

1. Baseline and methods.
2. Deck workflow inventory.
3. Game lobby/lifecycle inventory.
4. Gameplay capability inventory by zone/action family.
5. Candidate parity rows as a Markdown table with provisional IDs `GAME-###` and columns: area; capability; Cockatrice behavior; Webatrice behavior; status; Webatrice evidence; Cockatrice evidence; impact; priority; blockers; next increment; acceptance criteria; notes/confidence.
6. UI/UX opportunities that preserve parity.
7. Unresolved questions and limitations.

Use only the statuses `Complete`, `Partial`, `Missing`, `Divergent`, `Unverified` and priorities `P0`-`P3` from the main brief.

## Completion criteria and file ownership

Cover every Cockatrice deck and gameplay action family discovered, with both-codebase evidence and actionable acceptance criteria for all non-complete rows. You may create or modify only `.agents/webatrice-audit/findings/decks-gameplay.md`.

