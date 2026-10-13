import { useEffect, useState } from 'react';
import { matchPath, useLocation } from 'react-router-dom';

import { rooms } from '@cockatrice/datatrice';
import { loadPersistedLastRoomId, persistLastRoomId } from '@app/services';
import { useAppSelector } from '@app/store';
import { RouteEnum } from '@app/types';

import { playPath } from '../navPlaces';

export function usePlayPath(): string {
  const { pathname } = useLocation();
  const joinedRooms = useAppSelector(rooms.Selectors.getJoinedRooms);
  const [lastRoomId, setLastRoomId] = useState(loadPersistedLastRoomId);

  useEffect(() => {
    const roomId = Number(matchPath(RouteEnum.ROOM, pathname)?.params.roomId);
    if (Number.isInteger(roomId) && roomId > 0) {
      persistLastRoomId(roomId);
      setLastRoomId(roomId);
    }
  }, [pathname]);

  return playPath(lastRoomId, joinedRooms);
}
