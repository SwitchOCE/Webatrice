import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  CardDataSettingsDTO, cardOverride, dexieService, lookupCard, lookupCards, lookupCardsCached,
  preferredPrinting, refreshCardDataPreferences,
} from '@app/services';
import { assembleDeckCard } from '../../../../src/features/decks/hydrate';
import { zoneViewMetaFromLookup } from '../../../../src/features/game/dialogs/shared/useCardCatalogMeta';
import { seatCardMetaFromLookup } from '../../../../src/features/game/components/ui/PlayerBoard/useSeatCardMetadata';
import { deckCardImageUrl } from '../../../../src/features/game/components/ui/PlayerBoard/deckCardImageUrl';
import { createAllRelated } from '../../../../src/features/game/components/context-menus/CardContextMenu/relatedCardActions';

beforeEach(async () => {
  vi.useRealTimers();
  await Promise.all([
    dexieService.cardDataSettings.clear(), dexieService.cards.clear(), dexieService.tokens.clear(),
    dexieService.sets.clear(), dexieService.setPreferences.clear(), dexieService.scryfallCache.clear(),
  ]);
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 404 })));
  await dexieService.cards.put({ name: { value: 'Soldier' }, set: [
    { value: 'A', uuid: 'first' }, { value: 'B', uuid: 'pinned' },
  ] });
  await refreshCardDataPreferences();
});

afterEach(() => vi.unstubAllGlobals());

it('defaults old settings to no pins and persists exact names without a schema change', async () => {
  await dexieService.cardDataSettings.put({ id: 'singleton', pictureUrlTemplates: ['https://mirror/!name!'] });
  expect((await CardDataSettingsDTO.get()).cardOverrides).toEqual({});
  await Promise.all([
    CardDataSettingsDTO.setCardOverride('Soldier', 'pinned'),
    CardDataSettingsDTO.setCardOverride('soldier', 'lower'),
    CardDataSettingsDTO.setCardOverride(' Fire // Ice ', 'split'),
    CardDataSettingsDTO.setCardOverride('__proto__', 'special'),
  ]);
  const saved = await CardDataSettingsDTO.get();
  expect(saved.cardOverrides).toEqual({ Soldier: 'pinned', soldier: 'lower', ' Fire // Ice ': 'split', ['__proto__']: 'special' });
  expect(cardOverride(saved.cardOverrides, 'Fire // Ice')).toBeUndefined();
  expect(saved.pictureUrlTemplates).toEqual(['https://mirror/!name!']);
  await CardDataSettingsDTO.setCardOverride('Soldier', undefined);
  expect((await CardDataSettingsDTO.get()).cardOverrides).toEqual({ soldier: 'lower', ' Fire // Ice ': 'split', ['__proto__']: 'special' });
});

it.each(['pinned', 'missing'])('carries %s through single, batch and cached catalogue lookups and every default consumer', async (id) => {
  await lookupCardsCached(['Soldier']);
  await CardDataSettingsDTO.setCardOverride('Soldier', id);
  await refreshCardDataPreferences();
  const results = [
    await lookupCard('Soldier'),
    (await lookupCards(['Soldier'])).get('Soldier')!,
    (await lookupCardsCached(['Soldier'])).get('Soldier')!,
  ];
  for (const result of results) {
    expect(result.pinnedPrintingId).toBe(id);
    expect(result.printings).toHaveLength(2);
    expect(preferredPrinting(result)?.scryfallId).toBe(id === 'pinned' ? id : undefined);
    const card = assembleDeckCard({ name: 'Soldier', quantity: 1, category: 'main' }, result);
    expect(card.name).toBe('Soldier');
    expect(card.scryfallId).toBe(id === 'pinned' ? id : undefined);
    expect(zoneViewMetaFromLookup('Soldier', result)).toMatchObject({ name: 'Soldier', set: id === 'pinned' ? 'B' : null });
    const meta = seatCardMetaFromLookup(result);
    expect(meta.scryfallId).toBe(id === 'pinned' ? id : undefined);
    if (id === 'missing') {
      expect(deckCardImageUrl({ name: 'Soldier', scryfallId: meta.scryfallId })).toContain('named?exact=Soldier');
    }
    const created = createAllRelated({
      related: [{ name: 'Soldier', origin: 'related' }], tokenMeta: new Map([['Soldier', result]]),
      parentMeta: undefined, sourceCardId: 1, parentName: 'Maker',
    });
    expect(created.requests[0]).toMatchObject({ name: 'Soldier', providerId: id });
    expect(created.lastToken).toMatchObject({ name: 'Soldier', providerId: id });
  }
  expect((await CardDataSettingsDTO.get()).cardOverrides.Soldier).toBe(id);
  await CardDataSettingsDTO.setCardOverride('Soldier', undefined);
  await refreshCardDataPreferences();
  const unpinned = (await lookupCardsCached(['Soldier'])).get('Soldier')!;
  expect(unpinned.pinnedPrintingId).toBeUndefined();
  expect(preferredPrinting(unpinned)?.scryfallId).toBe('first');
});


it('resolves a pinned Scryfall printing even when the local catalogue contains another printing', async () => {
  const pinned = {
    id: 'remote', name: 'Soldier', set: 'REMOTE', collector_number: '2', layout: 'token',
    image_uris: { normal: 'https://img/remote.jpg' },
  };
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
    ok: url.endsWith('/cards/remote'), status: url.endsWith('/cards/remote') ? 200 : 404, json: async () => pinned,
  })));
  await CardDataSettingsDTO.setCardOverride('Soldier', 'remote');
  await refreshCardDataPreferences();
  expect(preferredPrinting(await lookupCard('Soldier'))).toMatchObject({ scryfallId: 'remote', imageUri: 'https://img/remote.jpg' });
  expect(preferredPrinting((await lookupCards(['Soldier'])).get('Soldier')!)).toMatchObject({ scryfallId: 'remote' });
});
