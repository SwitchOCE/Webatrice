# Task wR17c: move 17c onto R4, then fix rv26's findings

Push branch: `claude/restack-17c-shortcuts`. PR file: `parity-17c-shortcuts` (update it).

## Part 1: rebase
17c (`fork/claude/parity-17c-shortcuts` @ 87daaebd, 15 commits) was built on the pre-restack R1 `178bf758`. The merge order puts 17c after R4, so replay it onto `fork/claude/restack-r4-scryfall-catalog` @ 08b50ca3. Use `git rebase --onto 08b50ca3 178bf758` (plain rebase is fine locally) and resolve conflicts commit by commit. The first conflicts are in `relatedCardActions.ts` and `BattlefieldCardMenu.tsx`.

Rules:
- The later layers win on structure: R1's card-ops seam, R2's zone-view family, R6's listener split and R4's catalog layers. 17c's behaviour is kept on top of them.
- Every commit must typecheck: run `npm run -w @cockatrice/webatrice typecheck` at each stop.
- For `i18n-default.json`, take the base version plus only 17c's own keys, in the existing order. Don't regenerate wholesale; the generator's order differs by OS.
- Note in status whenever you resolve a real semantic conflict, not just a textual one.
- After the rebase, run the gate: typecheck, lint, i18n:check, webatrice unit (two chunks if needed) and integration. Push the result as `claude/restack-17c-shortcuts`.

## Part 2: rv26 findings (a cross-model review by Codex; read `$NOTES/reviews/rv26.md`)
Do these as separate commits on top, each with a spec that fails before its fix:
1. **(major) x = -1 must reach the server.** The hand shortcut and the hand menu request `index: 'end'`, but `useMoveCard`'s coordinate resolver turns -1 into -3. Desktop `server_cardzone.cpp:192` treats -1 specially, stacking same-name cards. Find out why the resolver maps -1 to -3 (read its spec and the git blame). Preserve the negative server-placement sentinels that desktop sends, without breaking callers that rely on today's mapping. Add final-request assertions from both hand entry points, and fix `usePlayerZoneCommands.spec`'s expectation if it pins the wrong value.
2. **(major) Battlefield row from the database `tablerow`.** Desktop `cmMoveToTable` reads `info.getUiAttributes().tableRow` (`player_actions.cpp:1942-1949`). Carry the parsed `tablerow` through the catalog's lookup result to the seat card metadata (R4's layers own the catalog), and use it in `selectionMoves.ts`, falling back to the type-line rule when it's absent. Add a fixture whose configured row differs from its type-derived row.
3. **(major) Exclusion means the attribute is present.** Desktop `cockatrice_xml_4.cpp:408-410` treats any present `exclude` attribute, including `exclude=""`, as excluded. Use `ref.exclude !== undefined`, with the same presence semantics for attach. Add empty-attribute cases through catalog conversion and createAllRelated.
4. **(minor) Repeat token.** Desktop `setLastTokenInfo` rebuilds the repeat token from CardInfo with destroy = true (`player_actions.cpp:929-943`), not from the relation request. Assert the full payload.
5. **(minor) Specs that can't fail:**
   - the reserved-key input list completeness (Ctrl+Digit2-8);
   - a duplicate that differs only in modifier order;
   - a non-game reserved binding;
   - a positive `game.createRelatedTokens` case that reaches createToken.

   Also narrow the ShortcutsTab claim in the PR file.

Desktop is the spec: verify every line reference in `Cockatrice-audit` before relying on it. Gate after Part 2: the full gate plus webatrice e2e on all browsers, under the lock. Update the PR file with a Rebase section and a "Review response (rv26)" section.
