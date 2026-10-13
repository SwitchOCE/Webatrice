import { readLocalStorage, writeLocalStorage } from './localStorage';

const LAST_ROOM_STORAGE_KEY = 'webatrice.lastRoom';

export function persistLastRoomId(roomId: number): void {
  writeLocalStorage(LAST_ROOM_STORAGE_KEY, String(roomId));
}

export function loadPersistedLastRoomId(): number | null {
  const saved = Number(readLocalStorage(LAST_ROOM_STORAGE_KEY));
  return Number.isInteger(saved) && saved > 0 ? saved : null;
}
