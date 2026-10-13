import { cardOverride } from '../services/cardDatabase/cardOverrides';
import { useCardDataPreferences } from './useCardDataPreferences';

export function useCardOverride(name: string): string | undefined {
  return cardOverride(useCardDataPreferences().value?.cardOverrides, name);
}
