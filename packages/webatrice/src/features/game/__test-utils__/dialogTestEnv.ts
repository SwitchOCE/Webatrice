import { ZoneName } from '@cockatrice/sockatrice';
import { makeGameEntry, makePlayerEntry, makePlayerProperties, makeZoneEntry } from '@cockatrice/datatrice/testing';
import type { GameEntry } from '@cockatrice/datatrice';

import { createMockWebClient } from '../../../__test-utils__';
import type { GameDialogEnv } from '../hooks/dialogs/gameDialogEnv';
import type { GameDialogSetters } from '../hooks/dialogs/useGameDialogState';

/** A local seat (player 1) with `deckCount` library cards and the `hand` card ids. */
export function makeDialogTestGame({ deckCount = 40, hand = [] as number[] } = {}): GameEntry {
  const local = makePlayerEntry({
    properties: makePlayerProperties({ playerId: 1 }),
    zones: {
      [ZoneName.DECK]: makeZoneEntry({ name: ZoneName.DECK, cardCount: deckCount }),
      [ZoneName.HAND]: makeZoneEntry({ name: ZoneName.HAND, cardCount: hand.length, order: hand }),
    },
  });
  return makeGameEntry({ localPlayerId: 1, started: true, players: { 1: local } });
}

/** A dialog env over a fixed game (id 1) and a mock WebClient, for the action-hook specs. */
export function makeDialogTestEnv(game: GameEntry = makeDialogTestGame()) {
  const webClient = createMockWebClient();
  const env: GameDialogEnv = {
    gameId: 1,
    webClient,
    readGame: () => game,
    readLocalPlayer: () => game.players[game.localPlayerId],
    judgeTarget: () => undefined,
  };
  return { env, webClient, game };
}

type SetterSpies = { [K in keyof GameDialogSetters]: GameDialogSetters[K] & ReturnType<typeof vi.fn> };

/** Every dialog state setter as a spy. */
export function makeSetterSpies(): SetterSpies {
  return {
    setZoneViews: vi.fn(),
    setCardMenu: vi.fn(),
    setZoneMenu: vi.fn(),
    setPlayerMenu: vi.fn(),
    setHandMenu: vi.fn(),
    setPrompt: vi.fn(),
    setRollDieOpen: vi.fn(),
    setLastDieSides: vi.fn(),
    setLastDieCount: vi.fn(),
    setCreateTokenOpen: vi.fn(),
    setSideboardOpen: vi.fn(),
    setRevealState: vi.fn(),
    setConcedeConfirm: vi.fn(),
    setLeaveConfirm: vi.fn(),
  };
}
