import {
  cleanScryfallName, dexieService, fetchScryfallDetail, lookupCard, preferredPrinting, type LookupResult, type Token,
} from '@app/services';
import { onSessionEnd, sessionGeneration } from '../../../services/session';
import { scryfallToLookup } from '../../../services/cards/catalog/scryfallCardMapper';

export interface GameImageCard {
  name: string;
  scryfallId?: string;
  imageUri?: string;
}

export interface GameImageLookup {
  card: LookupResult;
  token?: Token;
  imageCard?: LookupResult;
}

const pending = new Map<string, Promise<GameImageLookup>>();
const successful = new Map<string, GameImageLookup>();
const printingImages = new Map<string, Promise<LookupResult | undefined>>();
interface TokenIndex {
  exact: Map<string, Token>;
  cleaned: Map<string, Token>;
}
let tokenIndex: Promise<TokenIndex> | undefined;
onSessionEnd(() => {
  pending.clear();
  successful.clear();
  printingImages.clear();
  tokenIndex = undefined;
});

const exactName = (name: string) => name.trim().normalize('NFC').toLowerCase();
const imageName = (name: string) => cleanScryfallName(name).normalize('NFC').toLowerCase();
const validWireId = (id?: string) => id && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id) ? id : undefined;

function readTokenIndex(): Promise<TokenIndex> {
  if (tokenIndex) {
    return tokenIndex;
  }
  const request = dexieService.tokens.toArray().then((tokens: Token[]) => {
    const index: TokenIndex = { exact: new Map(), cleaned: new Map() };
    for (const token of tokens) {
      const exact = exactName(token.name.value);
      const cleaned = imageName(token.name.value);
      if (!index.exact.has(exact)) {
        index.exact.set(exact, token);
      }
      if (!index.cleaned.has(cleaned)) {
        index.cleaned.set(cleaned, token);
      }
    }
    return index;
  }).catch((error: unknown) => {
    if (tokenIndex === request) {
      tokenIndex = undefined;
    }
    throw error;
  });
  tokenIndex = request;
  return request;
}

export function lookupGameCard(name: string): Promise<GameImageLookup> {
  const key = exactName(name);
  const cached = successful.get(key);
  if (cached) {
    return Promise.resolve(cached);
  }
  const existing = pending.get(key);
  if (existing) {
    return existing;
  }
  const generation = sessionGeneration();
  const request = Promise.all([
    lookupCard(name),
    readTokenIndex().catch(() => undefined),
  ]).then(([card, index]) => {
    const isToken = cleanScryfallName(name) !== name.trim() || /\bToken\b/i.test(card.typeLine ?? '');
    const lookup = {
      card,
      token: index?.exact.get(key) ?? (isToken ? index?.cleaned.get(imageName(name)) : undefined),
    };
    if (card.found && index && generation === sessionGeneration()) {
      successful.set(key, lookup);
    }
    return lookup;
  }).finally(() => {
    if (pending.get(key) === request) {
      pending.delete(key);
    }
  });
  pending.set(key, request);
  return request;
}

export async function resolveGameImagePrinting(lookup: GameImageLookup, wireId?: string): Promise<GameImageLookup> {
  const wirePrinting = validWireId(wireId);
  const sets = tokenPrintings(lookup.token);
  const id = wirePrinting || sets.find((printing) => printing.uuid)?.uuid || preferredPrinting(lookup.card)?.scryfallId;
  const faces = (lookup.imageCard ?? lookup.card).faces;
  if (!id || (!wirePrinting && sets.some((printing) => printing.picURL || printing.picurl)) || !faces?.some((face) => {
    const identity = imageIdentity(face.imageUri);
    return identity && identity.id !== id;
  })) {
    return lookup;
  }
  let request = printingImages.get(id);
  if (!request) {
    request = fetchScryfallDetail(id, lookup.card.name).then((card) => card
      ? scryfallToLookup({ id: card.id, name: card.name, card_faces: card.card_faces }) : undefined).catch(() => undefined);
    printingImages.set(id, request);
  }
  const imageCard = await request;
  if (!imageCard) {
    if (printingImages.get(id) === request) {
      printingImages.delete(id);
    }
    throw new Error('Card image printing lookup failed');
  }
  return { ...lookup, imageCard };
}

function tokenPrintings(token?: Token) {
  const sets = token?.set;
  return sets ? Array.isArray(sets) ? sets : [sets] : [];
}

function imageIdentity(uri?: string): { id: string; side: string } | undefined {
  if (!uri) {
    return undefined;
  }
  const cdn = /^https:\/\/cards\.scryfall\.io\/[^/]+\/(front|back)\/[^/]+\/[^/]+\/([^/.?]+)\.[^?]+/.exec(uri);
  if (cdn) {
    return { id: cdn[2], side: cdn[1] };
  }
  const api = /^https:\/\/api\.scryfall\.com\/cards\/([^/?]+)\?/.exec(uri);
  if (api && api[1] !== 'named') {
    return { id: api[1], side: new URL(uri).searchParams.get('face') === 'back' ? 'back' : 'front' };
  }
  return undefined;
}

export function gameCardImageUrl(target: GameImageCard, lookup?: GameImageLookup): string | null {
  const wireId = validWireId(target.scryfallId);
  const printings = wireId ? [] : tokenPrintings(lookup?.token);
  const picture = printings.find((printing) => printing.picURL || printing.picurl);
  const localUri = picture?.picURL || picture?.picurl;
  const localId = printings.find((printing) => printing.uuid)?.uuid;
  const imageCard = lookup?.imageCard ?? lookup?.card;
  const face = imageCard?.faces?.find((entry) => imageName(entry.name) === imageName(target.name));
  const faceUri = lookup?.imageCard ? face?.imageUri : target.imageUri ?? face?.imageUri;
  const uri = localUri ?? faceUri;
  const identity = imageIdentity(uri);
  if (!wireId && uri && !identity && !uri.startsWith('https://api.scryfall.com/')) {
    return uri;
  }
  const id = wireId ?? (localUri ? identity?.id : undefined) ?? localId
    ?? (lookup && preferredPrinting(lookup.card)?.scryfallId) ?? identity?.id;
  if (!id) {
    return null;
  }
  const side = identity?.id === id ? identity.side : 'front';
  return `https://cards.scryfall.io/large/${side}/${id[0]}/${id[1]}/${id}.jpg`;
}

export function gameCardImageFallback(url: string | null): string | null {
  const identity = imageIdentity(url ?? undefined);
  return url?.startsWith('https://cards.scryfall.io/') && identity
    ? `https://api.scryfall.com/cards/${encodeURIComponent(identity.id)}?format=image&version=large&face=${identity.side}`
    : null;
}
