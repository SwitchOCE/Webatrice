import { loadPersistedLastRoomId, persistLastRoomId } from './lastRoom';

describe('lastRoom', () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('has no room before one is saved', () => {
    expect(loadPersistedLastRoomId()).toBeNull();
  });

  it('returns the last room saved', () => {
    persistLastRoomId(1);
    persistLastRoomId(4);

    expect(loadPersistedLastRoomId()).toBe(4);
  });

  it.each(['', 'abc', '0', '-2', '1.5'])('ignores a stored value of %j', (value) => {
    window.localStorage.setItem('webatrice.lastRoom', value);

    expect(loadPersistedLastRoomId()).toBeNull();
  });

  it('neither throws nor restores when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(() => persistLastRoomId(2)).not.toThrow();
    expect(loadPersistedLastRoomId()).toBeNull();
  });
});
