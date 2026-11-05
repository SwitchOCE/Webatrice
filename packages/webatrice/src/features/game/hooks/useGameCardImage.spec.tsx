import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { Images } from '@app/images';
import { lookupCard, type Token } from '@app/services';
import { lookupGameCard } from '../services/cardImages';
import { endSession } from '../../../services/session';
import type { ScryfallCard } from '../../../services/scryfall/types';
import Card from '../components/ui/SeatCard/SeatCard';
import { BigCardPreview } from '../components/ui/BigCardPreview/BigCardPreview';
import CardPreviewPane from '../components/CardPreviewPane/CardPreviewPane';
import { CardPreviewProvider, createCardPreviewStore } from '../components/ui/CardPreviewContext';
import { useSeatCardMetadata } from '../components/ui/PlayerBoard/useSeatCardMetadata';
import { DEFAULT_PICTURE_URL_TEMPLATES, expandPictureUrlTemplate } from '../../../services/cardDatabase/pictureUrlTemplates';

const database = vi.hoisted(() => ({
  cache: new Map<string, unknown>(),
  cards: new Map<string, unknown>(),
  tokens: [] as Token[],
  put: vi.fn(),
  readTokens: vi.fn(),
  readCard: vi.fn(),
}));

vi.mock('../../../services/dexie', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../services/dexie')>()),
  dexieService: {
    cards: { get: async (name: string) => {
      database.readCard(name); return database.cards.get(name);
    }, bulkGet: async (names: string[]) => names.map(() => undefined) },
    tokens: { toArray: () => database.readTokens() },
    scryfallCache: {
      get: async (name: string) => database.cache.get(name),
      bulkGet: async (names: string[]) => names.map((name) => database.cache.get(name)),
      put: async (record: { name: string }) => {
        database.put(record); database.cache.set(record.name, record);
      },
      bulkPut: async (records: Array<{ name: string }>) => records.forEach((record) => database.cache.set(record.name, record)),
    },
  } }));
vi.mock('@app/hooks', () => ({
  usePreference: () => false,
  useCardDataPreferences: () => ({ value: undefined }),
}));

let epoch = 0;
const id = '64f4dc68-aaaa-bbbb-cccc-111111111111';
const cdn = (side = 'front', printing = id) => `https://cards.scryfall.io/large/${side}/${printing[0]}/${printing[1]}/${printing}.jpg`;
const faceUri = (side: string) => cdn(side).replace('/large/', '/normal/') + '?12345';
const doubleToken = (front: string, back: string): ScryfallCard => ({
  id, name: `${front} // ${back}`, layout: 'double_faced_token',
  card_faces: [
    { name: front, image_uris: { normal: faceUri('front') } },
    { name: back, power: '1', toughness: '1', colors: ['W'], image_uris: { normal: faceUri('back') } },
  ],
});
const art = (container: ParentNode) => container.querySelector('img')?.getAttribute('src');
const flush = async (ms = 0) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(epoch += 1_000_000);
  database.cache.clear();
  database.cards.clear();
  database.tokens = [];
  database.readTokens.mockImplementation(async () => database.tokens);
  window.localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
});

afterEach(() => {
  endSession();
  vi.unstubAllGlobals();
});

it.each([
  ['Soldier Token ', doubleToken('Goblin', 'Soldier'), 'back'],
  ['Treasure (Token)', doubleToken('Dinosaur', 'Treasure'), 'back'],
  ['Zombie Token', doubleToken('Snake', 'Zombie'), 'back'],
  ['Goblin Token', doubleToken('Goblin', 'Soldier'), 'front'],
])('renders the matching art for %s on the board, hover, side pane and click preview', async (name, record, side) => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(record)));
  vi.stubGlobal('fetch', fetchMock);
  const store = createCardPreviewStore();
  const view = render(<CardPreviewProvider store={store}>
    <Card name={name} />
    <BigCardPreview />
    <CardPreviewPane />
  </CardPreviewProvider>);
  expect(art(view.container.querySelector('.seat-card')!)).toBe(Images.Logo);
  await flush();
  expect(art(view.container.querySelector('.seat-card')!)).toBe(cdn(side));
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(String(fetchMock.mock.calls[0][0])).toContain(`exact=${encodeURIComponent(name.trim().replace(/\s*\(?Token\)?$/i, ''))}`);
  fireEvent.mouseEnter(view.container.querySelector('.seat-card')!);
  await flush(400);
  expect(art(screen.getByTestId('hover-card-zoom'))).toBe(cdn(side));
  expect(art(screen.getByTestId('card-preview-pane'))).toBe(cdn(side));
  fireEvent.mouseDown(view.container.querySelector('.seat-card')!, { button: 1 });
  await flush(500);
  expect(art(screen.getByTestId('big-card-preview'))).toBe(cdn(side));
  expect([...document.querySelectorAll('img')].every((image) => !image.src.includes('api.scryfall.com'))).toBe(true);
  view.unmount();
  await flush();
});

it.each([true, false])('uses the same front URL for board and hover, with a wire id: %s', async (wireId) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ id, name: 'Beast' }))));
  const store = createCardPreviewStore();
  const view = render(<CardPreviewProvider store={store}>
    <Card name="Beast Token" scryfallId={wireId ? id : undefined} /><BigCardPreview />
  </CardPreviewProvider>);
  await flush();
  fireEvent.mouseEnter(view.container.querySelector('.seat-card')!);
  await flush(400);
  expect(art(screen.getByTestId('hover-card-zoom'))).toBe(art(view.container.querySelector('.seat-card')!));
  expect(art(screen.getByTestId('hover-card-zoom'))).toBe(cdn());
  expect(cdn()).toBe(expandPictureUrlTemplate(DEFAULT_PICTURE_URL_TEMPLATES[0], {
    name: 'Beast', set: { code: 'T', longName: 'Tokens', printing: { uuid: id } }, props: { side: 'front' }, lang: 'en',
  }));
  view.unmount();
  await flush();
});

it('recovers after a 429 without ever requesting a name-only image or remembering not-found', async () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(new Response('', { status: 429 }))
    .mockResolvedValue(new Response(JSON.stringify({ id, name: 'Beast' })));
  vi.stubGlobal('fetch', fetchMock);
  const view = render(<Card name="Beast Token" />);
  await flush(29_999);
  expect(art(view.container)).toBe(Images.Logo);
  expect(database.put).not.toHaveBeenCalled();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  await flush(1);
  expect(art(view.container)).toBe(cdn());
  expect(database.cache.get('Beast Token')).toMatchObject({ found: true });
  expect(fetchMock.mock.calls.every(([url]) => !String(url).includes('format=image'))).toBe(true);
  view.unmount();
});

it('keeps known-id art without retrying name lookups when metadata is offline', async () => {
  const fetchMock = vi.fn().mockRejectedValue(new TypeError('offline'));
  vi.stubGlobal('fetch', fetchMock);
  const view = render(<Card name="Beast Token" scryfallId={id} />);
  await flush(90_000);
  expect(art(view.container)).toBe(cdn());
  expect(fetchMock).toHaveBeenCalledTimes(1);
  view.unmount();
});

it.each(['429', 'network'])('does not freeze seat metadata or persistent not-found after %s failure', async (failure) => {
  const fetchMock = failure === '429'
    ? vi.fn().mockResolvedValue(new Response('', { status: 429 }))
    : vi.fn().mockRejectedValue(new TypeError('offline'));
  vi.stubGlobal('fetch', fetchMock);
  const cards = [{ name: 'Beast Token', id: '1', scryfallId: '', slot: { row: 0, col: 0 }, subSlot: 0, tapped: false }];
  const view = renderHook(({ battlefieldCards }) => useSeatCardMetadata({ isSelf: false, deckCards: [], battlefieldCards }), {
    initialProps: { battlefieldCards: cards },
  });
  await flush(failure === '429' ? 60_000 : 0);
  expect(database.put).not.toHaveBeenCalled();
  expect(view.result.current.cardMetaByName.has('Beast Token')).toBe(false);
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ id, name: 'Beast', power: '3', toughness: '3' })));
  view.rerender({ battlefieldCards: [...cards] });
  await flush(failure === '429' ? 30_000 : 500);
  expect(view.result.current.cardMetaByName.get('Beast Token')).toMatchObject({ scryfallId: id, pt: '3/3' });
  view.unmount();
});

it('reads cached results by the requested token name and the canonical combined name', async () => {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(doubleToken('Goblin', 'Soldier'))));
  vi.stubGlobal('fetch', fetchMock);
  await lookupCard('Soldier Token');
  await flush();
  await lookupCard('Soldier Token');
  await lookupCard('Goblin // Soldier');
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('preloads the same looked-up id and face as the board, with one metadata request', async () => {
  const preloaded: string[] = [];
  vi.spyOn(window, 'Image').mockImplementation(function image() {
    return { set src(value: string) {
      preloaded.push(value);
    } } as HTMLImageElement;
  } as unknown as () => HTMLImageElement);
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(doubleToken('Goblin', 'Soldier'))));
  vi.stubGlobal('fetch', fetchMock);
  const deckCards = [{ name: 'Soldier Token', scryfallId: '', sideboard: false, commander: false }];
  function Seat() {
    const meta = useSeatCardMetadata({ isSelf: true, deckCards, battlefieldCards: [] });
    return <Card name="Soldier Token" scryfallId={deckCards[0].scryfallId}
      imageUri={meta.resolveFaceImageUri('Soldier Token')} />;
  }
  const view = render(<Seat />);
  await flush();
  expect(preloaded).toEqual([cdn('back')]);
  expect(art(view.container)).toBe(preloaded[0]);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  view.unmount();
});

it.each(['wire', 'xml'] as const)('keeps the %s printing when the name lookup supplies another printing', async (source) => {
  const ownId = 'abcd1111-aaaa-bbbb-cccc-111111111111';
  const preloaded: string[] = [];
  vi.spyOn(window, 'Image').mockImplementation(function image() {
    return { set src(value: string) {
      preloaded.push(value);
    } } as HTMLImageElement;
  } as unknown as () => HTMLImageElement);
  if (source === 'xml') {
    database.cards.set('Soldier Token', { name: { value: 'Soldier Token' }, set: { value: 'T', uuid: ownId } });
  }
  const fetchMock = vi.fn(async (url: string) => new Response(JSON.stringify(url.includes('/cards/named')
    ? doubleToken('Goblin', 'Soldier')
    : { id: ownId, name: 'Soldier', image_uris: { large: cdn('front', ownId) } })));
  vi.stubGlobal('fetch', fetchMock);
  const deckCards = [{ name: 'Soldier Token', scryfallId: source === 'wire' ? ownId : '', sideboard: false, commander: false }];
  function Seat() {
    const meta = useSeatCardMetadata({ isSelf: true, deckCards, battlefieldCards: [] });
    return <Card name="Soldier Token" scryfallId={deckCards[0].scryfallId}
      imageUri={meta.resolveFaceImageUri('Soldier Token')} />;
  }
  const view = render(<Seat />);
  await flush(500);
  expect(preloaded).toEqual([cdn('front', ownId)]);
  expect(art(view.container)).toBe(preloaded[0]);
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    'https://api.scryfall.com/cards/named?exact=Soldier', `https://api.scryfall.com/cards/${ownId}`,
  ]);
  view.unmount();
});

it('uses local token pictures before uuid while retaining Scryfall metadata', async () => {
  database.tokens = [{
    name: { value: 'Goblin (Token) ' }, set: { value: 'T', uuid: 'wrong-shared-id', picURL: cdn('back') + '?old' },
    prop: { value: { pt: { value: '9/9' } } },
  }];
  const record = { id: 'other', name: '_____ Goblin', power: '1', toughness: '1', colors: ['R'] };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(record))));
  const view = render(<Card name="Goblin Token" />);
  const battlefieldCards = [{ name: 'Goblin Token', id: '1', scryfallId: '', slot: { row: 0, col: 0 }, subSlot: 0, tapped: false }];
  const meta = renderHook(() => useSeatCardMetadata({ isSelf: false, deckCards: [], battlefieldCards }));
  await flush();
  expect(art(view.container)).toBe(cdn('back'));
  expect(meta.result.current.cardMetaByName.get('Goblin Token')).toMatchObject({ pt: '1/1', colors: ['R'] });
  view.unmount();
  meta.unmount();
});

it('uses a local token uuid when it has no picture URL', async () => {
  database.tokens = [{ name: { value: 'Goblin Token ' }, set: { value: 'T', uuid: id } }];
  const record = { id: 'other', name: 'Goblin', type_line: 'Token Creature - Goblin' };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(record))));
  const view = render(<Card name="Goblin" />);
  await flush();
  expect(art(view.container)).toBe(cdn());
  view.unmount();
});

it('keeps a valid wire printing and its matching face ahead of local token pictures and uuids', async () => {
  const wireId = 'abcd1111-aaaa-bbbb-cccc-111111111111';
  database.tokens = [{ name: { value: 'Soldier Token' }, set: { value: 'T', uuid: id, picURL: cdn() } }];
  vi.stubGlobal('fetch', vi.fn(async (url: string) => new Response(JSON.stringify(url.includes('/cards/named')
    ? doubleToken('Goblin', 'Soldier')
    : { id: wireId, name: 'Goblin // Soldier', card_faces: [
      { name: 'Goblin', image_uris: { large: cdn('front', wireId) } },
      { name: 'Soldier', image_uris: { large: cdn('back', wireId) } },
    ] }))));
  const view = render(<Card name="Soldier Token" scryfallId={wireId} />);
  expect(art(view.container)).toBe(cdn('front', wireId));
  await flush(500);
  expect(art(view.container)).toBe(cdn('back', wireId));
  view.unmount();
});

it('does not replace a real Ornithopter with art from Ornithopter Token', async () => {
  const tokenId = 'abcd1111-aaaa-bbbb-cccc-111111111111';
  database.tokens = [{ name: { value: 'Ornithopter Token' }, set: { value: 'T', uuid: tokenId, picURL: cdn('front', tokenId) } }];
  const record = { id, name: 'Ornithopter', type_line: 'Artifact Creature — Thopter' };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(record))));
  const view = render(<Card name="Ornithopter" />);
  await flush();
  expect(art(view.container)).toBe(cdn());
  expect((await lookupGameCard('Ornithopter')).token).toBeUndefined();
  view.unmount();
});

it('reads one token index per session and reuses successful lookups across mounts and names', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ id, name: 'Soldier', type_line: 'Token Creature' }))));
  for (let i = 0; i < 3; i++) {
    const view = render(<Card name="Soldier Token" />);
    await flush();
    expect(art(view.container)).toBe(cdn());
    view.unmount();
  }
  await lookupGameCard(' Soldier Token ');
  expect(database.readCard).toHaveBeenCalledTimes(1);
  const anotherName = lookupGameCard('Treasure Token');
  await flush(500);
  await anotherName;
  expect(database.readCard).toHaveBeenCalledTimes(2);
  expect(database.readTokens).toHaveBeenCalledTimes(1);
  endSession();
  const nextSession = lookupGameCard('Soldier Token');
  await flush();
  await nextSession;
  expect(database.readCard).toHaveBeenCalledTimes(3);
  expect(database.readTokens).toHaveBeenCalledTimes(2);
});

it('does not retain a failed lookup as a successful session entry', async () => {
  const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError('offline'))
    .mockResolvedValueOnce(new Response(JSON.stringify({ id, name: 'Beast' })));
  vi.stubGlobal('fetch', fetchMock);
  const first = lookupGameCard('Beast Token');
  await flush();
  expect((await first).card.found).toBe(false);
  const second = lookupGameCard('Beast Token');
  await flush(500);
  expect((await second).card.found).toBe(true);
  expect(database.readCard).toHaveBeenCalledTimes(2);
  expect(database.readTokens).toHaveBeenCalledTimes(1);
});

it('retries a failed token-table read instead of keeping a failed index for the session', async () => {
  database.readTokens.mockRejectedValueOnce(new Error('IndexedDB unavailable'));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ id, name: 'Beast' }))));
  const first = lookupGameCard('Beast Token');
  await flush();
  await first;
  await lookupGameCard('Beast Token');
  expect(database.readTokens).toHaveBeenCalledTimes(2);
});

it.each(['invalid-id', 'x', '64f4dc68-aaaa-bbbb-cccc-11111111111z'])('ignores the invalid wire id %s', async (scryfallId) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ id, name: 'Beast' }))));
  const view = render(<Card name="Beast Token" scryfallId={scryfallId} />);
  expect(art(view.container)).toBe(Images.Logo);
  await flush();
  expect(art(view.container)).toBe(cdn());
  view.unmount();
});

it('keeps single-image split cards on the front even when their second name is selected', async () => {
  const record = { id, name: 'Fire // Ice', card_faces: [{ name: 'Fire' }, { name: 'Ice' }] };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(record))));
  const view = render(<Card name="Ice" scryfallId={id} />);
  await flush();
  expect(art(view.container)).toBe(cdn());
  view.unmount();
});

it('falls back once by id on a CDN error and resets when the printing changes', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ id, name: 'Beast' }))));
  const view = render(<Card name="Beast Token" scryfallId={id} />);
  await flush();
  fireEvent.error(view.container.querySelector('img')!);
  const fallback = `https://api.scryfall.com/cards/${id}?format=image&version=large&face=front`;
  expect(art(view.container)).toBe(fallback);
  fireEvent.error(view.container.querySelector('img')!);
  await flush(1000);
  expect(art(view.container)).toBe(fallback);
  view.rerender(<Card name="Beast Token" scryfallId="abcd1111-aaaa-bbbb-cccc-111111111111" />);
  expect(art(view.container)).toBe(cdn('front', 'abcd1111-aaaa-bbbb-cccc-111111111111'));
  view.unmount();
});
