import Dexie, { type Transaction } from 'dexie';

import { defaultSetOrder, isKnownIgnored, setCode } from '../../cardDatabase/setPriority';
import type { Card, CardSource, Format, Info, Set, SetPreference, Token } from '../types';

export enum Stores {
  SETTINGS = 'settings',
  CARDS = 'cards',
  SETS = 'sets',
  TOKENS = 'tokens',
  HOSTS = 'hosts',
  FORMATS = 'formats',
  INFO = 'info',
  SCRYFALL_CACHE = 'scryfallCache',
  // One row per loaded file (cards.xml, tokens.xml, spoiler.xml, custom sets,
  // editor tokens). `cards`/`sets`/`tokens`/`formats` become a derived view
  // rebuilt from these, which is what makes "Reload card database" possible.
  CARD_SOURCES = 'cardSources',
  // Per-set enabled / art-priority options, keyed by set code. Separate from
  // `sets` so re-imports never reset them (desktop keeps them in settings).
  SET_PREFERENCES = 'setPreferences',
  // Singleton: picture URL templates and new-set behaviour.
  CARD_DATA_SETTINGS = 'cardDataSettings',
}

export const LEGACY_SOURCE_ID = 'legacy';

/**
 * v5 upgrade. Existing installs already hold imported cards but no record of
 * where they came from: wrap them in a `legacy` source so the first rebuild
 * keeps them, and seed set preferences the way desktop's first run does
 * (`guessSortKeys` + `enableAll`) so art priority works immediately.
 */
export async function migrateToV5(tx: Transaction): Promise<void> {
  const [cards, sets, tokens, formats, infos] = await Promise.all([
    tx.table<Card>(Stores.CARDS).toArray(),
    tx.table<Set>(Stores.SETS).toArray(),
    tx.table<Token>(Stores.TOKENS).toArray(),
    tx.table<Format>(Stores.FORMATS).toArray(),
    tx.table<Info>(Stores.INFO).toArray(),
  ]);

  if (sets.length) {
    const preferences: SetPreference[] = defaultSetOrder(sets).map((set, i) => ({
      code: setCode(set),
      sortKey: i,
      enabled: true,
      isKnown: !isKnownIgnored(set),
    }));
    await tx.table<SetPreference>(Stores.SET_PREFERENCES).bulkPut(preferences);
  }

  if (cards.length || sets.length || tokens.length || formats.length) {
    const info = infos[0];
    const source: CardSource = {
      id: LEGACY_SOURCE_ID,
      kind: 'legacy',
      fileName: 'cards.xml',
      origin: 'migration',
      order: 0,
      importedAt: info?.importedAt ?? new Date().toISOString(),
      counts: { cards: cards.length, sets: sets.length, tokens: tokens.length, formats: formats.length },
      records: { cards, sets, tokens, formats, info },
      sourceVersion: info?.sourceVersion,
      author: info?.author,
      createdAt: info?.createdAt,
    };
    await tx.table<CardSource>(Stores.CARD_SOURCES).put(source);
  }
}

export const schemaV5 = (db: Dexie) => {
  db.version(5)
    .stores({
      [Stores.CARD_SOURCES]: 'id',
      [Stores.SET_PREFERENCES]: 'code',
      [Stores.CARD_DATA_SETTINGS]: 'id',
    })
    .upgrade(migrateToV5);
};
