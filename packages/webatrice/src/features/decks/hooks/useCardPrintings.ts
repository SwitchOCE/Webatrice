import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { refreshCardDataPreferences, useCardOverride } from '@app/hooks';
import { CardDataSettingsDTO, fetchAllPrintings, lookupCard, type PrintingSummary } from '@app/services';

import { emptyPriceLookup, fetchPricesForCards, type PriceLookup } from '../pricing';

export interface CardPrintings {
  printings: PrintingSummary[];
  loading: boolean;
  error: string | null;
  prices: PriceLookup;
  pinnedPrintingId?: string;
  savingPin: boolean;
  setPinnedPrinting: (providerId: string | undefined) => Promise<void>;
}

export function useCardPrintings(cardName: string | undefined): CardPrintings {
  const { t } = useTranslation();
  const [resolvedName, setResolvedName] = useState<{ requested: string; canonical: string }>();
  const canonicalName = resolvedName && resolvedName.requested === cardName ? resolvedName.canonical : cardName;
  const pinnedPrintingId = useCardOverride(canonicalName ?? '');
  const [savingPin, setSavingPin] = useState(false);
  const activeName = useRef(cardName);
  activeName.current = cardName;
  const [printings, setPrintings] = useState<PrintingSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prices, setPrices] = useState<PriceLookup>(() => emptyPriceLookup());

  useEffect(() => {
    if (cardName === undefined) {
      return;
    }
    setPrintings([]);
    setPrices(emptyPriceLookup());
    setError(null);
    setLoading(true);
    const controller = new AbortController();
    (async () => {
      try {
        const [scryfall, local] = await Promise.all([
          fetchAllPrintings(cardName, controller.signal),
          lookupCard(cardName, controller.signal),
        ]);
        if (controller.signal.aborted) {
          return;
        }
        setResolvedName({ requested: cardName, canonical: local.name });
        let resolved: PrintingSummary[];
        if (scryfall.length > 0) {
          resolved = scryfall;
        } else {
          resolved = local.printings;
        }
        setPrintings(resolved);
        setLoading(false);

        const cards = resolved
          .filter((p) => p.scryfallId)
          .map((p) => ({ scryfallId: p.scryfallId!, name: cardName }));
        if (cards.length > 0) {
          fetchPricesForCards(cards)
            .then((lookup) => {
              if (controller.signal.aborted) {
                return;
              }
              setPrices(lookup);
            })
            .catch(() => {
              /* silent — tiles just render without a price */
            });
        }
      } catch (e) {
        if (controller.signal.aborted) {
          return;
        }
        setError(e instanceof Error ? e.message : t('PrintingPicker.loadFailed'));
        setLoading(false);
      }
    })();
    return () => {
      controller.abort();
    };
  }, [cardName, t]);

  const setPinnedPrinting = async (providerId: string | undefined) => {
    if (cardName === undefined || canonicalName === undefined || loading || savingPin) {
      return;
    }
    setSavingPin(true);
    setError(null);
    try {
      await CardDataSettingsDTO.setCardOverride(canonicalName, providerId);
      await refreshCardDataPreferences();
    } catch {
      if (activeName.current === cardName) {
        setError(t('PrintingPicker.pinFailed'));
      }
    } finally {
      setSavingPin(false);
    }
  };

  return { printings, loading, error, prices, pinnedPrintingId, savingPin, setPinnedPrinting };
}
