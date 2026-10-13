import { act, renderHook } from '@testing-library/react';

import { cardDataPreferencesStore } from './useCardDataPreferences';
import { useCardOverride } from './useCardOverride';

it('reads exact names and updates after a pin or unpin', () => {
  const preferences = { setPreferences: new Map(), setLongNames: new Map(), pictureUrlTemplates: [] };
  cardDataPreferencesStore.setValue({ ...preferences, cardOverrides: { Bolt: 'stale' } });
  const { result, rerender } = renderHook(({ name }) => useCardOverride(name), { initialProps: { name: 'Bolt' } });
  expect(result.current).toBe('stale');
  rerender({ name: 'bolt' });
  expect(result.current).toBeUndefined();
  rerender({ name: 'Bolt' });
  act(() => cardDataPreferencesStore.setValue({ ...preferences, cardOverrides: {} }));
  expect(result.current).toBeUndefined();
});
