import { useEffect, useState } from 'react';

import {
  gameCardImageFallback, gameCardImageUrl, lookupGameCard, resolveGameImagePrinting, type GameImageCard, type GameImageLookup,
} from '../services/cardImages';

export function useGameCardImage(target: GameImageCard | null | undefined) {
  const name = target?.name;
  const wireId = target?.scryfallId || undefined;
  const [resolved, setResolved] = useState<{ name: string; lookup: GameImageLookup }>();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!name) {
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retries = 0;
    const load = async () => {
      try {
        const lookup = await resolveGameImagePrinting(await lookupGameCard(name), wireId);
        if (!cancelled) {
          setResolved({ name, lookup });
          if (!gameCardImageUrl({ name, scryfallId: wireId }, lookup) && retries++ < 2) {
            timer = setTimeout(() => void load(), 30_000);
          }
        }
      } catch {
        if (!cancelled && retries++ < 2) {
          timer = setTimeout(() => void load(), 30_000);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [name, wireId]);
  const primary = target ? gameCardImageUrl(target, resolved?.name === name ? resolved.lookup : undefined) : null;
  useEffect(() => setFailedUrl(null), [primary]);
  return {
    src: primary && failedUrl === primary ? gameCardImageFallback(primary) ?? primary : primary,
    onError: () => setFailedUrl(primary),
  };
}
