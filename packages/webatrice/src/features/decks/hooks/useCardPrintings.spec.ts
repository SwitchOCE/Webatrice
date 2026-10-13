import { act, renderHook, waitFor } from '@testing-library/react';

import { CardDataSettingsDTO, fetchAllPrintings, lookupCard } from '@app/services';

import { cardDataPreferencesStore } from '@app/hooks';

import { emptyPriceLookup, fetchPricesForCards } from '../pricing';
import { useCardPrintings } from './useCardPrintings';

vi.mock('@app/services', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@app/services')>()),
  fetchAllPrintings: vi.fn(),
  lookupCard: vi.fn(),
}));
vi.mock('../pricing', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../pricing')>()),
  fetchPricesForCards: vi.fn(),
}));

describe('useCardPrintings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(lookupCard).mockImplementation(async (name) => ({ name, found: false, source: 'unknown', printings: [] }));
  });

  it('loads nothing without a card', () => {
    const { result } = renderHook(() => useCardPrintings(undefined));
    expect(result.current.loading).toBe(false);
    expect(fetchAllPrintings).not.toHaveBeenCalled();
  });

  it('lists every Scryfall printing, then prices the ones with an id', async () => {
    vi.mocked(fetchAllPrintings).mockResolvedValue([
      { set: 'lea', collectorNumber: '161', scryfallId: 'id-lea' },
      { set: 'm11', collectorNumber: '149' },
    ]);
    const prices = emptyPriceLookup();
    prices.byId.set('id-lea', { usd: 400, tcgplayer: null });
    vi.mocked(fetchPricesForCards).mockResolvedValue(prices);

    const { result } = renderHook(() => useCardPrintings('Lightning Bolt'));

    await waitFor(() => expect(result.current.prices.byId.get('id-lea')?.usd).toBe(400));
    expect(result.current.printings.map((p) => p.set)).toEqual(['lea', 'm11']);
    expect(result.current.loading).toBe(false);
    expect(fetchPricesForCards).toHaveBeenCalledWith([{ scryfallId: 'id-lea', name: 'Lightning Bolt' }]);
  });

  it('falls back to the catalog printings when Scryfall has none', async () => {
    vi.mocked(fetchAllPrintings).mockResolvedValue([]);
    vi.mocked(lookupCard).mockResolvedValue({
      found: true, source: 'dexie', name: 'Custom', printings: [{ set: 'cus', collectorNumber: '1' }],
    });

    const { result } = renderHook(() => useCardPrintings('Custom'));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.printings).toEqual([{ set: 'cus', collectorNumber: '1' }]);
    expect(fetchPricesForCards).not.toHaveBeenCalled();
  });

  it('reports a failure', async () => {
    vi.mocked(fetchAllPrintings).mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useCardPrintings('X'));
    await waitFor(() => expect(result.current.error).toBe('boom'));
    expect(result.current.loading).toBe(false);
  });

  it('aborts the abandoned lookup when the card changes', () => {
    vi.mocked(fetchAllPrintings).mockImplementation(() => new Promise(() => {}));
    const { rerender } = renderHook(({ name }) => useCardPrintings(name), {
      initialProps: { name: 'Lightning Bolt' },
    });
    const firstSignal = vi.mocked(fetchAllPrintings).mock.calls[0]?.[1];

    rerender({ name: 'Opt' });

    expect(firstSignal).toBeInstanceOf(AbortSignal);
    expect(firstSignal?.aborted).toBe(true);
    expect(fetchAllPrintings).toHaveBeenLastCalledWith('Opt', expect.any(AbortSignal));
  });
});


it('persists pin and unpin actions and refreshes shared preferences', async () => {
  vi.mocked(fetchAllPrintings).mockResolvedValue([]);
  vi.mocked(lookupCard).mockResolvedValue({ found: true, source: 'dexie', name: 'Bolt', printings: [] });
  const write = vi.spyOn(CardDataSettingsDTO, 'setCardOverride').mockResolvedValue();
  const get = vi.spyOn(CardDataSettingsDTO, 'get').mockResolvedValue(new CardDataSettingsDTO({ cardOverrides: { Bolt: 'pin' } }));
  const { result } = renderHook(() => useCardPrintings('Bolt'));
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => result.current.setPinnedPrinting('pin'));
  expect(write).toHaveBeenLastCalledWith('Bolt', 'pin');
  expect(result.current.pinnedPrintingId).toBe('pin');
  get.mockResolvedValue(new CardDataSettingsDTO());
  await act(() => result.current.setPinnedPrinting(undefined));
  expect(write).toHaveBeenLastCalledWith('Bolt', undefined);
  expect(result.current.pinnedPrintingId).toBeUndefined();
});

it('reports a failed pin save without publishing unsaved preferences', async () => {
  vi.mocked(fetchAllPrintings).mockResolvedValue([]);
  vi.mocked(lookupCard).mockResolvedValue({ found: true, source: 'dexie', name: 'Bolt', printings: [] });
  cardDataPreferencesStore.setValue({
    setPreferences: new Map(), setLongNames: new Map(), pictureUrlTemplates: [], cardOverrides: { Bolt: 'old' },
  });
  vi.spyOn(CardDataSettingsDTO, 'setCardOverride').mockRejectedValue(new Error('disk'));
  const { result } = renderHook(() => useCardPrintings('Bolt'));
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => result.current.setPinnedPrinting('new'));
  expect(result.current.pinnedPrintingId).toBe('old');
  expect(result.current.error).toBe('PrintingPicker.pinFailed');
  expect(result.current.savingPin).toBe(false);
});


it('pins under the exact canonical card name returned by the catalogue', async () => {
  vi.mocked(fetchAllPrintings).mockResolvedValue([{ scryfallId: 'pin' }]);
  vi.mocked(fetchPricesForCards).mockResolvedValue(emptyPriceLookup());
  vi.mocked(lookupCard).mockResolvedValue({ found: true, source: 'scryfall', name: 'Lightning Bolt', printings: [{ scryfallId: 'pin' }] });
  const write = vi.spyOn(CardDataSettingsDTO, 'setCardOverride').mockResolvedValue();
  const { result } = renderHook(() => useCardPrintings('lightning bolt'));
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(() => result.current.setPinnedPrinting('pin'));
  expect(write).toHaveBeenCalledWith('Lightning Bolt', 'pin');
});
