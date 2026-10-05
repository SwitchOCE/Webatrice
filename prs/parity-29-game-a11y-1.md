# fix(a11y): keyboard-operable game board, part 1 (C1)

## Summary

Part 1 of the audit's PR C (`aud.md` §3, row C1): the game board's own controls, dialogs and structure become usable from the keyboard and readable by a screen reader. G1 (the Tab guard and Shift+Tab parity fix) already landed in 17a. Cards, piles, the remaining seat menus and the arrow/attach picker are C2 (G2–G7, G10, G19).

Built on R1/R2: game components still reach the server only through the seat command ports (no new `webClient` calls), and the zone view keeps R2's shared dialog family (`dialogs/shared/*`). PR 26's primitives are reused rather than copied: `DialogShell`, its `useDialogFocus`, and `Menu`.

One commit per row group, oldest first. Every commit typechecks and passes `i18n:check`:

1. **G11 game log.** `role="log"`, polite, additions only, named by its heading (now an `h2`). Rows used to be keyed by index, so when the full log (1000 lines) dropped its oldest line, every row changed key and remounted, and a live region would read the whole log again. Rows are now keyed by the line's object identity (`logRowKey`). The say box keeps one name: its label, with the duplicate `aria-label` removed.
2. **G8/G9 life and mana.** Your life total is a `spinbutton` named "Alice's life" with the total as its value. Up and Down change it by one, and Enter opens the set-life prompt. An opponent's total is a group with the same name. The mana pool is a named group and a single tab stop: Left and Right move between pips, Up and Down change a pip. Opponent pips read their colour before the count. Spin buttons are added to the focus guard's control list, so Tab on them moves focus instead of advancing the phase.
3. **G12 phase bar.** Each phase button has its phase as its name even while the bar is collapsed. The current phase gets `aria-current="step"`. The bar expands while focus is inside it. Players who may not change phases get `aria-disabled` buttons that stay focusable and do nothing, with the reason as the tooltip. The same applies to Pass.
4. **G13/G14 dialogs.**
   - Zone views use `useDialogFocus` as a **non-modal** dialog. Two new options, `modal: false` (no Tab cycle) and `moveFocusIn: false`, both default to the existing modal behaviour. Focus moves in when a view opens: to the search box, or to the title when "Auto focus search bar" is off. It does not move while "Keep game chat focused" is on. Escape closes that view, and focus returns to where it was. The view is named through `aria-labelledby`, and its search box, close button and shuffle toggle are named.
   - Game info, "Put top cards on stack until…" and the player list's User details move onto `DialogShell`. `GameInfoDialog.css` was imported nowhere and is deleted.
5. **G15/G16 menus.**
   - Each player-list row has a "More actions for {name}" button. Enter, Space, Shift+F10 and the Menu key open the row's menu under the button. Right-click still opens it at the pointer.
   - From the keyboard, the hand button opens the hand menu under itself (`detail === 0`, Shift+F10, Menu key); before, the menu opened at (0,0). The button is named by the hand's size and has `aria-haspopup`.
   - Both menus now render on the shared `Menu` through `ContextMenuEntries`, a small adapter that draws the seat's `ContextMenuItem` model as `Menu` entries. The player list's private copy of the seat popup is deleted.
6. **G17 focus ring.** `GAME_FOCUS_RING` is a `:focus-visible` 2px accent ring, applied to every control above. The dead BEM `:focus-visible` rules in `Game.css` are deleted.
7. **G18 structure.** Each seat is a `region` named "Alice's seat". Its battlefield, stack and hand are groups named by owner and card count. The right sidebar is a named `complementary` landmark, and its Players label is a heading.
8. **e2e** `game-keyboard.spec.ts`, plus the changeset. Its `tabTo` helper moves from `keyboard-only.spec.ts` to `e2e/fixtures/keyboard.ts`.
9. **Focus-guard fix, found by the new e2e.** In all three browsers Shift+Tab got stuck on two tab stops that are not form controls: the game log (a scroll container, which Chromium and Firefox make focusable) and the sidebar resizer (a focusable separator, which WebKit puts in the tab order). On these elements the 17a guard ran Next Phase / Next Phase Action instead of moving focus. Now every tab stop (`[tabindex]` other than -1) keeps Tab navigation, as the guard's own comment already stated: only the body, the board and its cards keep desktop's phase binding. The game log gets `tabIndex={0}`, so every browser can scroll it from the keyboard. The focus-guard paragraph in `webatrice.instructions.md` now says so.
10. **Board scrollers leave the tab order, also found by the e2e.** Firefox puts scroll containers in the tab order. Shift+Tab reached the battlefield's horizontal scroller, where Tab is the board's Next Phase, so focus could not leave. The battlefield and hand scrollers now have `tabIndex={-1}`. A click still focuses them, so "click the table, press Tab" keeps desktop's binding. Cards and zones become reachable in C2 through a roving tab stop.

All new strings live in co-located `*.i18n.json` files. The literals in every file touched were moved to i18n too. `features/game` stays on PR 28's lint off-list (removing it is PR 32).

## Parity rows closed

Audit `aud.md` §1.2: **G8, G9, G11, G12, G13, G14, G15, G16, G17, G18** (C1). G1 was done in 17a.

## Desktop reference

- Life counter: left click +1, right click −1, and "Set counter..." (`cockatrice/src/game_graphics/board/abstract_counter.cpp:40-41, 137-144`). Up and Down map to the ±1, and Enter maps to Set counter. These are the life shortcuts `Player/aInc` / `aDec` / `aSet` (`client/settings/shortcuts_settings.h:361-367`).
- Life changes are logged as "%1 sets counter %2 to %3 (%4%5)." (`game_graphics/log/message_log_widget.cpp:670-677`). This is the line the live region announces.
- The zone view is a floating, non-modal window (`QGraphicsWidget(…, Qt::Window)`) that focuses its search box only when "focus card view search bar" is on (`game_graphics/zones/view_zone_widget.cpp:49, 69-72`). This is why it uses the non-modal focus model rather than `DialogShell`.
- "Put top cards on stack until..." title and field labels: `dlg_move_top_cards_until.cpp:18-53`.
- Player-list menu gating is unchanged from `interface/widgets/server/user/user_context_menu.cpp:348-416`. Hand menu entries: `game_graphics/player/menu/hand_menu.cpp`.
- Phase gating is unchanged (`usePhaseBar`: `canAdvancePhase` / `canPassTurn`, `webatrice-game.instructions.md` §Phase model).

## Testing

Run on Windows from the worktree root at the branch tip. Counts are from the final runs.

| Gate | Result |
|---|---|
| `npx turbo run typecheck --concurrency=1` | 5/5 tasks. Per commit, `tsc` (app and e2e) and `i18n:check` are clean. |
| `npm run lint` | 3/3 tasks, 0 problems |
| `npm run -w @cockatrice/webatrice i18n:check` | 117 catalogues, 777 sources, all keys resolve |
| Unit: sockatrice | 900 passed |
| Unit: datatrice | 1430 passed |
| Unit: webatrice | 4395 passed (`src/features/game` 1766 in 184 files, plus the rest 2629 in 344 files). Run in two chunks with `--maxWorkers=2`: the whole suite in one process exits without output on this PC. |
| Integration | sockatrice 175, datatrice 145, webatrice 272 passed |
| e2e (Servatrice 3.0.0 image; Chromium, Firefox, WebKit) | 96 passed, 12 skipped, 0 failed (15.8 min). The skips are the 3.1-only deck-sharing and report specs, and their 3.0 counterparts' mirror skips. |

New and changed specs (each written to fail first, then watched fail against the code before the fix):
- `ChatLog.spec`: the log is a polite, named region and a tab stop; the say box has one name; earlier lines keep their DOM nodes when a line is added and when the full log drops its oldest. `logRowKey.spec` covers the key helper.
- `PlayerInfoPanel.spec`: life is a spin button (Up/Down send ±1 via `incCounter`, Enter opens the set-life prompt); the opponent's life is a named group; the mana pool is one tab stop with Left/Right roving and Up/Down ±1.
- `PhaseTrack.spec`: phases are named while collapsed and the current one has `aria-current`; focus expands the bar; Enter changes phase; buttons are `aria-disabled` but focusable for a player who may not act.
- `useDialogFocus.spec` (non-modal and `moveFocusIn` options); `ZoneViewPanel.spec` (named non-modal dialog; focus in, Escape, focus return; title focus; keep-chat-focus); `GameInfoDialog.spec`, `MoveTopUntilDialog.spec`, `PlayerListDialogs.spec` (modal, initial focus, Tab trap, Escape).
- `ContextMenuEntries.spec`; `PlayerList.spec` ("More actions" opens the menu with focus in it; Escape returns focus; Shift+F10; arrows); `HandZone.spec` (named button; Enter, Space and Shift+F10 open the menu under the button, not at (0,0); focus return).
- `focusRing.spec`; `PlayerBoard.spec` and `BattlefieldSidebar.spec` (landmarks, zone group names, scrollers out of the tab order); `focusGuards.spec` (spin buttons and other tab stops keep Tab navigation; a scroller with `tabindex="-1"` does not).
- e2e `game-keyboard.spec.ts`: two clients; using only the keyboard, the active player changes life and mana, changes phase, uses the player-list menu and opens and closes a library view, with focus checked after each step and the other client's log confirming the changes reached the server.

Existing specs whose queries changed with the new names: the life total (`PlayerBoard.characterization`, `Game.seatComposition`, `Game.orchestration`), zone-view close and shuffle (`ZoneViewDialog`, `Game.zoneViews`, integration `library-view`), the move-top dialog title (`Game.moveTopUntil`, `Game.cardOps.characterization`), the kick entry and host badge (`Game.orchestration`, integration `host-change`), and `GamePage.canAdvancePhase` (`aria-disabled`).

## Notes for reviewers

- **DECISION: zone views are not built on `DialogShell`.** The task asked for DialogShell on G13. `DialogShell` is a modal with a backdrop and `aria-modal`. The focus guard pauses every game shortcut while an `aria-modal` element is mounted, and the backdrop would block dragging cards out of the view. Desktop's view is a non-modal window. So the zone view uses DialogShell's focus model (`useDialogFocus`) with `modal: false` instead. The three hand-rolled game modals (G14) do move onto `DialogShell` itself.
- **DECISION: life is a spin button**, not Enter = +1 / Shift+Enter = −1 (the audit offered both). It is the standard pattern for a number you step, and it leaves Enter free for desktop's "Set counter...".
- **DECISION: life changes are announced only through the game log**, which is one polite region. The life total has no live region of its own, so each change is read once. The focused spin button's value is read by the screen reader's own spin-button handling when you press a key. R3 should re-key any announcement filtering on its `kind` descriptors (aud2 §4).
- **DECISION: menus (G15/G16) use the shared `Menu` through a thin adapter**, `ContextMenuEntries`. Only the player-list and hand menus move. The card, pile and battlefield seat menus stay on the custom popup until C2 (G4) settles the menu stack. The seat test helpers (`openMenus`, `menuLabels`, `chooseMenuPath`) now accept both kinds.
- The test i18n instance (`renderWithProviders`) now also loads the English for the seat's life and zone labels, the hand button and the move-top dialog. Specs tell seats apart by player name, and some game specs reach these by their English text, as the e2e suite does.
- `i18n-default.json` was regenerated with the pre-commit hook off (`HUSKY=0`), because on Windows the translate hook reorders keys. Only this PR's keys are added, in the committed order. `i18n:check` passes at every commit.
- Follow-ups for C2: piles become controls (G5), so focus can return to the pile when a zone view closes; cards and zones get roving tab stops, since the battlefield and hand scrollers are now out of the tab order; the remaining seat menus; the arrow/attach target picker.
